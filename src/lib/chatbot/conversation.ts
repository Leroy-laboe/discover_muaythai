import { exactAnswer, findAnswers, greeting } from "./search.ts";
import type { ChatGuide, ChatNode } from "./types";

/**
 * Where the visitor is: the buttons they pressed and what they typed, in order.
 * MENU marks a return to the main menu, which keeps what was said above it.
 * Nothing is stored: it lasts as long as the page is open. Only what is typed
 * leaves the browser, and only while the AI is switched on (ask.ts).
 */
export const MENU = "menu";
export type Turns = readonly string[];

const TYPED = "typed:";
/** What the visitor typed, if that is how this turn began. */
export const typedIn = (turn: string) => (turn.startsWith(TYPED) ? turn.slice(TYPED.length) : null);

export type Move = { type: "choose"; id: string } | { type: "ask"; text: string } | { type: "back" } | { type: "menu" } | { type: "restart" };

export function move(turns: Turns, action: Move): Turns {
  switch (action.type) {
    case "choose":
      return [...turns, action.id];
    case "ask": {
      const text = action.text.trim();
      return text ? [...turns, TYPED + text] : turns;
    }
    case "back":
      return turns.slice(0, -1);
    case "menu":
      return atMenu(turns) ? turns : [...turns, MENU];
    case "restart":
      return [];
  }
}

export const atMenu = (turns: Turns) => !turns.length || turns.at(-1) === MENU;

/** What the AI made of something typed: its answer, or that there is none (ask.ts). */
export type AiReply =
  | {
    kind: "answer"; text: string[]; contact: boolean;
    /** The published records it rests on: ids of nodes. */
    sources: string[];
  }
  | { kind: "no_answer" | "off_topic" | "small_talk"; malay: boolean };

/** By replyKey. "failed": it couldn't be asked, and the search answers instead. */
export type Replies = Readonly<Record<string, AiReply | "waiting" | "failed">>;

/** The same words after the same conversation are the same question, so going back never asks twice. */
export const replyKey = (turns: Turns, i: number) => JSON.stringify(turns.slice(0, i + 1));

export type Reply = { kind: "waiting" } | AiReply | { kind: "found"; answer?: ChatNode; others: string[]; exact?: boolean };

/** The reply to what was typed in turn i: a button's own answer if those were its words, a greeting for a greeting, then the AI's, then the search's. */
export function replyTo(guide: ChatGuide, turns: Turns, i: number, replies: Replies): Reply {
  const typed = typedIn(turns[i]) ?? "";
  const exact = exactAnswer(guide, typed);
  if (exact) return { kind: "found", answer: exact, others: [], exact: true };
  const greeted = greeting(typed);
  if (greeted) return { kind: "small_talk", malay: greeted === "ms" };
  const reply = replies[replyKey(turns, i)];
  if (reply === "waiting") return { kind: "waiting" };
  if (reply && reply !== "failed") return reply;
  return { kind: "found", ...findAnswers(guide, typed) };
}

const MOST_SOURCES = 4;

/** The buttons to offer now. After an answer that leads nowhere further, the other choices it stood among. */
export function optionsAt(guide: ChatGuide, turns: Turns, replies: Replies = {}): string[] {
  const known = (ids: string[]) => ids.filter((id) => Object.hasOwn(guide.nodes, id));
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i] === MENU) break;
    const typed = typedIn(turns[i]);
    const next = typed === null ? guide.nodes[turns[i]]?.options ?? [] : afterTyping(guide, turns, i, replies);
    if (!next) return [];
    const options = known(next).filter((id) => !turns.slice(i).includes(id));
    if (options.length) return options;
    // Something typed starts afresh: the main menu, not the choices from before it.
    if (typed !== null) break;
  }
  // The main menu keeps the topics seen before, as the way back to them; only the one open now is left out.
  return known(guide.menu).filter((id) => id !== turns.at(-1));
}

/** Null while the reply is still coming. */
function afterTyping(guide: ChatGuide, turns: Turns, i: number, replies: Replies): string[] | null {
  const reply = replyTo(guide, turns, i, replies);
  switch (reply.kind) {
    case "waiting": return null;
    case "answer": return reply.sources.slice(0, MOST_SOURCES);
    case "no_answer": return findAnswers(guide, typedIn(turns[i])!).others;
    case "off_topic": case "small_talk": return [];
    case "found": return reply.answer ? reply.answer.options : reply.others;
  }
}

/** What came before turn i, questions with their answers: so that "what about Sabah?" can be understood. */
export function before(guide: ChatGuide, turns: Turns, i: number, replies: Replies): string[] {
  return turns.slice(0, i).flatMap((turn, at) => {
    if (turn === MENU) return [];
    const typed = typedIn(turn);
    // A button's answer is a published record, which the AI has already.
    if (typed === null) return guide.nodes[turn] ? [`Visitor opened: ${guide.nodes[turn].label}`] : [];
    const reply = replyTo(guide, turns, at, replies);
    return [`Visitor: ${typed}${reply.kind === "answer" ? ` / You: ${reply.text.join(" ").slice(0, 350)}` : ""}`];
  }).slice(-4);
}

/** After the content was read again: what was said up to the first answer that is no longer published. */
export function stillValid(guide: ChatGuide, turns: Turns): Turns {
  const gone = turns.findIndex((id) => id !== MENU && typedIn(id) === null && !Object.hasOwn(guide.nodes, id));
  return gone < 0 ? turns : turns.slice(0, gone);
}
