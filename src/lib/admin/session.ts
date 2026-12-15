import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { NEWS_TYPES, type ContentKey } from "./schema";

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: "editor" | "approver" | "admin";
  /** May publish, archive and edit what is live. */
  isApprover: boolean;
  isAdmin: boolean;
  canManageConsent: boolean;
};

export const ROLE_NAMES: Record<Staff["role"], string> = {
  editor: "Editor",
  approver: "Approver",
  admin: "Administrator",
};

/**
 * The signed-in member of staff. Every admin page and action starts here: a
 * visitor is sent to the sign-in page, and a login without active staff access
 * to "No access". The role is read from the database each time, so a change
 * applies at once.
 */
export const requireStaff = cache(async (): Promise<Staff> => {
  const supabase = await createClient();
  const { data: token } = await supabase.auth.getClaims();
  if (!token) redirect("/admin/sign-in");

  const { data, error } = await supabase.rpc("my_access");
  if (error) throw new Error(`The database could not be read: ${error.message}`);
  const access = data?.[0];
  if (!access) redirect("/admin/no-access");

  return {
    id: access.id,
    name: access.display_name,
    email: String(token.claims.email ?? ""),
    role: access.role,
    isApprover: access.role !== "editor",
    isAdmin: access.role === "admin",
    canManageConsent: access.can_manage_consent,
  };
});

/** For the pages beyond news and media: everyone else is sent to the news dashboard. */
export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (!staff.isAdmin) redirect("/admin");
  return staff;
}

export const mayEdit = (staff: Staff, type: ContentKey) => staff.isAdmin || NEWS_TYPES.includes(type);
