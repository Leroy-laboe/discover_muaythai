import { connection } from "next/server";
import { loadGuide } from "@/lib/chatbot/load";

/** The guided chatbot's menu and answers, read when a visitor opens it. Published content only. */
export async function GET() {
  // Not while the site is being built: a build shouldn't depend on the database.
  await connection();
  // The site keeps its own copy (loadGuide), so nothing in between should keep another.
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await loadGuide(), { headers });
  } catch {
    // Next has already logged the cause ("⨯ Error: …"), and the visitor only needs to know it isn't working.
    return Response.json({ error: "unavailable" }, { status: 503, headers });
  }
}
