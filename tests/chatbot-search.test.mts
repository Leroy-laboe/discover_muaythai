import assert from "node:assert/strict";
import { test } from "node:test";
import { move, optionsAt, stillValid } from "../src/lib/chatbot/conversation.ts";
import { findAnswers } from "../src/lib/chatbot/search.ts";
import type { ChatGuide, ChatNode } from "../src/lib/chatbot/types.ts";

const node = (id: string, label: string, more: Partial<ChatNode> = {}): ChatNode => ({ id, label, text: [], figures: [], unconfirmed: [], links: [], options: [], ...more });
const guide: ChatGuide = {
  welcome: { text: ["Hi"] }, menu: ["about", "general"], contacts: [],
  nodes: Object.fromEntries([
    node("about", "About Discover Muaythai", { slug: "about-dmt", options: ["what"] }),
    node("general", "General Enquiries", { slug: "general-enquiries" }),
    node("what", "What does DMT do?"),
    node("mobile", "Mobile Muay Thai", { text: ["Trainers travel to you."], unconfirmed: ["Prices"], options: ["how"] }),
    node("how", "How does Mobile Muay Thai work?"),
    node("school", "Can DMT run a programme at our school?", { keywords: ["sekolah"] }),
    node("aiu", "Can I join classes at AIU now?", { keywords: ["kelas"], unconfirmed: ["Fees", "Opening date"] }),
  ].map((one) => [one.id, one])),
};
const answer = (typed: string) => findAnswers(guide, typed).answer?.id;

test("a question typed as it is written is answered, whatever its capitals and marks", () => {
  assert.equal(answer("what does dmt do"), "what");
  assert.equal(answer("How does mobile muay thai work"), "how");
});
test("one that clearly fits is answered, in other words or in Malay too", () => {
  assert.equal(answer("do you go to schools?"), undefined, "\"go\" is not in it, so it is offered instead");
  assert.deepEqual(findAnswers(guide, "do you go to schools?").others, ["school"]);
  assert.equal(answer("ada kelas?"), "aiu");
  assert.equal(answer("What is your phone number?"), "general");
});
test("several that may fit are offered, and what isn't confirmed counts", () => {
  assert.deepEqual(new Set(findAnswers(guide, "how much does it cost").others), new Set(["mobile", "aiu"]));
});
test("nothing is made up", () => {
  for (const typed of ["pizza", "???", "what is the", "<b>x</b>", "__proto__"]) assert.deepEqual(findAnswers(guide, typed), { others: [] });
});
test("typing is a turn like any other", () => {
  const typed = move(["about"], { type: "ask", text: "  how much does it cost " });
  assert.equal(typed.length, 2);
  assert.equal(move(typed, { type: "ask", text: "  " }), typed);
  assert.deepEqual(new Set(optionsAt(guide, typed)), new Set(["mobile", "aiu"]));
  assert.deepEqual(optionsAt(guide, move([], { type: "ask", text: "mobile muay thai" })), ["how"], "an answer's own choices");
  assert.deepEqual(optionsAt(guide, move(["about"], { type: "ask", text: "pizza" })), ["about", "general"], "no answer: the main menu");
  assert.deepEqual(optionsAt(guide, move(typed, { type: "ask", text: "kelas" })), ["about", "general"], "not the choices from before it");
  assert.deepEqual(stillValid(guide, typed), typed);
});
