import { CalendarDays, ChevronRight, GraduationCap, Handshake, MessageCircleMore } from "lucide-react";
import { LineIcon } from "@/components/ui/LineIcon";
import { SUGGESTED_QUESTIONS, TOPIC_CARDS, TOPIC_ICONS, type TopicIcon } from "@/data/chatbot";
import type { ChatGuide, ChatNode } from "@/lib/chatbot/types";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

interface TopicsProps {
  guide: ChatGuide;
  /** The main menu's topics on offer. */
  options: string[];
  onChoose: (id: string) => void;
}

/** The main menu: a card for each main topic, and slim buttons for the rest. */
export function Topics({ guide, options, onChoose }: TopicsProps) {
  const topics = Object.values(guide.nodes).filter((node) => node.slug);
  const cards = TOPIC_CARDS.flatMap((card) => {
    const node = topics.find((topic) => topic.slug === card.slug);
    return node ? [{ ...card, node }] : [];
  });
  const rest = options.map((id) => guide.nodes[id]).filter((node) => !cards.some((card) => card.node === node));
  return (
    <div className="space-y-2.5">
      {cards.length > 0 && (
        <div className="chat-stagger grid grid-cols-2 gap-2.5 @xl:grid-cols-4">
          {cards.map(({ node, icon, hint }) => (
            <button
              key={node.id}
              type="button"
              onClick={() => onChoose(node.id)}
              className={`group flex cursor-pointer flex-col items-start rounded-2xl border border-[#e3e3e7] bg-white p-3 text-left shadow-[0_2px_5px_rgb(0_0_0/0.09)] transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_8px_18px_-6px_rgb(0_0_0/0.22)] @xl:p-3.5 ${focus}`}
            >
              <Icon name={icon} className="size-8 text-brand" />
              <span className="mt-1.5 text-[0.9375rem] font-bold leading-[1.2]">{node.label}</span>
              <span className="mt-1 flex w-full flex-1 items-center gap-1">
                <span className="min-w-0 flex-1 self-start text-[0.8125rem] leading-snug text-[#4d4f56]">{hint}</span>
                <ChevronRight aria-hidden className="-mr-1 size-[1.125rem] shrink-0 text-brand transition-transform group-hover:translate-x-0.5" strokeWidth={2.6} />
              </span>
            </button>
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <div className="chat-stagger grid gap-2.5 [--after:4] @md:grid-cols-2">
          {rest.map((node) => <Choice key={node.id} node={node} onChoose={onChoose} />)}
        </div>
      )}
    </div>
  );
}

/** One of the buttons that follow an answer. */
export function Choice({ node, onChoose }: { node: ChatNode; onChoose: (id: string) => void }) {
  const icon = node.slug ? TOPIC_ICONS[node.slug] : undefined;
  return (
    <button
      type="button"
      onClick={() => onChoose(node.id)}
      className={`group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#e3e3e7] bg-white px-3.5 py-2 text-left text-[0.9375rem] font-semibold leading-snug shadow-[0_1px_3px_rgb(0_0_0/0.07)] transition-colors hover:border-brand hover:bg-[#fff6f7] last:odd:col-span-full ${focus}`}
    >
      {icon && <Icon name={icon} className="size-5 shrink-0 text-brand" />}
      <span className="min-w-0 flex-1">{node.label}</span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-brand transition-transform group-hover:translate-x-0.5" strokeWidth={2.6} />
    </button>
  );
}

const QUESTION_ICONS = { chat: MessageCircleMore, calendar: CalendarDays, education: GraduationCap };

/** "Or try asking": a few questions from deeper in the menu. */
export function Suggestions({ guide, onChoose }: Omit<TopicsProps, "options">) {
  const questions = SUGGESTED_QUESTIONS.flatMap(({ question, icon }) => {
    const node = Object.values(guide.nodes).find((one) => one.label === question);
    return node ? [{ node, Face: QUESTION_ICONS[icon] }] : [];
  });
  if (!questions.length) return null;
  return (
    <div>
      <p className="text-[0.9375rem] font-bold text-[#3a3c42]">Or try asking:</p>
      <div className="chat-stagger mt-2 flex flex-wrap gap-2 [--after:6]">
        {questions.map(({ node, Face }) => (
          <button
            key={node.id}
            type="button"
            onClick={() => onChoose(node.id)}
            className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[#fde8eb] px-3.5 py-1.5 text-left text-[0.8125rem] font-semibold leading-snug transition-colors hover:bg-[#fbd3d9] ${focus}`}
          >
            <Face aria-hidden className="size-[1.125rem] shrink-0 text-brand" />
            {node.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Icon({ name, className }: { name: TopicIcon; className: string }) {
  if (name === "handshake") return <Handshake aria-hidden className={className} strokeWidth={1.7} />;
  if (name === "contact") return <MessageCircleMore aria-hidden className={className} />;
  return <LineIcon name={name} variants={{}} className={className} />;
}
