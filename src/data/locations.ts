/**
 * "Where We Work" (the section after the partners), from the client's mockup.
 * Positions are mockup px on the hero's grid (1672×941).
 * TODO(content): the four locations, the gym's address and the figures are the
 * mockup's; confirm them with DMT. The photos are the mockup's (stock-style
 * landmarks, AI-enlarged); swap in DMT's own where it has them.
 * TODO(links): placeholder anchors until the location pages exist.
 */
export type LocationIcon = "pin" | "gym";

export interface MapTag {
  name: string;
  icon: LocationIcon;
  /** The pill's top-left corner and width on the map (mockup px). */
  x: number;
  y: number;
  width: number;
  /** Where it sits on phones, in % of the map's box. */
  phone: { left: number; top: number };
}

export interface Location {
  name: string;
  icon: LocationIcon;
  /** "\n" = where the line breaks on desktop. */
  description: string;
  href: string;
  photo: { src: string; alt: string };
  /** The glow along the card's foot: light to dark. */
  accent: [string, string];
}

export interface Stat {
  icon: "pin" | "people" | "dumbbell";
  /** The lines beside it; `strong` ones are bold, `figure` is the big italic number. */
  lines: { text: string; strong?: boolean; figure?: boolean }[];
}

export const locations = {
  id: "where-we-work",
  eyebrow: "Where We Work",
  headline: { lead: ["Across", "Malaysia."], accent: ["In Local", "Communities."] },
  intro:
    "DMT delivers Muay Thai, youth\ndevelopment and community\nprogrammes in multiple states,\nbringing opportunity, discipline\nand positive change to young\npeople across Malaysia.",
  stats: [
    { icon: "pin", lines: [{ text: "4", figure: true }, { text: "Locations" }] },
    { icon: "people", lines: [{ text: "Schools &", strong: true }, { text: "Communities" }] },
    { icon: "dumbbell", lines: [{ text: "On-ground", strong: true }, { text: "Programmes", strong: true }] },
  ] satisfies Stat[],
  map: {
    alt: "Map of Malaysia marking where DMT works: Kedah and Kuala Lumpur on the peninsula, Sarawak and Sabah on Borneo.",
    /** The two landmasses with their glow (mockup px: x, y, width, height). */
    peninsula: { src: "/images/locations/map-peninsula.webp", box: [722, 39, 390, 366] },
    borneo: { src: "/images/locations/map-borneo.webp", box: [1054, 66, 544, 398] },
    /** The dashed rings behind it: their centre and radii (mockup px). */
    rings: { cx: 1154, cy: 302, r: [138, 199, 266] },
    tags: [
      { name: "Kedah", icon: "pin", x: 843, y: 57, width: 137, phone: { left: 9, top: 2 } },
      { name: "Kuala Lumpur", icon: "gym", x: 903, y: 229, width: 249, phone: { left: 15, top: 43 } },
      { name: "Sarawak", icon: "pin", x: 1193, y: 282, width: 163, phone: { left: 58, top: 62 } },
      { name: "Sabah", icon: "pin", x: 1418, y: 147, width: 148, phone: { left: 66, top: 17 } },
    ] satisfies MapTag[],
  },
  places: [
    {
      name: "Kuala Lumpur",
      icon: "gym",
      description: "Dragon Muay Thai Gym\nand training centre in\nJalan Alor, Kuala Lumpur.",
      href: "#location-kuala-lumpur",
      photo: { src: "/images/locations/card-1.webp", alt: "The Kuala Lumpur skyline with the Petronas Twin Towers at sunset." },
      accent: ["#ff2a35", "#d8001a"],
    },
    {
      name: "Kedah",
      icon: "pin",
      description: "Youth and community\nprogrammes, including\nMobile Muay Thai.",
      href: "#location-kedah",
      photo: { src: "/images/locations/card-2.webp", alt: "Green paddy fields below forested mountains in Kedah." },
      accent: ["#ffbe12", "#e09400"],
    },
    {
      name: "Sabah",
      icon: "pin",
      description: "Training, school engagement\nand youth development\nactivities.",
      href: "#location-sabah",
      photo: { src: "/images/locations/card-3.webp", alt: "Mount Kinabalu above the clouds and rainforest in Sabah." },
      accent: ["#2aa8f8", "#0039a3"],
    },
    {
      name: "Sarawak",
      icon: "pin",
      description: "Community programmes\nand Muay Thai training\nengagements.",
      href: "#location-sarawak",
      photo: { src: "/images/locations/card-4.webp", alt: "The golden-roofed Sarawak State Legislative Assembly building by the river in Kuching at dusk." },
      accent: ["#c07af8", "#5f26a3"],
    },
  ] satisfies Location[],
  cta: {
    title: "Bring DMT to Your Community",
    text: "Partner with us to deliver programmes in your area.",
    button: { label: "Get in Touch", href: "#contact" },
  },
  art: {
    backdrop: "/images/locations/backdrop.webp",
    panel: "/images/locations/panel.webp",
    panelPhone: "/images/locations/panel-m.webp",
    brushTr: "/images/locations/brush-tr.webp",
    brushBl: "/images/locations/brush-bl.webp",
    band: "/images/locations/band.webp",
    /** How far the backdrop and the panel run on past the stage (mockup px; see the script). */
    pad: 360,
    padY: 200,
  },
};
