import assert from "node:assert/strict";
import { test } from "node:test";
import { MENU, move, optionsAt, stillValid } from "../src/lib/chatbot/conversation.ts";
import type { ChatGuide, ChatNode } from "../src/lib/chatbot/types.ts";

const node = (id: string, options: string[] = []): ChatNode => ({ id, label: id, text: ["."], figures: [], unconfirmed: [], links: [], options });
const guide: ChatGuide = {
  welcome: { text: ["Hi"] }, menu: ["a", "b"], contacts: [],
  nodes: Object.fromEntries([node("a", ["a1", "a2"]), node("b"), node("a1"), node("a2")].map((n) => [n.id, n])),
};

test("starts at the main menu", () => assert.deepEqual(optionsAt(guide, []), ["a", "b"]));
test("an answer's own choices come next", () => assert.deepEqual(optionsAt(guide, ["a"]), ["a1", "a2"]));
test("an answer that leads nowhere offers what stood beside it", () => assert.deepEqual(optionsAt(guide, ["a", "a1"]), ["a2"]));
test("with those used up, the main menu returns", () => assert.deepEqual(optionsAt(guide, ["a", "a1", "a2"]), ["a", "b"]));
test("a topic without choices offers the other topics, not those from before the menu", () => assert.deepEqual(optionsAt(guide, ["a", MENU, "b"]), ["a"]));

test("back, main menu and restart", () => {
  const turns = move(move([], { type: "choose", id: "a" }), { type: "choose", id: "a1" });
  assert.deepEqual(turns, ["a", "a1"]);
  assert.deepEqual(move(turns, { type: "back" }), ["a"]);
  assert.deepEqual(move([], { type: "back" }), []);
  const menu = move(turns, { type: "menu" });
  assert.deepEqual(menu, ["a", "a1", MENU]);
  assert.equal(move(menu, { type: "menu" }), menu, "pressed twice, it is said once");
  assert.deepEqual(move(menu, { type: "back" }), turns);
  assert.deepEqual(move(menu, { type: "restart" }), []);
});

test("a withdrawn answer ends the conversation before it", () => {
  assert.deepEqual(stillValid(guide, ["a", MENU, "b"]), ["a", MENU, "b"]);
  assert.deepEqual(stillValid(guide, ["a", "withdrawn", "b"]), ["a"]);
});
