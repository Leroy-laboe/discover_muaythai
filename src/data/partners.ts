/**
 * "Our Partners & Collaborators" (the section after the news), from the
 * client's mockup. Positions are mockup px on the hero's grid (1672×941).
 * TODO(content): PETRONAS, IQUINAS and YaSan Hatalega, their logos, the
 * IQUINAS card's photo and the PETRONAS card's copy are the mockup's or ours.
 * Confirm with DMT that it has worked with each of them (and what it did for
 * PETRONAS), and get their permission and official logo files before launch:
 * the logos here are cut from the mockup, not the organisations' own artwork,
 * and the photo shows a partner's polo shirt.
 * Maybank, INSKEN and Albukhary International University (AIU) are the
 * client's own: the self-defence workshop for Maybank's staff, the sports
 * business training with INSKEN and ISBCE 2026 at AIU (the news stories of the
 * same names). The client's photos on the Maybank, INSKEN, AIU, PETRONAS and
 * YaSan Hatalega cards are cut to the card's shape by
 * scripts/prepare-partner-photos.py.
 * Their logos are the client's files too (Maybank's and AIU's are emblems only,
 * so the name is set beside them), trimmed by the same script.
 * TODO(content): the client's "team build" photo for the IQUINAS card (not in
 * public/images yet).
 * TODO(links): placeholder anchors until the partner pages exist.
 */
export type PartnerId = "maybank" | "insken" | "aiu" | "petronas" | "iquinas" | "yasan";

export interface Partner {
  id: PartnerId;
  name: string;
  /** The logo, and its size in the logo strip (mockup px; it is drawn smaller on the cards). */
  logo: { src: string; width: number; height: number };
  /** For a logo that is only an emblem: the name set in type beside it ("\n": the rest in a smaller line under it). */
  lockup?: string;
}

export interface Collaboration {
  partner: PartnerId;
  tag: string;
  /** "\n" = where the line breaks on desktop. */
  description: string;
  href: string;
  photo: { src: string; alt: string; focus: string };
}

const partnerList: Partner[] = [
  { id: "maybank", name: "Maybank", logo: { src: "/images/partners/logo-maybank.webp", width: 64, height: 64 }, lockup: "Maybank" },
  { id: "insken", name: "INSKEN", logo: { src: "/images/partners/logo-insken.webp", width: 167, height: 64 } },
  {
    id: "aiu",
    name: "Albukhary International University",
    logo: { src: "/images/partners/logo-aiu.webp", width: 64, height: 64 },
    lockup: "Albukhary\nInternational University",
  },
  { id: "petronas", name: "PETRONAS", logo: { src: "/images/partners/logo-petronas.webp", width: 222, height: 83 } },
  { id: "iquinas", name: "IQUINAS", logo: { src: "/images/partners/logo-iquinas.webp", width: 206, height: 50 } },
  { id: "yasan", name: "YaSan Hatalega", logo: { src: "/images/partners/logo-yasan.webp", width: 231, height: 69 } },
];

export const partnerById = Object.fromEntries(partnerList.map((p) => [p.id, p])) as Record<PartnerId, Partner>;

export const partners = {
  id: "partner", // the nav's "Partners" link
  eyebrow: "Our Partners & Collaborators",
  headline: { lead: "Trusted Partnerships.", accent: "Shared Impact." },
  intro:
    "We work with companies, schools and organisations to\ncreate real opportunities for young people through\nMuay Thai, education and personal development.",
  photo: {
    src: "/images/partners/photo.webp",
    mobile: "/images/partners/photo-m.webp",
    alt: "A Discover Muaythai athlete clasping hands with a smiling man in a partner's polo shirt at an outdoor event.",
  },
  strip: {
    heading: "Organisations\nWe’ve Worked With",
    organisations: partnerList,
  },
  featured: {
    heading: "Featured Collaborations",
    viewAll: { label: "View All Partnerships", href: "#partnerships" },
  },
  collaborations: [
    {
      partner: "maybank",
      tag: "Corporate Workshop",
      description: "Self-defence training\nfor staff during\nMental Health Week.",
      href: "#partner-maybank",
      photo: {
        src: "/images/partners/card-maybank.webp",
        alt: "Maybank staff, barefoot in a meeting hall, holding their fists up in a guard during a Discover Muaythai self-defence workshop.",
        focus: "40% 50%",
      },
    },
    {
      partner: "insken",
      tag: "Entrepreneurship",
      description: "Training that upskilled\nover 50 people in the\nsports industry.",
      href: "#partner-insken",
      photo: {
        src: "/images/partners/card-insken.webp",
        alt: "Four men in INSKEN T-shirts outside the INSKEN building, under its Institut Keusahawanan Negara sign.",
        focus: "50% 50%",
      },
    },
    {
      partner: "aiu",
      tag: "University Event",
      description: "ISBCE 2026: a social\nbusiness conference and\nexhibition in Alor Setar.",
      href: "#partner-aiu",
      photo: {
        src: "/images/partners/card-aiu.webp",
        alt: "A Discover Muaythai representative on stage at ISBCE 2026, holding a gift with two Albukhary International University hosts.",
        focus: "50% 50%",
      },
    },
    {
      partner: "petronas",
      tag: "Corporate Training",
      description: "Talks and workshops on\ndiscipline, resilience\nand teamwork for staff.",
      href: "#partner-petronas",
      photo: {
        src: "/images/partners/card-petronas.webp",
        alt: "A Discover Muaythai speaker in a white shirt holding up a laptop of photos as he talks to a seated audience.",
        focus: "35% 50%",
      },
    },
    {
      partner: "iquinas",
      tag: "Corporate Training",
      description: "Team building, fitness\nand personal development\nfor employees.",
      href: "#partner-iquinas",
      photo: {
        src: "/images/partners/card-2.webp",
        alt: "Smiling young women in Discover Muaythai shirts and boxing gloves training together.",
        focus: "60% 50%",
      },
    },
    {
      partner: "yasan",
      tag: "Mobile Muay Thai",
      description: "Bringing Muay Thai\ntraining to schools\nand youth groups.",
      href: "#partner-yasan-hatalega",
      photo: {
        src: "/images/partners/card-yasan.webp",
        alt: "Young people in running kit jogging along a tree-lined park path, one in a Discover Muaythai vest.",
        focus: "50% 50%",
      },
    },
  ] satisfies Collaboration[],
  cta: {
    title: "Become a Partner.",
    text: "Let’s create more opportunities for young people, together.",
    button: { label: "Start a Conversation", href: "#contact" },
  },
  art: {
    band: "/images/partners/band.webp",
    brushBl: "/images/partners/brush-bl.webp",
    brushBr: "/images/partners/brush-br.webp",
  },
};
