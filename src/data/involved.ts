/**
 * "Get Involved" (the section after where we work), from the client's mockup.
 * Positions are mockup px on the hero's grid (1671×941).
 * TODO(content): the three ways in, their features and the copy are the
 * mockup's; confirm them with DMT.
 * TODO(links): the buttons go to placeholder anchors until the enquiry forms
 * or pages exist.
 * The photos (top right, and the cards') are the client's own, set into the
 * mockup's shapes by scripts/compose-involved-photos.py.
 */
export type InvolvedIcon =
  | "check"
  | "people"
  | "handshake"
  | "heart"
  | "landmark"
  | "megaphone"
  | "layers"
  | "box"
  | "calendar"
  | "person"
  | "building"
  | "briefcase";

export interface Way {
  /** The red card stands out: red, white type, a little taller. */
  featured?: boolean;
  icon: InvolvedIcon;
  title: string;
  /** "\n" = where the line breaks on desktop. */
  text: string;
  features: { icon: InvolvedIcon; label: string }[];
  /** Space either side of the rules between the features (mockup px). */
  featureGap: number;
  button: { label: string; href: string };
  photo: { src: string; alt: string };
}

export const involved = {
  id: "get-involved", // the nav's "Get Involved" button
  eyebrow: "Get Involved",
  headline: { lead: "Be Part of", accent: "DMT’s Impact." },
  intro:
    "There are many ways to support our mission of empowering\nyoung people through Muay Thai, education and personal\ndevelopment.",
  photo: {
    src: "/images/involved/top.webp",
    mobile: "/images/involved/top-m.webp",
    alt: "A coach in a Superbon Muaythai Academy shirt holding pads as a young trainee in red gloves strikes them, with others training on the bags around them.",
  },
  ways: [
    {
      icon: "people",
      title: "Join a Programme",
      text: "Access Muay Thai training, life skills\nand youth development activities.",
      features: [
        { icon: "check", label: "Training" },
        { icon: "check", label: "Character Building" },
        { icon: "check", label: "Life Skills" },
      ],
      featureGap: 19.5,
      button: { label: "Enquire About Training", href: "#enquire-training" },
      photo: { src: "/images/involved/join.webp", alt: "People training on a row of punch bags along a Muay Thai gym, city towers through the windows behind them." },
    },
    {
      featured: true,
      icon: "handshake",
      title: "Partner with DMT",
      text: "Create impact with us through\nCSR, youth programmes and\ncommunity initiatives.",
      features: [
        { icon: "landmark", label: "CSR Programmes" },
        { icon: "people", label: "Youth Engagement" },
        { icon: "megaphone", label: "Brand Visibility" },
      ],
      featureGap: 16.5,
      button: { label: "Discuss a Partnership", href: "#contact" },
      photo: { src: "/images/involved/partner.webp", alt: "A DMT facilitator talking with young people round a table at a youth social entrepreneurship workshop." },
    },
    {
      icon: "heart",
      title: "Support Our Mission",
      text: "Help us deliver more opportunities\nfor young people through funding,\nequipment or in-kind support.",
      features: [
        { icon: "layers", label: "Resources" },
        { icon: "box", label: "Equipment" },
        { icon: "calendar", label: "Events" },
      ],
      featureGap: 29.5,
      button: { label: "Contribute or Support", href: "#support" },
      photo: { src: "/images/involved/support.webp", alt: "A pair of red boxing gloves and rolled red hand wraps on a dark floor." },
    },
  ] satisfies Way[],
  who: {
    heading: "Who Can Get Involved?",
    groups: [
      { icon: "person", label: "Individuals" },
      { icon: "landmark", label: "Schools" },
      { icon: "building", label: "Organisations" },
      { icon: "briefcase", label: "Companies" },
      { icon: "people", label: "Communities" },
    ] satisfies { icon: InvolvedIcon; label: string }[],
  },
  art: {
    brushBl: "/images/involved/brush-bl.webp",
    brushBr: "/images/involved/brush-br.webp",
  },
};
