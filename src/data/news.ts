/**
 * "News & Updates" (the section after the reach): a carousel of DMT's news,
 * from the client's carousel mockup (assets/news/news-carousel-mockup.png).
 * The stories are DMT's own events, from DMT's Instagram posts.
 * TODO(links): placeholder anchors until the news pages exist.
 */
export type NewsTagIcon = "community" | "programme" | "partnership" | "athlete";

export interface NewsStory {
  tag: { label: string; icon: NewsTagIcon };
  title: string;
  /** Shown when the story is in the centre (or on phones). A "\n" is read as a space. */
  summary: string;
  /** ISO date, and as shown. */
  date: string;
  dateLabel: string;
  href: string;
  photo: {
    src: string;
    alt: string;
    /** What to keep in frame when it is cropped (CSS object-position): in the
        centre card (landscape), in a side card or on phones (upright), and in
        the reach section's wide "Recent Engagements" cards. */
    focus: { featured: string; small: string; wide: string };
  };
}

export const news = {
  eyebrow: "News & Updates",
  headline: { lead: "The Latest from", accent: "DMT." },
  intro: "Programme highlights, community stories,\npartnerships and upcoming events from our network.",
  featuredLabel: "Featured",
  // The same destination as the reach section's "View All Updates": the news page, once there is one.
  viewAll: { label: "View All Updates", href: "#updates" },
  backdrop: {
    /** The red strokes in the section's top-right and bottom-left corners (scripts/extract-news-carousel-art.py). */
    brushTopRight: "/images/news/carousel-brush-tr.webp",
    brushBottomLeft: "/images/news/carousel-brush-bl.webp",
    /** Over the centre card's bottom-right corner, whichever story it shows. */
    cardBrush: "/images/news/card-brush.webp",
  },
  /** Newest first. The first starts in the centre; the rest follow round the carousel. */
  stories: [
    {
      tag: { label: "Partnership", icon: "partnership" },
      title: "DMT Joins ISBCE 2026 in Alor Setar",
      summary:
        "We joined Albukhary International University's International Social\nBusiness Conference & Exhibition, meeting its students and community.",
      date: "2026-10-13",
      dateLabel: "13–15 Oct 2026",
      href: "#news-isbce-2026",
      photo: {
        src: "/images/news/isbce-2026.webp",
        alt: "A Discover Muaythai representative receiving a gift from two university hosts on stage at ISBCE 2026, the International Social Business Conference & Exhibition.",
        focus: { featured: "50% 80%", small: "50% 75%", wide: "50% 60%" },
      },
    },
    {
      tag: { label: "Programme", icon: "programme" },
      title: "16 Sabah Youths Graduate from DMT x BTMMA Academy",
      summary:
        "Batch 14/26 completed four months of training with determination and\nunity, and celebrated a proud night with their families in Kota Kinabalu.",
      // TODO(content): the graduation night's date (not in the post); shown as the batch until then.
      date: "2026",
      dateLabel: "Batch 14/26",
      href: "#news-btmma-batch-14-26",
      photo: {
        src: "/images/news/btmma-batch-14-26.webp",
        alt: "The graduating batch in Discover Muaythai shirts and medals, one raising a trophy, behind a seated row of guests at the graduation night.",
        focus: { featured: "50% 50%", small: "50% 45%", wide: "50% 60%" },
      },
    },
    {
      tag: { label: "Community", icon: "community" },
      title: "Maybank Self-Defence Workshop with Amisha Azril",
      summary:
        "Maybank staff learned self-defence with Malaysia's top female fighter\nAmisha Azril for mental health week, gaining confidence and awareness.",
      // TODO(content): the workshop's date (not in the post); shown as the occasion until then.
      date: "2026",
      dateLabel: "Mental Health Week",
      href: "#news-maybank-self-defence",
      photo: {
        src: "/images/news/maybank-self-defence.webp",
        alt: "Maybank staff in a guard stance, fists up, during a self-defence workshop at Menara Merdeka 118, a Discover Muaythai banner behind them.",
        focus: { featured: "50% 70%", small: "50% 55%", wide: "50% 40%" },
      },
    },
    {
      tag: { label: "Programme", icon: "programme" },
      title: "DMT Academy Batch 13 Trains at Superbon, Bangkok",
      summary:
        "A training camp at Superbon Muaythai Academy, for many their first trip\nabroad, and a night at Lumpinee Stadium cheering on Johan Ghazali.",
      // TODO(content): the camp's dates (not in the post); shown as the batch until then.
      date: "2026",
      dateLabel: "Batch 13",
      href: "#news-dmt-academy-batch-13",
      photo: {
        src: "/images/news/dmt-academy-batch-13.webp",
        alt: "DMT Academy Batch 13 trainees kneeling in front of their coaches and fighters at Superbon Muaythai Academy in Bangkok.",
        focus: { featured: "50% 50%", small: "50% 50%", wide: "50% 45%" },
      },
    },
    {
      tag: { label: "Athlete", icon: "athlete" },
      title: "Haikal Extends His Winning Streak to Four in Thailand",
      summary:
        "Four straight wins for Mohd Haikal Raffi in Bangkok, Roi Et, Surin and\nKhon Kaen, made possible with the support of Watthanaya.",
      // TODO(content): the date of the Khon Kaen win (not in the post); shown as the streak until then.
      date: "2026",
      dateLabel: "4 Straight Wins",
      href: "#news-haikal-winning-streak",
      photo: {
        src: "/images/news/haikal-winning-streak.webp",
        alt: "Mohd Haikal Raffi in blue gloves, his arm raised by the referee after a win in a Muay Thai ring in Thailand.",
        focus: { featured: "50% 30%", small: "50% 20%", wide: "50% 37%" },
      },
    },
    {
      tag: { label: "Athlete", icon: "athlete" },
      title: "DMT Fighters Step Up at Rentap FC",
      summary:
        "A full house for Rentap FC's first show on the peninsula: a stylish\nwin for one of our fighters, and all three gave their best in the ring.",
      // TODO(content): the fight night's date (not in the post); shown as the occasion until then.
      date: "2026",
      dateLabel: "Fight Night, Karisma Arena",
      href: "#news-rentap-fc-karisma-arena",
      photo: {
        // Enlarged 3x by scripts/upscale-photo.py (the original is 607px wide), the whole
        // photo kept: the space above and below it is the same photo, blurred and darkened.
        src: "/images/news/rentap-fc-karisma-arena.webp",
        alt: "The DMT team and guests ringside at Karisma Arena on Rentap FC fight night, the ring and a full crowd behind them.",
        focus: { featured: "50% 50%", small: "50% 40%", wide: "50% 28%" },
      },
    },
    {
      tag: { label: "Partnership", icon: "partnership" },
      title: "DMT and INSKEN Wrap Up Sports Business Training",
      summary:
        "Two batches of training with INSKEN to upskill sports businesses, run\nalongside DMT Batches 11 & 12, reaching over 50 people in the industry.",
      // When the post went up (read from its link); the training had just ended.
      date: "2025-10",
      dateLabel: "Oct 2025",
      href: "#news-insken-sports-business",
      photo: {
        src: "/images/news/insken-sports-business.webp",
        alt: "Four men in INSKEN T-shirts outside the INSKEN building, under its Institut Keusahawanan Negara sign.",
        focus: { featured: "50% 90%", small: "50% 70%", wide: "50% 42%" },
      },
    },
  ] satisfies NewsStory[],
};
