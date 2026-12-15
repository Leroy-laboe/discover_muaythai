import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { CONTENT_KEYS, NEWS_TYPES, contentType, titleColumns, titleOf, type ContentKey, type Field, type Option, type Status } from "./schema";
import { requireStaff } from "./session";

export type Row = Record<string, unknown> & { id: string; status: Status; updated_at: string; created_at: string; published_at: string | null };

export type Item = {
  type: ContentKey;
  id: string;
  title: string;
  status: Status;
  updatedAt: string;
  publishedAt: string | null;
  /** An editor's change to this live record is waiting for approval. */
  hasProposal: boolean;
  cover: string | null;
  /** Of a media file: image, video or document. */
  kind: string | null;
};

type File = { bucket: string; path: string; kind: string };

/** PostgREST serves at most this many rows at once. */
const MAX_ROWS = 1000;

function fail(what: string, error: { message: string } | null): asserts error is null {
  if (error) throw new Error(`${what} could not be read: ${error.message}`);
}

/** Addresses for files: the public one once approved, otherwise one that works for an hour. */
export async function fileUrls(files: File[]): Promise<Map<string, string>> {
  const supabase = await createClient();
  const urls = new Map<string, string>();
  const drafts: string[] = [];
  for (const { bucket, path } of files) {
    if (bucket === "site-media") {
      const name = path.split("/").map(encodeURIComponent).join("/");
      urls.set(`${bucket}/${path}`, `${supabaseConfig().url}/storage/v1/object/public/${bucket}/${name}`);
    } else drafts.push(path);
  }
  if (drafts.length) {
    const { data } = await supabase.storage.from("media-drafts").createSignedUrls([...new Set(drafts)], 3600);
    for (const file of data ?? []) if (file.path && file.signedUrl) urls.set(`media-drafts/${file.path}`, file.signedUrl);
  }
  return urls;
}

/** The cover photo of each record that has one, by record id. */
async function loadCovers(): Promise<Map<string, string>> {
  const supabase = await createClient();
  const owners = [...new Set(CONTENT_KEYS.map((key) => contentType(key).mediaColumn).filter(Boolean))] as string[];
  const { data, error } = await supabase
    .from("media_links")
    .select(`role,${owners.join(",")},media_assets!inner(bucket,path,kind)`)
    .neq("media_assets.status", "archived")
    .in("role", ["cover", "logo"])
    .eq("media_assets.kind", "image")
    .limit(MAX_ROWS);
  fail("Photos", error);
  const links = data as unknown as (Record<string, string | null> & { media_assets: File })[];
  const urls = await fileUrls(links.map((link) => link.media_assets));
  const covers = new Map<string, string>();
  for (const link of links) {
    const url = urls.get(`${link.media_assets.bucket}/${link.media_assets.path}`);
    const owner = owners.map((column) => link[column]).find(Boolean);
    if (url && owner && (link.role === "cover" || !covers.has(owner))) covers.set(owner, url);
  }
  return covers;
}

/**
 * Everything staff can edit, or only news and media, newest change first. The
 * tables are small, so one read of each gives every list and count.
 */
export const loadIndex = cache(async (scope: "news" | "all"): Promise<Item[]> => {
  await requireStaff();
  const types = scope === "news" ? NEWS_TYPES : CONTENT_KEYS;
  const supabase = await createClient();
  const [covers, proposals, ...tables] = await Promise.all([
    loadCovers(),
    supabase.from("content_revisions").select("entity_id").eq("state", "proposed").limit(MAX_ROWS),
    ...types.map((key) =>
      supabase
        .from(key)
        .select(`id,status,updated_at,published_at,${key === "media_assets" ? "bucket,kind," : ""}${titleColumns(key)}`)
        .order("updated_at", { ascending: false })
        .limit(MAX_ROWS),
    ),
  ]);
  fail("Proposed changes", proposals.error);
  const proposed = new Set(proposals.data.map((proposal) => proposal.entity_id as string));

  const media = (tables[types.indexOf("media_assets")].data ?? []) as unknown as (Row & File)[];
  // Only the newest pictures appear in lists that show thumbnails.
  const urls = await fileUrls(media.filter((file) => file.kind === "image" && file.status !== "archived").slice(0, 30));

  return types.flatMap((type, i) => {
    fail(contentType(type).many, tables[i].error);
    return (tables[i].data as unknown as Row[]).map((row) => ({
      type,
      id: row.id,
      title: titleOf(type, row),
      status: row.status,
      updatedAt: row.updated_at,
      publishedAt: row.published_at,
      hasProposal: proposed.has(row.id),
      cover: (type === "media_assets" ? urls.get(`${row.bucket}/${row.path}`) : covers.get(row.id)) ?? null,
      kind: type === "media_assets" ? String(row.kind) : null,
    }));
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
});

export const isWaiting = (item: Item) => item.status === "in_review" || item.hasProposal;

/** The records of one type, in the order the website shows them. */
export async function loadList(type: ContentKey): Promise<Item[]> {
  await requireStaff();
  const supabase = await createClient();
  const [items, { data, error }] = await Promise.all([
    loadIndex("all"),
    supabase.from(type).select("id").order(contentType(type).order).limit(MAX_ROWS),
  ]);
  fail(contentType(type).many, error);
  const byId = new Map(items.filter((item) => item.type === type).map((item) => [item.id, item]));
  return data.map((row) => byId.get(row.id)).filter((item) => item !== undefined);
}

export async function loadRecord(type: ContentKey, id: string): Promise<Row | null> {
  await requireStaff();
  // Anything but a uuid can't be a record, and would be an error in the database.
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;
  const supabase = await createClient();
  const columns = type === "service_locations" ? `*,${titleColumns(type)}` : "*";
  const { data, error } = await supabase.from(type).select(columns).eq("id", id).maybeSingle();
  fail(contentType(type).one, error);
  return data as unknown as Row | null;
}

const optionsKey = (field: Field) => `${field.table}:${field.only?.join("=") ?? ""}`;

/** The choices for every field that points to another record, by field name. */
export async function loadOptions(fields: Field[], exceptId?: string): Promise<Record<string, Option[]>> {
  await requireStaff();
  const supabase = await createClient();
  const relations = fields.filter((field) => field.table);
  const unique = new Map(relations.map((field) => [optionsKey(field), field]));
  const loaded = new Map(
    await Promise.all(
      [...unique].map(async ([key, field]) => {
        const table = field.table!;
        const isCategory = table === "article_categories";
        let query = supabase.from(table).select(isCategory ? "id,name" : `id,status,${titleColumns(table)}`);
        if (field.only) query = query.eq(...field.only);
        if (!isCategory) query = query.neq("status", "archived");
        const { data, error } = await query.order(isCategory ? "sort_order" : contentType(table).order).limit(MAX_ROWS);
        fail("Choices", error);
        const options = (data as unknown as (Row & { name: string })[])
          .filter((row) => row.id !== exceptId)
          .map((row) => ({
            value: row.id,
            label: isCategory ? row.name : `${titleOf(table, row)}${row.status === "published" ? "" : " (not published)"}`,
          }));
        return [key, options] as const;
      }),
    ),
  );
  return Object.fromEntries(relations.map((field) => [field.name, loaded.get(optionsKey(field))!]));
}

export type Proposal = {
  id: string;
  changes: Record<string, unknown>;
  createdAt: string;
  author: string;
  isMine: boolean;
  /** The live record has changed since, so it can no longer be applied. */
  isOutdated: boolean;
};

export async function loadProposals(type: ContentKey, row: Row): Promise<Proposal[]> {
  const staff = await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_revisions")
    .select("id,changes,created_at,created_by,base_updated_at")
    .eq("entity_type", type).eq("entity_id", row.id).eq("state", "proposed")
    .order("created_at");
  fail("Proposed changes", error);
  const names = await loadStaffNames();
  return data.map((proposal) => ({
    id: proposal.id,
    changes: proposal.changes,
    createdAt: proposal.created_at,
    author: names.get(proposal.created_by) ?? "Former staff",
    isMine: proposal.created_by === staff.id,
    isOutdated: proposal.base_updated_at !== row.updated_at,
  }));
}

export const loadStaffNames = cache(async (): Promise<Map<string, string>> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_names");
  fail("Staff names", error);
  return new Map((data as { id: string; display_name: string }[]).map((person) => [person.id, person.display_name]));
});

export type MediaLink = { id: string; role: string; caption: string | null; mediaId: string; title: string; kind: string; status: Status; url: string | null };
export type MediaChoice = { id: string; title: string; kind: string; status: Status; url: string | null };

/** A record's photos and videos, and the library to add from. */
export async function loadMediaPanel(column: string, id: string): Promise<{ links: MediaLink[]; library: MediaChoice[] }> {
  await requireStaff();
  const supabase = await createClient();
  const [links, library] = await Promise.all([
    supabase.from("media_links").select("id,role,caption,media_id").eq(column, id).order("sort_order").order("created_at"),
    supabase.from("media_assets").select("id,bucket,path,kind,alt_text,status").order("created_at", { ascending: false }).limit(MAX_ROWS),
  ]);
  fail("Photos", links.error);
  fail("The media library", library.error);
  const files = library.data as unknown as (Row & File)[];
  const urls = await fileUrls(files.filter((file) => file.kind !== "document"));
  const choices = files.map((file) => ({
    id: file.id, title: titleOf("media_assets", file), kind: file.kind, status: file.status, url: urls.get(`${file.bucket}/${file.path}`) ?? null,
  }));
  const byId = new Map(choices.map((file) => [file.id, file]));
  return {
    links: links.data.flatMap((link) => {
      const file = byId.get(link.media_id);
      return file ? [{ ...file, id: link.id, mediaId: file.id, role: link.role, caption: link.caption }] : [];
    }),
    library: choices.filter((file) => file.status !== "archived"),
  };
}
