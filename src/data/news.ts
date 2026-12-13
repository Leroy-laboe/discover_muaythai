/**
 * "News & Updates" (the section after the reach), from the client's mockup.
 * Positions are mockup px on the hero's grid (1672×941).
 * TODO(content): the stories are the mockup's examples (the summaries of the
 * two small ones, and the first one's tag, were written for them: the mockup
 * shows neither); replace them with DMT's own news.
 * TODO(links): placeholder anchors until the news pages exist.
 */
export type NewsTagIcon = "community" | "programme" | "partnership";

export interface NewsStory {
  tag: { label: string; icon: NewsTagIcon };
  title: string;
  /** Shown when the story is featured. "\n" = where the line breaks on desktop. */
  summary: string;
  /** ISO date, and as shown. */
  date: string;
  dateLabel: string;
  href: string;
  photo: {
    src: string;
    alt: string;
    /** What to keep in frame when it is cropped (CSS object-position), featured and small. */
    focus: { featured: string; small: string };
    /** Already darkened under the copy (the mockup's featured photo): no shade over it. */
    shaded?: boolean;
  };
}

export const news = {
  eyebrow: "News & Updates",
  headline: { lead: "The Latest from", accent: "DMT." },
  intro: "Programme highlights, community stories,\npartnerships and upcoming events from our network.",
  featuredLabel: "Featured",
  readMore: "Read Full Story",
  // The same destination as the reach section's "View All Updates": the news page, once there is one.
  viewAll: { label: "View All Updates", href: "#updates" },
  backdrop: {
    src: "/images/news/backdrop.webp",
    brushTop: "/images/news/brush-top.webp",
    brushCorner: "/images/news/brush-corner.webp",
    tree: "/images/news/tree.webp",
    /** Over the featured card's bottom-right corner, whichever story it shows. */
    cardBrush: "/images/news/card-brush.webp",
  },
  /** Newest first. The first is featured to begin with; the dashes feature the others. */
  stories: [
    {
      tag: { label: "Community", icon: "community" },
      title: "DMT Youth Programme Builds Confidence and Life Skills in Kedah",
      summary:
        "A week of Muay Thai training, mentorship and personal\ndevelopment for local youth, in partnership with community partners.",
      date: "2026-11-12",
      dateLabel: "12 Nov 2026",
      href: "#news-youth-programme-kedah",
      photo: {
        src: "/images/news/story-1.webp",
        alt: "A young fighter in a Discover Muaythai shirt raising a gloved fist and smiling, in a busy gym.",
        focus: { featured: "50% 50%", small: "70% 30%" },
        shaded: true,
      },
    },
    {
      tag: { label: "Programme", icon: "programme" },
      title: "Mobile Muay Thai Brings Training to Local Schools",
      summary:
        "Our mobile team takes Muay Thai sessions and mentoring\nonto school fields, so more students can take part.",
      date: "2026-10-28",
      dateLabel: "28 Oct 2026",
      href: "#news-mobile-muay-thai-schools",
      photo: {
        src: "/images/news/story-2.webp",
        alt: "A coach in a Discover Muaythai shirt, seen from behind, leading rows of students in blue sports kit on a school field.",
        focus: { featured: "62% 50%", small: "50% 50%" },
      },
    },
    {
      tag: { label: "Partnership", icon: "partnership" },
      title: "Corporate Team Building with DMT",
      summary:
        "Company teams train side by side with DMT coaches,\nbuilding trust and teamwork through Muay Thai.",
      date: "2026-10-10",
      dateLabel: "10 Oct 2026",
      href: "#news-corporate-team-building",
      photo: {
        src: "/images/news/story-3.webp",
        alt: "Smiling team members in Discover Muaythai shirts joining hands in the middle of a circle.",
        focus: { featured: "50% 40%", small: "50% 50%" },
      },
    },
  ] satisfies NewsStory[],
};
