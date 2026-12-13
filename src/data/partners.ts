/**
 * "Our Partners & Collaborators" (the section after the news), from the
 * client's mockup. Positions are mockup px on the hero's grid (1672×941).
 * TODO(content): the organisations, their logos and the three collaborations
 * are the mockup's. Confirm with DMT that it has worked with each of them, and
 * get their permission and official logo files before launch: the logos here
 * are cut from the mockup, not the organisations' own artwork, and the photo
 * shows a partner's polo shirt.
 * TODO(links): placeholder anchors until the partner pages exist.
 */
export type PartnerId = "petronas" | "iquinas" | "yasan";

export interface Partner {
  id: PartnerId;
  name: string;
  /** The logo, and its size in the logo strip (mockup px; it is drawn smaller on the cards). */
  logo: { src: string; width: number; height: number };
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
      partner: "petronas",
      tag: "CSR Programme",
      description: "Youth development and\nlife skills programme for\nlocal communities.",
      href: "#partner-petronas",
      photo: {
        src: "/images/partners/card-1.webp",
        alt: "A Discover Muaythai coach, seen from behind, leading rows of students in blue sports kit on a school field.",
        focus: "50% 50%",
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
        src: "/images/partners/card-3.webp",
        alt: "A grinning boy in boxing gloves and a Discover Muaythai shirt, with other boys training behind him.",
        focus: "55% 50%",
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
