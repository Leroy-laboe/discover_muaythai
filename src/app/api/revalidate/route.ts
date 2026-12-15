import { revalidateTag } from "next/cache";
import { PUBLISHED_CONTENT } from "@/lib/publishedContent";
import { isFromDatabase } from "@/lib/revalidateSignature";

/**
 * The database calls this when published content changes, so the website reads it
 * again. Set WEBSITE_REVALIDATE_SECRET here and the same value in Supabase Vault
 * (supabase/README.md, "Connecting the website").
 */
export async function POST(request: Request) {
  const secret = process.env.WEBSITE_REVALIDATE_SECRET;
  if (!secret) return Response.json({ error: "not set up" }, { status: 503 });

  const text = await request.text();
  let body: unknown = null;
  try {
    body = text.length <= 1000 ? JSON.parse(text) : null;
  } catch {
    // Not JSON: refused below, like any other message that isn't ours.
  }
  if (!isFromDatabase(body, request.headers.get("x-dmt-signature"), secret)) {
    return Response.json({ error: "refused" }, { status: 401 });
  }
  // At once, not in the background: something may have been withdrawn.
  revalidateTag(PUBLISHED_CONTENT, { expire: 0 });
  return Response.json({ ok: true });
}
