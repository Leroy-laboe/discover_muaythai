"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { aiIsOn, askAi } from "@/lib/chatbot/ask";
import { before, move, replyKey, replyTo, stillValid, typedIn, type Move, type Replies, type Turns } from "@/lib/chatbot/conversation";
import type { ChatGuide } from "@/lib/chatbot/types";
import { ChatPanel, type Leave } from "./ChatPanel";

const PANEL_ID = "dmt-chat";
/** Opened again later than this, the chatbot reads its content again. */
const FRESH_FOR = 5 * 60 * 1000;

/**
 * The floating chat button and the guided chatbot it opens. The content is only
 * fetched when someone opens it. Minimising keeps the conversation; closing the
 * chat with its cross, or leaving the page, ends it. Nothing is stored, and
 * only a typed question is sent, while the AI is switched on.
 */
export function ChatLauncher({ label, className }: { label: string; className: string }) {
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState<ChatGuide | null>(null);
  const [failed, setFailed] = useState(false);
  const [turns, setTurns] = useState<Turns>([]);
  const [replies, setReplies] = useState<Replies>({});
  const button = useRef<HTMLButtonElement>(null);
  const leave = useRef<Leave>(null);
  const readAt = useRef(0);
  const reading = useRef(false);

  const load = async () => {
    if (reading.current) return;
    reading.current = true;
    setFailed(false);
    try {
      const response = await fetch("/api/chatbot", { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const latest = (await response.json()) as ChatGuide;
      setGuide(latest);
      setTurns((now) => stillValid(latest, now));
      readAt.current = Date.now();
    } catch {
      setFailed(true);
    } finally {
      reading.current = false;
    }
  };

  const go = (action: Move) => {
    const next = move(turns, action);
    setTurns(next);
    const i = next.length - 1;
    const typed = action.type === "ask" && next !== turns ? typedIn(next[i]) : null;
    if (!aiIsOn || !guide || typed === null) return;
    const key = replyKey(next, i);
    const known = replies[key];
    if (known && known !== "failed") return;
    // A button's own words have their answer already, and a greeting needs none.
    const reply = replyTo(guide, next, i, {});
    if (reply.kind !== "found" || reply.exact) return;
    const settle = (result: Replies[string]) => setReplies((now) => ({ ...now, [key]: result }));
    settle("waiting");
    askAi(typed, before(guide, next, i, replies)).then(settle, () => settle("failed"));
  };

  const show = () => {
    setOpen(true);
    if (!guide || Date.now() - readAt.current > FRESH_FOR) load();
  };
  const minimise = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const putAway = () => (leave.current ? leave.current(minimise) : minimise());
  const end = () => {
    setTurns([]);
    setReplies({});
    minimise();
  };

  return (
    <div className="contents" onKeyDown={(event) => event.key === "Escape" && open && putAway()}>
      <button
        ref={button}
        type="button"
        onClick={open ? putAway : show}
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        className={`${className} cursor-pointer bg-[linear-gradient(140deg,#ff2a5c_0%,#e2479c_38%,#8d68ef_68%,#4cb6ff_100%)] shadow-[0_10px_30px_-8px_rgb(226_71_156/0.65)]`}
      >
        <span className="sr-only">{open ? "Minimise the chat" : label}</span>
        {open ? (
          <X aria-hidden className="chat-face size-[46%]" strokeWidth={2.4} />
        ) : (
          <svg aria-hidden viewBox="0 0 24 24" className="chat-face size-[56%]">
            <path
              d="M12 3.6c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-1.1 0-2.1-.15-3-.45L4.6 19.8l1.3-3.7C4.1 14.8 3 13 3 11c0-4.1 4-7.4 9-7.4Z"
              fill="#fff"
            />
            <circle cx="8.2" cy="11" r="1.15" fill="#5a3ea6" />
            <circle cx="12" cy="11" r="1.15" fill="#5a3ea6" />
            <circle cx="15.8" cy="11" r="1.15" fill="#5a3ea6" />
          </svg>
        )}
      </button>
      {open && (
        <ChatPanel
          id={PANEL_ID}
          ref={leave}
          button={button}
          guide={guide}
          failed={failed}
          turns={turns}
          replies={replies}
          onMove={go}
          onRetry={load}
          onMinimise={minimise}
          onEnd={end}
        />
      )}
    </div>
  );
}
