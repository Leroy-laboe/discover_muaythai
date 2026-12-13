import type { LineIconName } from "@/components/ui/LineIcon";
import { news, type NewsStory } from "@/data/news";

/**
 * "Our Reach & Current Engagements" (the section after the programmes), from
 * the client's mockup. Positions are mockup px on the hero's grid (1672×941).
 * TODO(content): the figures and regions are the mockup's; confirm them with
 * DMT. The engagements are DMT's news stories (src/data/news.ts).
 * TODO(links): placeholder anchors until the pages exist.
 */
export interface Region {
  name: string;
  /** "\n" = the mockup's line break. */
  summary: string;
  href: string;
  photo: { src: string; alt: string };
  /** The card: x, y, width, height; and how deep its photo is. */
  card: [number, number, number, number];
  photoDepth: number;
  /** Where the pin is, and where its pointer meets the card (two points). */
  pin: [number, number];
  pointer: [[number, number], [number, number]];
}

export interface Engagement {
  tag: string;
  /** "\n" = the mockup's line break. */
  title: string;
  /** ISO date, and as shown. */
  date: string;
  dateLabel: string;
  href: string;
  photo: { src: string; alt: string; focus: string };
}

/** A title over two lines of about the same length (the desktop cards' break). */
function twoLines(title: string) {
  const words = title.split(" ");
  let best = title;
  let longest = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lead = words.slice(0, i).join(" ");
    const rest = words.slice(i).join(" ");
    const length = Math.max(lead.length, rest.length);
    if (length < longest) [best, longest] = [`${lead}\n${rest}`, length];
  }
  return best;
}

/** A news story as an engagement card: the same tag, title, date and photo. */
function engagementFrom(story: NewsStory): Engagement {
  return {
    tag: story.tag.label,
    title: twoLines(story.title),
    date: story.date,
    dateLabel: story.dateLabel,
    href: story.href,
    photo: { src: story.photo.src, alt: story.photo.alt, focus: story.photo.focus.wide },
  };
}

export const reach = {
  eyebrow: "Where we are active",
  headline: { lead: "Our Reach &", accent: "Current Engagements." },
  intro:
    "Delivering Muay Thai, education and youth development\nprogrammes across Malaysia, with continued growth\nin schools, communities and workplaces.",
  stats: [
    { value: 3, suffix: "", label: "Key Regions", icon: "pin" },
    { value: 15, suffix: "+", label: "Active Programmes", icon: "people" },
    { value: 20, suffix: "+", label: "Partner Organisations", icon: "buildings" },
  ] satisfies { value: number; suffix: string; label: string; icon: LineIconName }[],
  cta: { label: "View All Engagements", href: "#engagements" },
  watch: { label: "Watch in Action", href: "#watch" },
  backdrop: {
    src: "/images/reach/backdrop.webp",
    peninsula: "/images/reach/map-peninsula.webp",
    borneo: "/images/reach/map-borneo.webp",
    /** The map's two layers: x, y, width, height. */
    peninsulaBox: [760, 200, 315, 335],
    borneoBox: [1075, 200, 495, 335],
    mapAlt: "A map of Malaysia: the peninsula, with Kedah lit, and Sabah and Sarawak on Borneo glowing red.",
  },
  regions: [
    {
      name: "Kedah",
      summary: "Academy, school\n& community programmes",
      href: "#region-kedah",
      photo: { src: "/images/reach/region-kedah.webp", alt: "Alor Setar's tower and a palace at dusk." },
      card: [806, 52, 251, 163],
      photoDepth: 84,
      pin: [835.5, 279.5],
      pointer: [
        [867, 215],
        [882, 215],
      ],
    },
    {
      name: "Sabah",
      summary: "Youth training,\nworkshops & CSR",
      href: "#region-sabah",
      photo: { src: "/images/reach/region-sabah.webp", alt: "Mount Kinabalu above the clouds." },
      card: [1168, 108, 256, 158],
      photoDepth: 78,
      pin: [1422.5, 300.5],
      pointer: [
        [1345, 266],
        [1419, 266],
      ],
    },
    {
      name: "Sarawak",
      summary: "School, community\n& partner engagements",
      href: "#region-sarawak",
      photo: { src: "/images/reach/region-sarawak.webp", alt: "The Sarawak State Assembly building lit up at sunset." },
      card: [1332, 385, 265, 160],
      photoDepth: 79,
      pin: [1254, 440],
      pointer: [
        [1332, 462],
        [1332, 477],
      ],
    },
  ] satisfies Region[],
  recent: {
    heading: "Recent Engagements",
    viewAll: { label: "View All Updates", href: "#updates" },
    cards: news.stories.map(engagementFrom),
  },
};
