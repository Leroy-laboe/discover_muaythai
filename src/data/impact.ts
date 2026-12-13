/**
 * "Impact at a Glance" (the section below the hero), from the client's mockup.
 * TODO(content): the figures are the mockup's; confirm them with DMT, then remove `note`.
 */
import type { LineIconName } from "@/components/ui/LineIcon";

export interface ImpactFigure {
  value: number;
  /** After the number: "%", "+". */
  suffix?: string;
  /** "\n" = the mockup's line break. */
  label: string;
}

export const impact = {
  eyebrow: "The difference we make",
  headline: { lead: "Impact at a", accent: "Glance." },
  body: "Every session is a step towards\nconfidence, opportunity and\na stronger future.",
  cta: { label: "Explore Our Impact", href: "#impact" }, // TODO(links): /impact
  photo: {
    src: "/images/impact/photo.webp",
    /** The frame's red silhouette, which the photo opens out of. */
    red: "/images/impact/red.webp",
    alt: "A young Muay Thai fighter with a medal round his neck points a gloved fist at the camera while a presenter in a grey suit interviews him in the ring, a referee behind them.",
  },
  lead: { value: 140, suffix: "+", label: "Youth Reached" } as ImpactFigure,
  figures: [
    { value: 80, suffix: "%", label: "Employed", icon: "work" },
    { value: 10, suffix: "%", label: "Progressed to\nFurther Study", icon: "education" },
    { value: 14, label: "Lectures Delivered", icon: "people" },
  ] as (ImpactFigure & { icon: LineIconName })[],
  note: "Figures to be confirmed with DMT.",
};
