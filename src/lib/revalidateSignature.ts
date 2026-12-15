import { createHmac, timingSafeEqual } from "node:crypto";

/** How old a message may be, in seconds. Stops an overheard one from being sent again later. */
const MAX_AGE = 300;

/**
 * Is this message really from our database? It signs "<sent_at>.<table>.<event>"
 * with a secret only the two of them know (supabase/migrations, part 15).
 */
export function isFromDatabase(body: unknown, signature: string | null, secret: string, now = Date.now()): boolean {
  if (!signature || !/^[0-9a-f]{64}$/.test(signature) || typeof body !== "object" || body === null) return false;
  const { table, event, sent_at: sentAt } = body as Record<string, unknown>;
  if (typeof table !== "string" || typeof event !== "string" || typeof sentAt !== "string" || !/^\d{1,12}$/.test(sentAt)) return false;
  if (Math.abs(now / 1000 - Number(sentAt)) > MAX_AGE) return false;
  const expected = createHmac("sha256", secret).update(`${sentAt}.${table}.${event}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
