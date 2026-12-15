import type { AiReply } from "./conversation.ts";

/**
 * Asks the AI, through the Supabase Edge Function "dmt-chat"
 * (supabase/functions/dmt-chat). That holds the Groq key, the limits and the
 * rules; the browser only has Supabase's address and publishable key.
 */

/** Off until the function is there: NEXT_PUBLIC_CHAT_AI=on. Without it the chat answers from its own search. */
export const aiIsOn = process.env.NEXT_PUBLIC_CHAT_AI === "on";

/** The function names records by table, the guide by kind of node. */
const NODES: Record<string, string> = {
  knowledge_entries: "question", services: "service", locations: "location", academy_programmes: "programme", academy_intakes: "intake",
  impact_stats: "stat", success_stories: "story", partnerships: "partnership", articles: "article", involvement_options: "option",
};

/** Null for anything that isn't a reply of the function's. */
export function readReply(body: unknown): AiReply | null {
  if (typeof body !== "object" || body === null) return null;
  const { kind, text, sources, contact, language } = body as Record<string, unknown>;
  if (kind === "no_answer" || kind === "off_topic" || kind === "small_talk") return { kind, malay: language === "ms" };
  if (kind !== "answer" || typeof text !== "string" || !text.trim() || !Array.isArray(sources)) return null;
  return {
    kind,
    text: text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean),
    contact: contact === true,
    sources: (sources as { type?: string; id?: string }[]).flatMap(({ type, id }) => (type && NODES[type] && id ? [`${NODES[type]}:${id}`] : [])),
  };
}

/** Throws when there is no reply, for whatever reason: the search then answers instead. */
export async function askAi(question: string, before: string[]): Promise<AiReply> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/dmt-chat`, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ question, before }),
    signal: AbortSignal.timeout(28000),
  });
  const reply = response.ok ? readReply(await response.json()) : null;
  if (!reply) throw new Error(`HTTP ${response.status}`);
  return reply;
}
