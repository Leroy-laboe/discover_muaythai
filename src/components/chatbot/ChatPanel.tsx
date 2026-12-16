"use client";

import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type ReactNode, type Ref, type RefObject } from "react";
import Image from "next/image";
import { ArrowLeft, House, MessageCircleMore, Minus, RotateCcw, SendHorizontal, X, type LucideIcon } from "lucide-react";
import { AI_WORDS, assistant } from "@/data/chatbot";
import { brand } from "@/data/navigation";
import { aiIsOn } from "@/lib/chatbot/ask";
import { MENU, atMenu, optionsAt, replyTo, typedIn, type Move, type Replies, type Reply as ReplyType, type Turns } from "@/lib/chatbot/conversation";
import type { ChatGuide, ChatLink } from "@/lib/chatbot/types";
import { Answer, Bubble, ContactLinks, Said } from "./Answer";
import { Choice, Suggestions, Topics } from "./ChatHome";
import { useSheet } from "./useSheet";

/** Where the page itself says how to reach DMT: offered when the chatbot has nothing of its own. */
const CONTACT_SECTION: ChatLink[] = [{ kind: "page", label: "See how to contact DMT", href: "/#contact" }];

/** The banner's height, unfolded. */
const BANNER = "h-[10.5rem] @lg:h-[clamp(10.5rem,28svh,15.5rem)]";

/** Closes the chat the way it came, then does what it is given. */
export type Leave = (then: () => void) => void;

interface ChatPanelProps {
  id: string;
  /** For the chat button, which closes the chat too. */
  ref: Ref<Leave>;
  /** The button it grows out of. */
  button: RefObject<HTMLButtonElement | null>;
  /** Null until it has been read. */
  guide: ChatGuide | null;
  failed: boolean;
  turns: Turns;
  /** The AI's, to what was typed. */
  replies: Replies;
  onMove: (action: Move) => void;
  onRetry: () => void;
  /** Puts it away; the conversation stays. */
  onMinimise: () => void;
  /** Puts it away and forgets the conversation. */
  onEnd: () => void;
}

/**
 * The chat, after the client's mockup: banner, greeting, topic cards, suggested
 * questions and a box to type in. Once a conversation starts the banner folds
 * away and Back, Main menu and Restart appear. It sits beside the floating
 * buttons, and the page stays usable behind it. On phones it is a sheet over the
 * lower part of the page: the site's header and some of the page stay in view,
 * the page keeps its place, and a tap on it puts the chat away.
 */
export function ChatPanel({ id, ref, button, guide, failed, turns, replies, onMove, onRetry, onMinimise, onEnd }: ChatPanelProps) {
  const { sheet: panel, shade, leave, handle } = useSheet(button, onMinimise);
  useImperativeHandle(ref, () => leave);
  const log = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const chose = useRef(false);
  const [text, setText] = useState("");
  /** Said to screen readers after Back and Restart, which take text away instead of adding it. */
  const [moved, setMoved] = useState("");

  useEffect(() => panel.current?.focus({ preventScroll: true }), [panel]);

  // Shows the newest answer from its first line, however long it is.
  useEffect(() => {
    const view = log.current;
    if (!view || !guide) return;
    const latest = view.querySelector<HTMLElement>("[data-turn]:last-of-type");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ top: latest ? latest.offsetTop - 14 : 0, behavior: calm ? "auto" : "smooth" });
    // The button that was pressed is gone, so the keyboard goes on from the new ones.
    if (chose.current) choices.current?.focus({ preventScroll: true });
    chose.current = false;
  }, [turns, guide, replies]);

  const home = !turns.length;
  const options = guide ? optionsAt(guide, turns, replies) : [];
  const waiting = guide !== null && !home && typedIn(turns.at(-1)!) !== null && replyTo(guide, turns, turns.length - 1, replies).kind === "waiting";
  const empty = guide !== null && !guide.menu.length;

  const go = (action: Move, said = "") => {
    chose.current = true;
    setMoved(said);
    onMove(action);
  };
  const choose = (option: string) => go({ type: "choose", id: option });
  const back = () => {
    const last = turns.at(-2);
    const place = last && last !== MENU ? (typedIn(last) ?? guide?.nodes[last]?.label) : "the main menu";
    go({ type: "back" }, `Back to ${place}`);
  };
  const ask = (event: FormEvent) => {
    event.preventDefault();
    if (!guide || waiting || !text.trim()) return;
    setMoved("");
    onMove({ type: "ask", text });
    setText("");
  };

  return (
    <>
      <div ref={shade} aria-hidden onClick={() => leave(onMinimise)} className="chat-shade fixed inset-0 z-10 touch-none bg-black/55 backdrop-blur-[2px] sm:hidden" />
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-label={assistant.name}
        tabIndex={-1}
        className="chat-panel group/chat @container fixed inset-x-2.5 bottom-[calc(var(--sheet-lift,0px)+var(--sheet-gap))] z-10 flex h-[calc(min(80svh,var(--sheet-room,100svh)-4.5rem)-var(--sheet-gap))] flex-col overflow-hidden rounded-[1.5rem] border border-white/80 [--sheet-gap:1.125rem] data-typing:[--sheet-gap:0.5rem] bg-ink font-section text-paper-ink shadow-[0_24px_70px_-12px_rgb(0_0_0/0.7)] outline-none [color-scheme:light] sm:inset-x-auto sm:bottom-3 sm:right-[5.25rem] sm:h-[min(calc(100svh-1.5rem),50rem)] sm:w-[min(43rem,calc(100vw-6rem))] sm:[@media(height<34rem)]:w-[26rem] lg:right-[calc(max(1.25rem,var(--u)*33)+max(3.25rem,var(--u)*74)+1rem)]"
      >
        <div {...handle} className="relative flex shrink-0 items-center gap-2.5 py-2.5 pl-4 pr-3 text-white @max-xs:gap-2 @max-xs:pl-3 max-sm:touch-none max-sm:select-none max-sm:pt-4 @lg:gap-4 @lg:py-3.5 @lg:pl-8 @lg:pr-5">
          {/* Says that the sheet can be pulled down. */}
          <span aria-hidden className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/35 sm:hidden" />
          {brand.logoSrc && (
            <Image src={brand.logoSrc} alt={brand.name} width={brand.logoWidth} height={brand.logoHeight} sizes="136px" draggable={false} className="h-8 w-auto @max-xs:h-6 @lg:h-11" />
          )}
          <svg aria-hidden viewBox="0 0 24 36" className="hidden h-9 shrink-0 text-fight @lg:block">
            <path d="M18.5 0 20 1 13 17.5 16.5 16 11 22 4.5 36 3 35.5 9 20.5 5 22.5 11.5 15Z" fill="currentColor" />
          </svg>
          <div aria-hidden className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem] font-bold leading-tight @max-xs:text-[0.8125rem] @lg:text-[1.0625rem]">{assistant.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-white/90 @lg:text-[0.8125rem]">
              <span className={`size-2 shrink-0 rounded-full ${guide ? "bg-[#1fd13a]" : failed ? "bg-fight" : "bg-[#f5b921]"}`} />
              <span className="truncate">
                {guide ? "Online" : failed ? "Not available right now" : "Connecting…"}
                {guide && <span className="hidden @lg:inline"> • {assistant.invitation}</span>}
              </span>
            </p>
          </div>
          <HeaderButton icon={Minus} onClick={() => leave(onMinimise)}>Minimise the chat</HeaderButton>
          <HeaderButton icon={X} onClick={() => leave(onEnd)}>Close and end the chat</HeaderButton>
        </div>

        {/* The banner: folded to its red edge once someone has asked something. */}
        <div
          aria-hidden
          className={`relative shrink-0 overflow-hidden rounded-t-[1.5rem] border-t-2 border-fight bg-ink transition-[height] duration-500 ease-strike motion-reduce:transition-none [@media(height<34rem)]:h-7! max-sm:touch-none max-sm:group-data-typing/chat:h-7 ${home ? BANNER : "h-7"}`}
        >
          <div className={`absolute inset-x-0 top-0 ${BANNER} transition-opacity duration-300 [@media(height<34rem)]:opacity-0 max-sm:group-data-typing/chat:opacity-0 ${home ? "" : "opacity-0"}`}>
            <Image
              src={assistant.photo.src}
              alt=""
              width={assistant.photo.width}
              height={assistant.photo.height}
              sizes="(width < 40rem) 75vw, 30rem"
              quality={90}
              className="absolute right-0 top-0 h-full w-[66%] object-cover object-[72%_0%] [mask-image:linear-gradient(to_right,transparent,#000_30%)] @lg:object-[60%_0%]"
            />
            <div className="relative flex h-full flex-col justify-center pb-5 pl-4 text-white @lg:pl-8">
              <p className="font-heading text-[1.25rem] font-black uppercase italic leading-[1.02] tracking-[-0.02em] @lg:text-[1.75rem]">
                {assistant.headline.lead}<br />
                <span className="text-fight">{assistant.headline.accent}</span>
              </p>
              <p className="mt-1 font-heading text-[0.5rem] font-bold uppercase italic tracking-[0.34em] @lg:text-[0.625rem]">{assistant.headline.tagline}</p>
              <svg viewBox="0 0 60 5" className="mt-2 w-12 text-fight @lg:mt-3 @lg:w-[3.75rem]"><path d="M0 3.4 58 0 60 1.2 22 3.6 1 5Z" fill="currentColor" /></svg>
              <p className="mt-2 max-w-[8.5rem] text-[0.75rem] font-medium leading-snug @lg:mt-2.5 @lg:max-w-[14rem] @lg:text-[0.9375rem]">{assistant.line}</p>
            </div>
          </div>
        </div>

        <div className="relative -mt-5 flex min-h-0 flex-1 flex-col rounded-t-[1.5rem] bg-white">
          <div ref={log} className="relative flex-1 overflow-y-auto overscroll-contain rounded-t-[1.5rem] px-3.5 pb-3 pt-4 @lg:px-5">
            {/* aria-live comes with the role: each new answer is read out. */}
            <div role="log" aria-label="Conversation" className="space-y-3.5">
              {guide ? (
                <>
                  <Said>
                    {empty ? (
                      <>
                        <Bubble><p>Hello! There is nothing to choose from here yet. Please contact DMT and the team will help you.</p></Bubble>
                        <ContactLinks links={guide.contacts} onFollow={() => leave(onMinimise)} />
                      </>
                    ) : <Greeting {...guide.welcome} />}
                  </Said>
                  {turns.map((turn, i) => {
                    const typed = typedIn(turn);
                    return (
                      <section key={`${i}-${turn}`} data-turn className="chat-turn space-y-3.5 pt-1">
                        <p className="ml-auto w-fit max-w-[80%] break-words rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-[0.9375rem] font-medium leading-snug text-white">
                          <span className="sr-only">{typed === null ? "You chose: " : "You asked: "}</span>
                          {typed ?? (turn === MENU ? "Main menu" : guide.nodes[turn].label)}
                        </p>
                        <Said>
                          {turn === MENU ? <Bubble><p>What would you like to know?</p></Bubble>
                            : typed !== null ? <Reply guide={guide} reply={replyTo(guide, turns, i, replies)} onFollow={() => leave(onMinimise)} />
                            : <Answer node={guide.nodes[turn]} onFollow={() => leave(onMinimise)} />}
                        </Said>
                      </section>
                    );
                  })}
                </>
              ) : failed ? (
                <Said>
                  <Bubble><p>The chat can’t load right now. Please try again in a moment, or contact DMT.</p></Bubble>
                  <button type="button" onClick={onRetry} className="min-h-11 cursor-pointer rounded-xl border border-brand px-5 text-[0.9375rem] font-semibold text-brand transition-colors hover:bg-[#fff6f7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    Try again
                  </button>
                  <ContactLinks links={CONTACT_SECTION} onFollow={() => leave(onMinimise)} />
                </Said>
              ) : (
                <Said><Dots>Loading</Dots></Said>
              )}
            </div>

            {guide && options.length > 0 && (
              <div ref={choices} role="group" aria-label="Your choices" tabIndex={-1} className="mt-4 space-y-4 outline-none">
                {atMenu(turns) ? <Topics guide={guide} options={options} onChoose={choose} /> : (
                  <div className="chat-stagger grid gap-2.5 @xl:grid-cols-2">
                    {options.map((option) => <Choice key={`${turns.length}-${option}`} node={guide.nodes[option]} onChoose={choose} />)}
                  </div>
                )}
                {home && <Suggestions guide={guide} onChoose={choose} />}
              </div>
            )}
          </div>

          <div className="shrink-0 px-3 pb-3 pt-1 @lg:px-4 @lg:pb-4">
            {!home && (
              <div role="group" aria-label="Move around the chat" className="mb-1 flex gap-1">
                <Control icon={ArrowLeft} onClick={back}>Back</Control>
                <Control icon={House} off={atMenu(turns)} onClick={() => go({ type: "menu" })}>Main menu</Control>
                <Control icon={RotateCcw} onClick={() => go({ type: "restart" }, "The chat has started again.")}>Restart</Control>
              </div>
            )}
            <form onSubmit={ask} className="flex items-center gap-2.5 rounded-full border border-[#e3e3e7] bg-white py-1.5 pl-4 pr-1.5 shadow-[0_3px_12px_rgb(0_0_0/0.13)] transition-colors focus-within:border-brand">
              <MessageCircleMore aria-hidden className="hidden size-6 shrink-0 text-[#2d2f35] @md:block" strokeWidth={1.8} />
              {/* 16px on phones: smaller, and iPhones zoom the page in. */}
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                aria-label="Your question"
                placeholder={assistant.placeholder}
                maxLength={200}
                autoComplete="off"
                enterKeyHint="send"
                className="min-w-0 flex-1 truncate bg-transparent text-base outline-none placeholder:text-[0.8125rem] placeholder:text-[#6a6c73] @md:placeholder:text-[0.9375rem] @lg:text-[0.9375rem]"
              />
              <button
                type="submit"
                aria-disabled={!guide || waiting || !text.trim()}
                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hot focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className="sr-only">Send</span>
                <SendHorizontal aria-hidden className="size-5 -rotate-[20deg]" strokeWidth={2} />
              </button>
            </form>
            {aiIsOn && <p className="-mx-2 mt-1.5 text-center text-[0.6875rem] leading-tight text-[#63656c]">{assistant.notice}</p>}
          </div>
        </div>
        <p role="status" className="sr-only">{moved}</p>
      </div>
    </>
  );
}

/** The closing question stands out, as in the mockup. */
function Greeting({ title, text }: ChatGuide["welcome"]) {
  return (
    <Bubble>
      {title && <p className="text-[1.0625rem] font-bold leading-snug">{title}</p>}
      {text.map((line, i) => (
        <p key={i} className={i === text.length - 1 && line.endsWith("?") ? "font-bold" : undefined}>{line}</p>
      ))}
    </Bubble>
  );
}

function Dots({ children }: { children: string }) {
  return (
    <div className="flex w-fit items-center gap-1.5 rounded-2xl bg-[#f0f0f3] px-4 py-3.5">
      <span className="sr-only">{children}</span>
      {[0, 1, 2].map((dot) => (
        <span key={dot} aria-hidden className="chat-dot size-2 rounded-full bg-[#7b7d84]" style={{ animationDelay: `${dot * 160}ms` }} />
      ))}
    </div>
  );
}

/** To something typed: the AI's answer; or, without it, the published answer that fits, the ones that may, or that there is none. */
function Reply({ guide, reply, onFollow }: { guide: ChatGuide; reply: ReplyType; onFollow: () => void }) {
  if (reply.kind === "waiting") return <Dots>Looking that up</Dots>;
  if (reply.kind === "answer") {
    const sources = reply.sources.map((id) => guide.nodes[id]).filter((node) => node !== undefined);
    // Said by the records, not left to the AI: that something hasn't started, or is over.
    const timing = sources.length && sources.every((node) => node.timing === sources[0].timing) ? sources[0].timing : undefined;
    const node = { id: "", label: "", text: reply.text, figures: [], timing, unconfirmed: [], links: reply.contact ? guide.contacts : [], options: [] };
    return <Answer node={node} onFollow={onFollow} />;
  }
  if (reply.kind !== "found") {
    return (
      <>
        <Bubble><p>{AI_WORDS[reply.kind][reply.malay ? "ms" : "en"]}</p></Bubble>
        {reply.kind === "no_answer" && <ContactLinks links={guide.contacts} onFollow={onFollow} />}
      </>
    );
  }
  if (reply.answer) return <Answer node={reply.answer} onFollow={onFollow} />;
  if (reply.others.length) return <Bubble><p>This is what I have about that. Choose one to read it:</p></Bubble>;
  return (
    <>
      <Bubble><p>I don’t have an answer to that. Try other words, choose a topic below, or ask DMT directly.</p></Bubble>
      <ContactLinks links={guide.contacts} onFollow={onFollow} />
    </>
  );
}

function HeaderButton({ icon: Icon, onClick, children }: { icon: LucideIcon; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/[0.07] text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
      <span className="sr-only">{children}</span>
      <Icon aria-hidden className="size-5" strokeWidth={2.4} />
    </button>
  );
}

/** Stays focusable while it has nothing to do, so the keyboard's place isn't lost when it switches off. */
function Control({ icon: Icon, off = false, onClick, children }: { icon: LucideIcon; off?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-disabled={off}
      onClick={off ? undefined : onClick}
      className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold text-[#3a3c42] transition-colors hover:text-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-default aria-disabled:text-[#8d8f96]"
    >
      <Icon aria-hidden className="size-4" strokeWidth={2.2} />
      {children}
    </button>
  );
}
