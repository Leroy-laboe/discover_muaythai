"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { CONTENT_KEYS, contentType } from "@/lib/admin/schema";
import { loadRecord } from "@/lib/admin/data";
import { explain } from "@/lib/admin/errors";
import { requireStaff } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";
import type { SaveState } from "./content";

/** What the storage buckets accept (supabase/migrations, 13). */
const TYPES: Record<string, { extension: string; kind: "image" | "video" | "document" }> = {
  "image/jpeg": { extension: "jpg", kind: "image" },
  "image/png": { extension: "png", kind: "image" },
  "image/webp": { extension: "webp", kind: "image" },
  "image/avif": { extension: "avif", kind: "image" },
  "video/mp4": { extension: "mp4", kind: "video" },
  "video/webm": { extension: "webm", kind: "video" },
  "application/pdf": { extension: "pdf", kind: "document" },
};
const MAX_BYTES = 50 * 1024 * 1024;

const cleanName = (name: string) =>
  name.replace(/\.[^.]*$/, "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";

/** Step 1: a one-time permit for the browser to send one file straight to private storage. */
export async function startUpload(name: string, mime: string, bytes: number): Promise<{ path: string; token: string } | { error: string }> {
  await requireStaff();
  const type = TYPES[mime];
  if (!type) return { error: "Use a JPG, PNG, WebP or AVIF picture, an MP4 or WebM video, or a PDF." };
  if (!(bytes > 0 && bytes <= MAX_BYTES)) return { error: "The file is larger than 50 MB. Make it smaller first." };
  const path = `${new Date().getFullYear()}/${crypto.randomUUID().slice(0, 8)}-${cleanName(String(name))}.${type.extension}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("media-drafts").createSignedUploadUrl(path);
  if (error) {
    console.error("Upload permit:", error.message);
    return { error: "The file can't be uploaded. Check that your account may add files." };
  }
  return { path, token: data.token };
}

/** Step 2: the file is there, so it gets its record in the library, as a draft. */
export async function finishUpload(file: {
  path: string; mime: string; bytes: number; width: number | null; height: number | null; seconds: number | null;
}): Promise<{ id: string } | { error: string }> {
  await requireStaff();
  const type = TYPES[file.mime];
  if (!type || !/^\d{4}\/[0-9a-f]{8}-[a-z0-9-]+\.[a-z0-9]+$/.test(file.path)) return { error: "That file isn't allowed." };
  const supabase = await createClient();
  const whole = (n: number | null) => (n && Number.isFinite(n) && n > 0 ? Math.round(n) : null);
  const { data, error } = await supabase
    .from("media_assets")
    .insert({
      bucket: "media-drafts", path: file.path, kind: type.kind, mime_type: file.mime, size_bytes: whole(file.bytes),
      width: whole(file.width), height: whole(file.height),
      duration_seconds: file.seconds && Number.isFinite(file.seconds) && file.seconds > 0 ? Math.round(file.seconds * 100) / 100 : null,
    })
    .select("id").single();
  if (error) {
    await supabase.storage.from("media-drafts").remove([file.path]);
    return { error: explain(error) };
  }
  refresh();
  return { id: data.id };
}

/**
 * Publishing a file puts it in the public folder first: the database only
 * accepts a published file that is there. If any step fails, everything is put
 * back and the public copy is removed.
 */
export async function publishMedia(id: string, version: string): Promise<SaveState> {
  const staff = await requireStaff();
  if (!staff.isApprover) return { error: "Only an approver can publish." };
  const row = await loadRecord("media_assets", id);
  if (!row) return { error: "This file no longer exists." };
  if (row.updated_at !== version) return { error: "Someone else has changed this file since you opened it. Reload the page first." };
  if (row.status !== "draft" && row.status !== "in_review") return { error: "Return this file to draft first." };

  // Asked before anything becomes public. The database asks again at the end.
  if (row.rights_status === "unknown" || row.rights_status === "mockup") return { error: explain({ message: "media_published_has_rights" }) };
  if (row.kind === "image" && !String(row.alt_text ?? "").trim()) return { error: explain({ message: "media_published_has_alt_text" }) };
  const supabase = await createClient();
  if (row.needs_consent) {
    const { data: valid, error } = await supabase.rpc("check_consent", { p_entity_type: "media_assets", p_entity_id: id });
    if (error) return { error: explain(error) };
    if (!valid) return { error: "This file shows people, so it needs recorded consent before it can be published." };
  }

  const path = String(row.path);
  const wasDraft = row.bucket === "media-drafts";
  if (wasDraft) {
    // A record under review is locked, so it goes back to draft for the move.
    if (row.status === "in_review") {
      const { error } = await supabase.rpc("return_to_draft", { p_entity_type: "media_assets", p_entity_id: id });
      if (error) return { error: explain(error) };
    }
    const { error } = await supabase.storage.from("media-drafts").copy(path, path, { destinationBucket: "site-media" });
    if (error) {
      console.error("Publishing a file, copy:", error.message);
      refresh();
      return { error: "The file couldn't be copied to the public folder. It is still a draft." };
    }
  }

  const undo = async (reason: string): Promise<SaveState> => {
    if (wasDraft) {
      await supabase.from("media_assets").update({ bucket: "media-drafts" }).eq("id", id).eq("status", "draft");
      await supabase.storage.from("site-media").remove([path]);
    }
    refresh();
    return { error: reason };
  };

  let current = String(row.updated_at);
  if (wasDraft) {
    const moved = await supabase.from("media_assets").update({ bucket: "site-media" }).eq("id", id).eq("status", "draft").select("updated_at").maybeSingle();
    if (moved.error || !moved.data) return undo(moved.error ? explain(moved.error) : "The file couldn't be published.");
    current = moved.data.updated_at;
  }
  const { error } = await supabase.rpc("publish_content", { p_entity_type: "media_assets", p_entity_id: id, p_expected_updated_at: current });
  if (error) return undo(explain(error));

  if (wasDraft) await supabase.storage.from("media-drafts").remove([path]);
  refresh();
  return { ok: "Approved and published. The file can now be shown on the website." };
}

/**
 * A draft: deletes the record and its file. An archived file: deletes only the
 * file, since the record is part of the approval history.
 */
export async function deleteMedia(id: string): Promise<SaveState> {
  const staff = await requireStaff();
  const row = await loadRecord("media_assets", id);
  if (!row) return { error: "This file no longer exists." };
  const supabase = await createClient();
  const bucket = supabase.storage.from(String(row.bucket));

  if (row.status === "archived") {
    if (!staff.isApprover && !staff.canManageConsent) return { error: "Only an approver can delete files." };
    const { data, error } = await bucket.remove([String(row.path)]);
    if (error || !data?.length) return { error: "The file couldn't be deleted, or is already gone." };
    refresh();
    return { ok: "The file is deleted. Its old address no longer works." };
  }
  if (row.status !== "draft") return { error: "Archive the file first." };
  const { data, error } = await supabase.from("media_assets").delete().eq("id", id).select("id");
  if (error) return { error: explain(error) };
  if (!data.length) return { error: "Only an approver can delete a file, and only one that was never published." };
  await bucket.remove([String(row.path)]);
  redirect("/admin/media");
}

const OWNERS = new Set(CONTENT_KEYS.map((key) => contentType(key).mediaColumn).filter(Boolean));
const ROLES = ["cover", "cover_mobile", "gallery", "logo", "video", "video_mobile"];

/** Shows a library file on a record. */
export async function attachMedia(column: string, owner: string, media: string, role: string): Promise<SaveState> {
  const staff = await requireStaff();
  if (!OWNERS.has(column) || !ROLES.includes(role) || (!staff.isAdmin && column !== "article_id")) return { error: "That can't be added here." };
  const supabase = await createClient();
  const { error } = await supabase.from("media_links").insert({ [column]: owner, media_id: media, role });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Added." };
}

export async function detachMedia(id: string): Promise<SaveState> {
  const staff = await requireStaff();
  const supabase = await createClient();
  let links = supabase.from("media_links").delete().eq("id", id);
  if (!staff.isAdmin) links = links.not("article_id", "is", null);
  const { data, error } = await links.select("id");
  if (error) return { error: explain(error) };
  if (!data.length) return { error: "That can't be removed. It may already be gone." };
  refresh();
  return { ok: "Removed from this page. The file stays in the library." };
}
