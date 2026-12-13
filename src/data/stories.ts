import type { LineIconName } from "@/components/ui/LineIcon";

/**
 * "Every journey starts somewhere" (the section after "Impact at a Glance"),
 * from the client's mockup.
 * TODO(content): the stories are the mockup's; replace them with real ones.
 * TODO(links): placeholder anchors until the story pages exist.
 */
export interface StoryCard {
  category: string;
  icon: LineIconName;
  /** "\n" = the mockup's line break. */
  title: string;
  href: string;
  photo: { src: string; alt: string };
}

export const stories = {
  eyebrow: "Real people. Real progress.",
  headline: { lead: "Every journey", rest: "starts", accent: "somewhere." },
  intro:
    "Meet young people who have built\nconfidence, gained opportunities and\ncreated brighter futures through\nMuay Thai, education and opportunity.",
  backdrop: {
    src: "/images/stories/backdrop.webp",
    /** Phones: the athlete alone. */
    mobileSrc: "/images/stories/athlete.webp",
    alt: "A young Discover Muaythai athlete smiling after training, sitting in the gym.",
  },
  featured: {
    label: "Featured story",
    title: "From the gym\nto a career.",
    summary: "How Muay Thai gave him the\ndiscipline, confidence and\nopportunity to step into\nfull-time employment.",
    link: { label: "Read their story", href: "#story-gym-to-career" },
  },
  cards: [
    {
      category: "Employment",
      icon: "work",
      title: "Gaining skills\nfor the workplace",
      href: "#story-workplace",
      photo: { src: "/images/stories/story-employment.webp", alt: "A young man in a staff polo shirt at work." },
    },
    {
      category: "Further education",
      icon: "education",
      title: "Back to study\nwith a new mindset",
      href: "#story-study",
      photo: { src: "/images/stories/story-education.webp", alt: "A smiling young woman holding her books on campus." },
    },
    {
      category: "Athlete development",
      icon: "trophy",
      title: "From student\nto Muay Thai coach",
      href: "#story-coach",
      photo: { src: "/images/stories/story-athlete.webp", alt: "A young Muay Thai coach in gloves, guard up." },
    },
  ] satisfies StoryCard[],
  explore: { label: "Explore all stories", href: "#all-stories" },
};
