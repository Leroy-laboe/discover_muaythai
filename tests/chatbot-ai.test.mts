import assert from "node:assert/strict";
import { test } from "node:test";
import { readReply } from "../src/lib/chatbot/ask.ts";
import { before, move, optionsAt, replyKey, replyTo, type Replies, type Turns } from "../src/lib/chatbot/conversation.ts";
import type { ChatGuide, ChatNode } from "../src/lib/chatbot/types.ts";
import { checkReply, createHandler, readRequest, type ContentRecord } from "../supabase/functions/dmt-chat/index.ts";

// The function -----------------------------------------------------------------

const record = (id: string, title: string, body: string, more: Partial<ContentRecord> = {}): ContentRecord =>
  ({ source_type: "services", source_id: id, title, body, time_scope: "current", period_label: null, unconfirmed_details: [], ...more });
const records = [
  record("gym", "Dragon Muay Thai Gym", "In Jalan Alor.", { unconfirmed_details: ["Fees"] }),
  record("aiu", "Gym at AIU", "DMT will manage it.", { source_type: "locations", time_scope: "planned" }),
  record("stat", "Youth reached", "1,400+ over 12 years", { source_type: "impact_stats" }),
];
const said = (text: string, cited: unknown[] = [1], more = {}) => checkReply({ kind: "answer", text, records: cited, contact: false, language: "en", ...more }, records);

test("an answer keeps its sources, and loses any Markdown", () => {
  assert.deepEqual(said("**Yes.** It is in Jalan Alor.\n- one\n- two", [1, 1, 2], { contact: true }), {
    kind: "answer", text: "Yes. It is in Jalan Alor.\n• one\n• two", language: "en", contact: true,
    sources: [{ type: "services", id: "gym" }, { type: "locations", id: "aiu" }],
  });
});
test("what the records don't back is not an answer", () => {
  for (const [text, cited] of [
    ["It costs RM50.", [1]], ["Classes start on 3 January.", [2]], ["Call 012-345 6789.", [1]], ["Over 1400 people.", [1]],
    ["See https://example.com", [1]], ["Write to a@example.com", [1]], ["DMT is the best.", []], ["Our classes are open.", []], ["DMT is open.", [9, 0, "1"]], ["", [1]],
  ] as [string, unknown[]][]) assert.equal(said(text, cited).kind, "no_answer", text);
  assert.equal(said("Muay Thai is a striking sport from Thailand, and beginners can learn it.", []).kind, "answer", "general information needs no record");
  assert.equal(said("It has 8 weapons.", []).kind, "no_answer", "but no figures");
  assert.equal(said("More than 1400 people in 12 years.", [3]).kind, "answer", "its own figures are fine");
  for (const broken of [null, "text", {}, { kind: "answer" }, { kind: "other" }]) assert.deepEqual(checkReply(broken, records), { kind: "no_answer", language: "en" });
  assert.deepEqual(checkReply({ kind: "small_talk", text: "Buy now!", language: "ms" }, records), { kind: "small_talk", language: "ms" }, "the AI's own words are dropped");
  assert.deepEqual(checkReply({ kind: "off_topic", text: "A poem", language: "en" }, records), { kind: "off_topic", language: "en" });
});
test("the visitor's own age may be said back, but no other number of theirs", () => {
  const reply = (text: string, question: string) => checkReply({ kind: "answer", text, records: [1], contact: true, language: "en" }, records, question).kind;
  assert.equal(reply("At 12 years old, you could ask a parent to contact DMT.", "how can this help me out Im a 12 year old boy"), "answer");
  assert.equal(reply("A 12-year-old can build confidence.", "I'm 12, can you help?"), "answer");
  assert.equal(reply("Dia berumur 14 tahun.", "anak saya umur 14"), "answer");
  assert.equal(reply("Children must be 10 years old.", "Im a 12 year old boy"), "no_answer", "an age limit it made up");
  assert.equal(reply("Yes, it costs RM50.", "is it RM50?"), "no_answer");
  assert.equal(reply("It costs RM12.", "Im a 12 year old boy"), "no_answer");
  assert.equal(reply("The price is 14.", "my son is 14"), "no_answer");
  assert.equal(reply("Yes, at 3 on Monday.", "is the class at 3 on Monday"), "no_answer");
});
test("only a question of a sensible length is taken", () => {
  for (const body of [null, "x", {}, { question: " " }, { question: 5 }, { question: "x".repeat(301) }]) assert.equal(readRequest(body), null);
  assert.deepEqual(readRequest({ question: " a\n b ", before: ["1", "2", 3, "4", "5", "6"] }), { question: "a b", before: ["2", "4", "5", "6"] });
});

type Call = { url: string; headers: Record<string, string>; body: Record<string, unknown> | null };
function setUp({ groq = () => Response.json({}), quota = () => true, env = {}, content = records }: {
  groq?: () => Response; quota?: (body: Record<string, unknown>) => boolean; env?: Record<string, string | undefined>; content?: ContentRecord[];
} = {}) {
  const calls: Call[] = [];
  const settings: Record<string, string | undefined> = {
    SUPABASE_URL: "https://db.test", SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_p"}', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_s"}', GROQ_API_KEY: "gsk_test", ...env,
  };
  const handle = createHandler((name) => settings[name], (async (url: string, init: RequestInit) => {
    const body = init.body ? JSON.parse(init.body as string) : null;
    calls.push({ url, headers: init.headers as Record<string, string>, body });
    if (url.includes("groq.com")) return groq();
    if (url.includes("consume_quota")) return Response.json(quota(body));
    if (url.includes("record_chat_usage")) return new Response(null, { status: 204 });
    return Response.json(content);
  }) as typeof fetch);
  const ask = (body: unknown = { question: "Where is the gym?" }) =>
    handle(new Request("https://f.test", { method: "POST", headers: { "cf-connecting-ip": "203.0.113.9" }, body: JSON.stringify(body) }));
  return { calls, ask, handle, to: (part: string) => calls.filter((call) => call.url.includes(part)) };
}
const groqSays = (reply: unknown) => () => Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }], usage: { prompt_tokens: 900, completion_tokens: 40 } });
const good = { kind: "answer", text: "In Jalan Alor.", records: [1], contact: false, language: "en" };
const quiet = async <T,>(run: () => Promise<T>) => {
  const [error, warn] = [console.error, console.warn];
  const lines: string[] = [];
  console.error = console.warn = (line) => { lines.push(String(line)); };
  try { return { result: await run(), lines: lines.join("\n") }; } finally { console.error = error; console.warn = warn; }
};

test("a question is answered from the published content, and only counted", async () => {
  const { ask, to } = setUp({ groq: groqSays(good) });
  const response = await ask({ question: "Where is the gym?", before: ["Our Services"] });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { kind: "answer", text: "In Jalan Alor.", language: "en", contact: false, sources: [{ type: "services", id: "gym" }] });
  assert.equal(to("published_content")[0].headers.apikey, "sb_publishable_p", "read as a visitor, never with the secret key");
  const [system, user] = to("groq.com")[0].body!.messages as { content: string }[];
  assert.match(system.content, /\[1\] Dragon Muay Thai Gym: In Jalan Alor\. Not confirmed: Fees\./);
  assert.match(system.content, /\[2\] \(PLANNED, has not started\) Gym at AIU/);
  assert.ok(!system.content.includes("Where is the gym"), "the part that repeats stays the same for everyone");
  assert.match(user.content, /Our Services[\s\S]*Where is the gym\?/);
  assert.deepEqual(to("record_chat_usage")[0].body, { p_model: "openai/gpt-oss-120b", p_tokens_in: 900, p_tokens_out: 40, p_is_fallback: false });
  const counted = to("consume_quota").map((call) => call.body!);
  assert.deepEqual(counted.map((one) => [one.p_limit, one.p_window_seconds]), [[6, 60], [40, 86400], [500, 86400]]);
  assert.match(String(counted[0].p_subject_hash), /^[0-9a-f]{64}$/);
  assert.equal(counted[2].p_subject_hash, "all");
});
test("over a limit, Groq isn't asked", async () => {
  for (const quota of [(body: Record<string, unknown>) => body.p_window_seconds !== 60, (body: Record<string, unknown>) => body.p_subject_hash !== "all"]) {
    const { ask, to } = setUp({ quota });
    assert.equal((await ask()).status, 429);
    assert.equal(to("groq.com").length, 0);
  }
  const { ask, to } = setUp({ groq: groqSays(good), env: { CHAT_DAILY_LIMIT: "90" } });
  await ask();
  assert.equal(to("consume_quota")[2].body!.p_limit, 90);
});
test("failures are told apart, and neither the question nor a key is logged", async () => {
  for (const [options, status] of [
    [{ env: { GROQ_API_KEY: undefined } }, 503], [{ groq: () => new Response("no", { status: 500 }) }, 503], [{ groq: () => new Response("", { status: 429 }) }, 429],
    [{ groq: () => Response.json({ error: { code: "bad", message: "Where is the gym?" } }, { status: 400 }) }, 503], [{ env: { SUPABASE_SECRET_KEYS: undefined } }, 503],
  ] as [Parameters<typeof setUp>[0], number][]) {
    const { result, lines } = await quiet(() => setUp(options).ask());
    assert.equal(result.status, status);
    assert.ok(lines && !/where is the gym|gsk_test|sb_secret/i.test(lines), lines);
  }
  const cut = setUp({ groq: () => Response.json({ choices: [{ message: { content: '{"kind":"ans' } }] }) });
  assert.deepEqual(await (await cut.ask()).json(), { kind: "no_answer", language: "en" });
});
test("the browser may call it, and nothing but questions gets in", async () => {
  const { handle, ask, calls } = setUp();
  const preflight = await handle(new Request("https://f.test", { method: "OPTIONS" }));
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get("Access-Control-Allow-Headers")!, /apikey.*content-type/);
  assert.equal((await handle(new Request("https://f.test"))).status, 405);
  assert.equal((await ask({ question: "" })).status, 400);
  assert.equal(calls.length, 0);
});
test("the old keys work too, and much content is searched instead of sent whole", async () => {
  const content = Array.from({ length: 60 }, (_, i) => record(String(i), `Title ${i}`, "word ".repeat(100)));
  const { ask, to } = setUp({ groq: groqSays({ ...good, kind: "no_answer" }), content, env: { SUPABASE_PUBLISHABLE_KEYS: undefined, SUPABASE_ANON_KEY: "old-anon" } });
  await ask();
  assert.equal(to("search_published_content")[0].headers.Authorization, "Bearer old-anon");
  assert.deepEqual(to("record_chat_usage")[0].body!.p_is_fallback, true);
});

// The website ------------------------------------------------------------------

const node = (id: string, label: string, more: Partial<ChatNode> = {}): ChatNode => ({ id, label, text: ["."], figures: [], unconfirmed: [], links: [], options: [], ...more });
const guide: ChatGuide = {
  welcome: { text: ["Hi"] }, menu: ["topic:a"], contacts: [],
  nodes: Object.fromEntries([node("topic:a", "Our Services"), node("service:gym", "Dragon Gym"), node("question:q", "Where are you?")].map((one) => [one.id, one])),
};
const ask = (turns: Turns, text: string) => move(turns, { type: "ask", text });

test("only a real reply of the function's is taken", () => {
  for (const body of [null, {}, { error: "limit" }, { kind: "answer", text: "" }, { kind: "answer", text: "x" }]) assert.equal(readReply(body), null);
  assert.deepEqual(readReply({ kind: "answer", text: "One.\n\nTwo.", contact: true, language: "en", sources: [{ type: "services", id: "gym" }, { type: "organisation_settings", id: "x" }] }),
    { kind: "answer", text: ["One.", "Two."], contact: true, sources: ["service:gym"] });
});
test("waiting, answered, and the search when the AI can't be reached", () => {
  const turns = ask(["topic:a"], "dragon prices please");
  const at = (reply: Replies[string]): Replies => ({ [replyKey(turns, 1)]: reply });
  assert.deepEqual(optionsAt(guide, turns, at("waiting")), [], "nothing to press yet");
  assert.deepEqual(optionsAt(guide, turns, at({ kind: "answer", text: ["."], contact: true, sources: ["service:gym", "service:withdrawn"] })), ["service:gym"], "where it comes from");
  assert.deepEqual(optionsAt(guide, turns, at({ kind: "no_answer", malay: false })), ["service:gym"], "what may still help");
  assert.deepEqual(optionsAt(guide, turns, at({ kind: "small_talk", malay: false })), ["topic:a"]);
  assert.equal(replyTo(guide, turns, 1, at("failed")).kind, "found");
  assert.equal(replyTo(guide, turns, 1, {}).kind, "found", "with the AI switched off");
  assert.deepEqual(before(guide, turns, 1, {}), ["Visitor opened: Our Services"]);
  const answered = at({ kind: "answer", text: ["One.", "Two."], contact: false, sources: [] });
  assert.deepEqual(before(guide, [...turns, "menu"], 3, answered), ["Visitor opened: Our Services", "Visitor: dragon prices please / You: One. Two."], "its own answers too");
  assert.deepEqual(before(guide, turns, 2, at("failed")), ["Visitor opened: Our Services", "Visitor: dragon prices please"]);
});
test("a greeting is greeted, with or without the AI; a question that starts with one is a question", () => {
  for (const [typed, malay] of [["hey", false], ["Good morning!", false], ["thank you", false], ["terima kasih", true]] as const) {
    assert.deepEqual(replyTo(guide, ask([], typed), 0, {}), { kind: "small_talk", malay });
  }
  for (const typed of ["hi, where is the gym", "???"]) assert.equal(replyTo(guide, ask([], typed), 0, {}).kind, "found");
});
test("a button's own words never go to the AI", () => {
  const reply = replyTo(guide, ask([], "where are you"), 0, {});
  assert.ok(reply.kind === "found" && reply.exact && reply.answer?.id === "question:q");
});
