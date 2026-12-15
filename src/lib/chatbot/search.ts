import type { ChatGuide, ChatNode } from "./types";

/**
 * Finds the published answers that fit what a visitor typed. No AI, and nothing
 * leaves the browser: it compares words with the questions, their keywords and
 * their answers, and never writes an answer of its own.
 */
export interface Found {
  /** Set when one answer clearly fits: it is shown at once. */
  answer?: ChatNode;
  /** Otherwise the ones that may help, best first. Empty when nothing fits. */
  others: string[];
}

const MOST = 5;

/** Words that say nothing about the subject here, in English and Malay. */
const FILLER = new Set(
  ("a an the is are was be am do does did can could will would should may have has i im me my you your we us our it its they there this that "
    + "of in on at for to from by with about and or if so as not any some get give tell show know want need like please hi hello hey thanks "
    + "what whats who how when where which why dmt discover muaythai muay thai "
    + "apa siapa bagaimana macam mana bila kenapa adakah ada boleh saya kami anda awak nak mahu di ke dari yang dan atau untuk ini itu tentang").split(" "),
);

/** Different words for one thing: typing any of them looks for all. */
const SAME = [
  "price prices cost costs fee fees charge rate much expensive harga yuran kos bayaran",
  "schedule timetable time times hours jadual masa waktu",
  "contact phone call email whatsapp number reach hubungi telefon nombor",
  "apply application applications join register registration enrol enrolment signup mohon daftar sertai",
  "location locations address place branch lokasi alamat tempat",
  "book booking reserve tempah tempahan",
  "school schools university student students sekolah universiti pelajar",
  "company companies corporate staff employees team syarikat korporat pekerja",
  "story stories testimonial testimonials kisah",
  "class classes lesson lessons kelas",
  "partner partners partnership partnerships collaborate sponsor kerjasama rakan",
  "youth kids children teenagers belia remaja",
].map((group) => group.split(" "));

/** Topics have no keywords in the database. */
const TOPIC_WORDS: Record<string, string> = { "general-enquiries": "contact phone email whatsapp enquiry" };

const wordsOf = (text: string) =>
  text.normalize("NFKD").replace(/[̀-ͯ’']/g, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Without the filler, so that "what" isn't taken for the start of "WhatsApp". */
const subjects = (text: string) => wordsOf(text).filter((word) => !FILLER.has(word));
const sameText = (a: string, b: string) => wordsOf(a).join(" ") === wordsOf(b).join(" ");
/** "school" and "schools", "partner" and "partnership"; but short words only when equal. */
const alike = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

const GREETINGS = { en: "hi hello hey hiya good morning afternoon evening thanks thank you ok okay bye goodbye there", ms: "helo hai selamat pagi petang malam terima kasih assalamualaikum salam" };
const [ENGLISH, MALAY] = [GREETINGS.en, GREETINGS.ms].map((words) => new Set(words.split(" ")));

/** Only a greeting, thanks or goodbye, and in which language. Null for anything that may be a question. */
export function greeting(typed: string): "en" | "ms" | null {
  const words = wordsOf(typed);
  if (!words.length || !words.every((word) => ENGLISH.has(word) || MALAY.has(word))) return null;
  return words.some((word) => MALAY.has(word)) ? "ms" : "en";
}

/** The button whose words were typed, if any. */
export const exactAnswer = (guide: ChatGuide, typed: string) => Object.values(guide.nodes).find((node) => sameText(node.label, typed));

export function findAnswers(guide: ChatGuide, typed: string): Found {
  const nodes = Object.values(guide.nodes);
  const exact = exactAnswer(guide, typed);
  if (exact) return { answer: exact, others: [] };

  const asked = [...new Set(subjects(typed))];
  if (!asked.length) return { others: [] };

  const places = nodes.map((node) => ({
    node,
    // What it is about, what it warns isn't confirmed, what it says.
    about: subjects([node.label, ...(node.keywords ?? []), TOPIC_WORDS[node.slug ?? ""] ?? ""].join(" ")),
    open: subjects(node.unconfirmed.join(" ")),
    says: subjects([...node.text, ...node.figures.map((figure) => figure.label)].join(" ")),
  }));
  const scores = new Map(places.map(({ node }) => [node, { score: 0, about: 0 }]));
  for (const word of asked) {
    const meant = SAME.find((group) => group.includes(word)) ?? [word];
    const within = (list: string[], wanted: string[]) => list.some((other) => wanted.some((one) => alike(one, other)));
    const hits = places.flatMap(({ node, about, open, says }) => {
      const worth = within(about, [word]) ? 4 : within(about, meant) ? 3 : within(open, meant) ? 2 : within(says, meant) ? 1 : 0;
      return worth ? [{ node, worth }] : [];
    });
    // A word found everywhere says little about which answer is meant.
    const rare = Math.log(1 + nodes.length / (hits.length || 1));
    for (const { node, worth } of hits) {
      const tally = scores.get(node)!;
      tally.score += worth * rare;
      if (worth >= 3) tally.about += 1;
    }
  }
  const ranked = [...scores].filter(([, tally]) => tally.score > 0).sort(([, a], [, b]) => b.score - a.score);
  if (!ranked.length) return { others: [] };
  // Every word of it names this one answer, and no other.
  const complete = ranked.filter(([, tally]) => tally.about === asked.length);
  if (complete.length === 1 && complete[0][0] === ranked[0][0]) return { answer: complete[0][0], others: [] };
  const enough = ranked[0][1].score * 0.4;
  return { others: ranked.filter(([, tally]) => tally.score >= enough).slice(0, MOST).map(([node]) => node.id) };
}
