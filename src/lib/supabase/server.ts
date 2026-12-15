import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { sessionCookie, supabaseConfig } from "./config";

/** Supabase as the signed-in person: the database's own rules decide what they may see and do. One per request. */
export async function createClient() {
  // Nothing of the admin is prepared ahead of a visit: what a person sees is always read for them, at that moment.
  await connection();
  const { url, key } = supabaseConfig();
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // A page can't set cookies while it renders. src/proxy.ts has already renewed the sign-in.
        }
      },
    },
  });
}
