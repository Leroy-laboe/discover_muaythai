"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok?: string; error?: string } | null;

const MIN_PASSWORD = 10;

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** Only ever on to another admin page, never to an address someone put in a link. */
const safeNext = (next: string) => (/^\/admin(\/[\w\-/]*)?(\?[\w\-=&%]*)?$/.test(next) ? next : "/admin");

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: text(form, "email").trim(), password: text(form, "password") });
  if (error) {
    if (error.status === 429) return { error: "Too many attempts. Wait a few minutes and try again." };
    // The same answer whether or not the address has an account.
    if (error.status && error.status < 500) return { error: "That email and password don't match an account." };
    return { error: "The sign-in service can't be reached. Check your connection and try again." };
  }
  redirect(safeNext(text(form, "next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/sign-in");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host");
  const protocol = head.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  // Supabase only sends people to addresses on the project's own list (URL Configuration).
  const { error } = await supabase.auth.resetPasswordForEmail(text(form, "email").trim(), { redirectTo: `${protocol}://${host}/admin/confirm` });
  if (error?.status === 429) return { error: "An email was sent a moment ago. Wait a minute before asking again." };
  if (error) console.error("Password reset:", error.message);
  return { ok: "If that address has an account, an email with a link is on its way." };
}

const LINK_TYPES: EmailOtpType[] = ["invite", "recovery", "email"];

/** Uses the one-time link from an invitation or reset email. Behind a button, because mail scanners open links. */
export async function confirmLink(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const type = text(form, "type") as EmailOtpType;
  const code = text(form, "code");
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: text(form, "token_hash"), type: LINK_TYPES.includes(type) ? type : "recovery" });
  if (error) return { error: "This link has expired or was already used. Ask for a new one." };
  redirect("/admin/set-password");
}

function checkNew(form: FormData): string | null {
  const password = text(form, "password");
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (password !== text(form, "again")) return "The two passwords don't match.";
  return null;
}

const passwordError = (error: { code?: string; message: string }) =>
  error.code === "same_password" ? "Choose a password you haven't used here before."
  : error.code === "weak_password" ? "That password is too easy to guess. Choose a longer or less common one."
  : "The password couldn't be saved. Try again.";

/** Straight after an email link only. Anyone signed in with a password must know it to change it (changePassword). */
export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/admin/sign-in");
  const methods = (data.claims.amr ?? []) as (string | { method: string })[];
  if (methods.some((entry) => (typeof entry === "string" ? entry : entry.method) === "password")) redirect("/admin/account");

  const problem = checkNew(form);
  if (problem) return { error: problem };
  const { error } = await supabase.auth.updateUser({ password: text(form, "password") });
  if (error) return { error: passwordError(error) };
  redirect("/admin");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/admin/sign-in");

  const problem = checkNew(form);
  if (problem) return { error: problem };
  const current = await supabase.auth.signInWithPassword({ email: data.user.email, password: text(form, "current") });
  if (current.error) return { error: "Your current password isn't right." };
  const { error } = await supabase.auth.updateUser({ password: text(form, "password") });
  if (error) return { error: passwordError(error) };
  return { ok: "Your password is changed." };
}
