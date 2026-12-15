"use server";

import { refresh, updateTag } from "next/cache";
import { explain } from "@/lib/admin/errors";
import { isContentKey } from "@/lib/admin/schema";
import { mayEdit, requireStaff } from "@/lib/admin/session";
import { PUBLISHED_CONTENT } from "@/lib/publishedContent";
import { createClient } from "@/lib/supabase/server";
import type { SaveState } from "./content";

const NOT_YOURS = "Only an administrator can open this.";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Gives a person access, or changes it. They need a confirmed login first (Supabase, Authentication > Users). */
export async function saveStaff(_: SaveState, form: FormData): Promise<SaveState> {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_staff_access", {
    p_email: text(form, "email"),
    p_display_name: text(form, "name"),
    p_role: text(form, "role"),
    p_can_handle_enquiries: form.get("enquiries") === "on",
    p_can_manage_consent: form.get("consent") === "on",
    p_is_active: form.get("active") === "on",
  });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Access saved. It applies at once." };
}

export type Consent = {
  id: string; obtained_at: string; given_by_guardian: boolean; scope: string; expires_on: string | null; withdrawn_at: string | null;
};

/** Opening consent records is itself recorded, so it only happens when someone asks to see them. */
export async function viewConsent(type: string, id: string): Promise<{ records: Consent[] } | { error: string }> {
  const staff = await requireStaff();
  if (!isContentKey(type) || !mayEdit(staff, type)) return { error: NOT_YOURS };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_consent", { p_entity_type: type, p_entity_id: id });
  return error ? { error: explain(error) } : { records: data };
}

export async function saveConsent(_: SaveState, form: FormData): Promise<SaveState> {
  const staff = await requireStaff();
  const type = text(form, "type");
  if (!isContentKey(type) || !mayEdit(staff, type)) return { error: NOT_YOURS };
  const supabase = await createClient();
  if (!text(form, "scope")) return { error: "Write down what the person agreed to." };
  const { error } = await supabase.rpc("save_consent", {
    p_entity_type: type, p_entity_id: text(form, "id"),
    p_obtained_at: text(form, "obtained") || null, p_scope: text(form, "scope"),
    p_given_by_guardian: form.get("guardian") === "on", p_expires_on: text(form, "expires") || null,
  });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Consent recorded." };
}

export async function withdrawConsent(id: string): Promise<SaveState> {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_consent", { p_id: id });
  if (error) return { error: explain(error) };
  // The story went offline with it: the public website drops it at once.
  updateTag(PUBLISHED_CONTENT);
  refresh();
  return { ok: "Withdrawn, and taken offline. If it is a photo or video, delete its file too." };
}
