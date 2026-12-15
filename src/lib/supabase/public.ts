import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

/** How long the first tries may take, in ms. The last one has whatever is left of the client's own limit. */
const QUICK_TRIES = [2000, 2500];

/**
 * A page of content is many reads at once, and one connection that never opens
 * would lose them all. So a stuck read is given up early and asked again, which
 * usually goes over a connection that is open by then. Only for reads.
 */
const patientFetch: typeof fetch = async (input, init) => {
  if ((init?.method ?? "GET") !== "GET") return fetch(input, init);
  for (const ms of QUICK_TRIES) {
    const limit = AbortSignal.timeout(ms);
    try {
      return await fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
    } catch (error) {
      if (init?.signal?.aborted) throw error;
    }
  }
  return fetch(input, init);
};

/**
 * Supabase as a visitor: the publishable key and no sign-in, whoever is asking.
 * The database then only gives out published rows and public columns. Use this,
 * never the admin's client, for anything the public website shows.
 */
export function createPublicClient() {
  const { url, key } = supabaseConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // A visitor shouldn't wait on a database that isn't answering: by default it
    // tries four times, over seven seconds. patientFetch retries within the limit.
    db: { retry: false, timeout: 8000 },
    global: { fetch: patientFetch },
  });
}
