import type { CookieOptionsWithName } from "@supabase/ssr";

/** The project's address and publishable key (.env.local). Both are public; the secret key must never be added here. */
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart the server.",
    );
  }
  return { url, key };
}

/** The sign-in lives in cookies that scripts in the page can't read, and that are only sent to the admin area. */
export const sessionCookie: CookieOptionsWithName = {
  path: "/admin",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
