"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { contentType, isContentKey, type ContentKey, type Field } from "@/lib/admin/schema";
import { loadRecord, type Row } from "@/lib/admin/data";
import { explain } from "@/lib/admin/errors";
import { toDateInput } from "@/lib/admin/format";
import { mayEdit, requireStaff } from "@/lib/admin/session";
import { PUBLISHED_CONTENT } from "@/lib/publishedContent";
import { createClient } from "@/lib/supabase/server";
import { publishMedia } from "./media";

export type SaveState = { ok?: string; error?: string } | null;

const CHANGED = "Someone else has changed this record since you opened it. Copy anything you need, then reload the page.";

const NOT_YOURS = "Only an administrator can change this part of the website.";

const slugify = (text: string) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");

/** A form value as the database wants it. Anything left empty is stored as "not known", never as an empty text. */
function read(form: FormData, field: Field): unknown {
  if (field.kind === "boolean") return form.get(field.name) === "on";
  const raw = form.get(field.name);
  const text = (typeof raw === "string" ? raw : "").replace(/\r\n?/g, "\n").trim();
  if (field.kind === "list") return text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (text === "") return null;
  if (field.kind === "number") return Number(text);
  // A day stored with a time (the partner's agreement): noon in Malaysia, so it is the same day everywhere near.
  if (field.name === "permission_confirmed_at") return `${text}T12:00:00+08:00`;
  return text;
}

/** The same value as it is stored now, to see what changed. */
function stored(row: Row, field: Field): unknown {
  const value = row[field.name] ?? null;
  if (value === null) return field.kind === "list" ? [] : field.kind === "boolean" ? false : null;
  if (field.name === "permission_confirmed_at") return `${toDateInput(String(value))}T12:00:00+08:00`;
  if (field.kind === "number") return Number(value);
  if (typeof value === "string") return value.trim();
  return value;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Read = { values: Record<string, unknown>; error?: undefined } | { values?: undefined; error: string };

function readForm(form: FormData, type: ContentKey): Read {
  const { fields, title } = contentType(type);
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const value = read(form, field);
    if (field.kind === "number" && value !== null && !Number.isFinite(value)) return { error: `${field.label} must be a number.` };
    values[field.name] = value;
  }
  const slug = fields.find((field) => field.kind === "slug");
  if (slug && !values[slug.name]) values[slug.name] = slugify(String(values[title] ?? ""));
  if (fields.some((field) => field.name === "sort_order") && values.sort_order === null) values.sort_order = 0;
  const missing = fields.find((field) => field.required && values[field.name] === null);
  if (missing) return { error: `${missing.label} is needed.` };
  return { values };
}

export async function createContent(_: SaveState, form: FormData): Promise<SaveState> {
  const staff = await requireStaff();
  const type = form.get("_type");
  if (!isContentKey(type) || !contentType(type).canAdd) return { error: "That can't be added here." };
  if (!mayEdit(staff, type)) return { error: NOT_YOURS };
  const { values, error: problem } = readForm(form, type);
  if (problem !== undefined) return { error: problem };

  const supabase = await createClient();
  const { data, error } = await supabase.from(type).insert(values).select("id").single();
  if (error) return { error: explain(error) };
  redirect(`/admin/edit/${type}/${data.id}?new=1`);
}

/**
 * Saves the form, and then does what the pressed button says: "save",
 * "submit" (for review) or "publish". An editor's changes to a published
 * record are kept as a proposal until an approver applies them.
 */
export async function saveContent(_: SaveState, form: FormData): Promise<SaveState> {
  const staff = await requireStaff();
  const type = form.get("_type");
  const id = String(form.get("_id"));
  const expected = String(form.get("_version"));
  const intent = form.get("_intent");
  if (!isContentKey(type)) return { error: "Unknown kind of content." };
  if (!mayEdit(staff, type)) return { error: NOT_YOURS };

  const row = await loadRecord(type, id);
  if (!row) return { error: "This record no longer exists." };
  if (row.updated_at !== expected) return { error: CHANGED };
  const { values, error: problem } = readForm(form, type);
  if (problem !== undefined) return { error: problem };

  const changes = Object.fromEntries(
    contentType(type).fields.filter((field) => !same(values[field.name], stored(row, field))).map((field) => [field.name, values[field.name]]),
  );
  const hasChanges = Object.keys(changes).length > 0;
  const supabase = await createClient();

  if (row.status === "published" && !staff.isApprover) {
    if (!hasChanges) return { error: "Nothing has changed yet." };
    const { error } = await supabase.from("content_revisions").insert({ entity_type: type, entity_id: id, base_updated_at: expected, changes });
    if (error) return { error: explain(error) };
    refresh();
    return { ok: "Your change was sent for approval. The current version stays published until then." };
  }

  let version = row.updated_at;
  if (hasChanges) {
    const { data, error } = await supabase.from(type).update(changes).eq("id", id).eq("updated_at", expected).select("updated_at").maybeSingle();
    if (error) return { error: explain(error) };
    if (!data) return { error: CHANGED };
    version = data.updated_at;
  }

  if (intent === "submit") {
    const { error } = await supabase.rpc("submit_for_review", { p_entity_type: type, p_entity_id: id });
    if (error) return after(`Saved, but not sent for review. ${explain(error)}`);
    return after(undefined, "Sent for review. An approver can now publish it.");
  }
  if (intent === "publish" && type === "media_assets") return publishMedia(id, version);
  if (intent === "publish") {
    const { error } = await supabase.rpc("publish_content", { p_entity_type: type, p_entity_id: id, p_expected_updated_at: version });
    if (error) return after(`Saved, but not published. ${explain(error)}`);
    return after(undefined, "Approved and published.");
  }
  if (!hasChanges) return { ok: "Everything is already saved." };
  return after(undefined, row.status === "published" ? "Saved. The published version is updated." : "Draft saved.");
}

function after(error?: string, ok?: string): SaveState {
  // It may be live: the public website reads it again on its next visit.
  updateTag(PUBLISHED_CONTENT);
  refresh();
  return { error, ok };
}

const STEPS = {
  submit: ["submit_for_review", "Sent for review. An approver can now publish it."],
  return: ["return_to_draft", "Returned to draft. It can be edited again."],
  archive: ["archive_content", "Archived. It is no longer published."],
} as const;

/** Moves a record on without editing it. */
export async function moveContent(type: string, id: string, step: keyof typeof STEPS | "publish", version: string): Promise<SaveState> {
  const staff = await requireStaff();
  if (!isContentKey(type)) return { error: "Unknown kind of content." };
  if (!mayEdit(staff, type)) return { error: NOT_YOURS };
  const supabase = await createClient();
  if (step === "publish") {
    if (type === "media_assets") return publishMedia(id, version);
    const { error } = await supabase.rpc("publish_content", { p_entity_type: type, p_entity_id: id, p_expected_updated_at: version });
    return error ? { error: explain(error) } : after(undefined, "Approved and published.");
  }
  if (!Object.hasOwn(STEPS, step)) return { error: "Unknown step." };
  const [name, done] = STEPS[step];
  const { error } = await supabase.rpc(name, { p_entity_type: type, p_entity_id: id });
  return error ? { error: explain(error) } : after(undefined, done);
}

/** Only drafts that were never published; the database refuses the rest. What can't be added here can't be deleted either. */
export async function deleteDraft(type: string, id: string): Promise<SaveState> {
  const staff = await requireStaff();
  if (!isContentKey(type) || !contentType(type).canAdd) return { error: "That can't be deleted here." };
  if (!mayEdit(staff, type)) return { error: NOT_YOURS };
  const supabase = await createClient();
  const { data, error } = await supabase.from(type).delete().eq("id", id).select("id");
  if (error) return { error: explain(error) };
  if (!data.length) return { error: "Only an approver can delete a draft, and only one that was never published." };
  redirect(`/admin/${contentType(type).section}`);
}

const REVIEWS = {
  approve: ["approve_revision", "Applied. The published version is updated."],
  reject: ["reject_revision", "Turned down. The published version is unchanged."],
  withdraw: ["withdraw_revision", "Withdrawn."],
} as const;

export async function reviewProposal(id: string, decision: keyof typeof REVIEWS): Promise<SaveState> {
  const staff = await requireStaff();
  if (!Object.hasOwn(REVIEWS, decision)) return { error: "Unknown decision." };
  const [name, done] = REVIEWS[decision];
  const supabase = await createClient();
  const { data: proposal } = await supabase.from("content_revisions").select("entity_type").eq("id", id).maybeSingle();
  if (!proposal) return { error: "This change no longer exists." };
  if (!mayEdit(staff, proposal.entity_type)) return { error: NOT_YOURS };
  const { error } = await supabase.rpc(name, { p_revision_id: id });
  return error ? { error: explain(error) } : after(undefined, done);
}

/** Runs a change to the rows that belong to a record: highlights and chatbot sources. */
const CHILDREN = {
  hero_slide_highlights: { owner: "slide_id", columns: ["impact_stat_id", "label", "icon_key", "sort_order"] },
  knowledge_sources: { owner: "entry_id", columns: ["service_id", "location_id", "programme_id", "stat_id", "story_id", "partner_id", "partnership_id", "article_id", "option_id", "source_url"] },
} as const;

export async function saveChild(table: keyof typeof CHILDREN, owner: string, id: string | null, values: Record<string, string | number | null>): Promise<SaveState> {
  if (!(await requireStaff()).isAdmin) return { error: NOT_YOURS };
  if (!Object.hasOwn(CHILDREN, table)) return { error: "Unknown kind of content." };
  const { owner: column, columns } = CHILDREN[table];
  const allowed: Record<string, unknown> = Object.fromEntries(Object.entries(values).filter(([name]) => (columns as readonly string[]).includes(name)));
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from(table).update(allowed).eq("id", id).eq(column, owner).select("id")
    : await supabase.from(table).insert({ ...allowed, [column]: owner }).select("id");
  if (error) return { error: explain(error) };
  if (!data.length) return { error: "That record no longer exists." };
  return after(undefined, "Saved.");
}

export async function removeChild(table: keyof typeof CHILDREN, id: string): Promise<SaveState> {
  if (!(await requireStaff()).isAdmin) return { error: NOT_YOURS };
  if (!Object.hasOwn(CHILDREN, table)) return { error: "Unknown kind of content." };
  const supabase = await createClient();
  const { error } = await supabase.from(table).delete().eq("id", id);
  return error ? { error: explain(error) } : after(undefined, "Removed.");
}
