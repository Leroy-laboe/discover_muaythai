import type { LineIconName } from "@/components/ui/LineIcon";

/**
 * How the chat looks (from the client's chat mockup). What it says is not here:
 * topics, questions and answers are published records (lib/chatbot/guide.ts).
 */
export const assistant = {
  name: "DMT Assistant",
  invitation: "Ask me anything about DMT",
  headline: { lead: "Discover", accent: "Muaythai", tagline: "Birth of a Hero" },
  line: "More than a sport. A pathway to youth empowerment.",
  photo: { src: "/images/chatbot/banner.webp", width: 1440, height: 800 },
  placeholder: "Ask me anything about Discover Muaythai…",
  /** Under the box while the AI is switched on: what is typed then goes to Groq. */
  notice: "AI answers from DMT’s information. Please don’t share personal details.",
};

/** Said when there is no answer, or to a greeting or thanks: always these words, never the AI's own. */
export const AI_WORDS = {
  no_answer: {
    en: "I don’t have confirmed information about that. Please contact DMT and the team will help you.",
    ms: "Saya tidak mempunyai maklumat yang disahkan tentang perkara itu. Sila hubungi DMT dan pasukan kami akan membantu anda.",
  },
  off_topic: {
    en: "I can only help with Discover Muaythai. Ask me about its programmes, its locations or working together.",
    ms: "Saya hanya boleh membantu tentang Discover Muaythai. Tanya saya tentang program, lokasi atau kerjasama dengan DMT.",
  },
  small_talk: {
    en: "Happy to help! Ask me about Discover Muaythai, or choose a topic.",
    ms: "Sedia membantu! Tanya saya tentang Discover Muaythai, atau pilih satu topik.",
  },
};

/** An icon of LineIcon's, or one of the chat's own (ChatHome). */
export type TopicIcon = LineIconName | "handshake" | "contact";

/** The four topics drawn as cards on the first screen, by slug. Those not published are left out. */
export const TOPIC_CARDS: { slug: string; icon: TopicIcon; hint: string }[] = [
  { slug: "about-dmt", icon: "people", hint: "Our mission, values and work" },
  { slug: "our-services", icon: "gloves", hint: "Muay Thai, training and more" },
  { slug: "dmt-academy", icon: "pin", hint: "Where we work, and our Academy" },
  { slug: "for-organisations", icon: "handshake", hint: "Team building, schools and CSR" },
];

/** The main menu's other topics are drawn as slim buttons under the cards. */
export const TOPIC_ICONS: Record<string, TopicIcon> = {
  ...Object.fromEntries(TOPIC_CARDS.map(({ slug, icon }) => [slug, icon])),
  "our-impact": "trophy",
  "general-enquiries": "contact",
};

/** "Or try asking": as they are worded in the database. One that isn't published is left out. */
export const SUGGESTED_QUESTIONS: { question: string; icon: "chat" | "calendar" | "education" }[] = [
  { question: "What does DMT do?", icon: "chat" },
  { question: "Can I join classes at AIU now?", icon: "calendar" },
  { question: "Who does DMT support?", icon: "education" },
];
