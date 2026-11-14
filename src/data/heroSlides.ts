import type { HeadlineArtwork, HeroSlide } from "@/types/hero";
import generated from "./headlineArt.generated.json";

/**
 * Lettering artwork for chapters 02–04, rendered in the chapter-01 style by
 * `python scripts/render-headline-art.py` (it reads the headline copy below —
 * re-run it after changing a headline).
 */
function generatedArt(id: keyof typeof generated): HeadlineArtwork {
  const { width, height, layers } = generated[id];
  return {
    width,
    height,
    status: "generated",
    layers: layers.map((layer) => ({ src: layer.src, reveal: layer.reveal === "paint" ? "paint" : "rise" })),
  };
}

/**
 * The four chapters of the homepage hero.
 *
 * Content rules:
 *  - Only authentic Discover Muaythai photography. Never stock or AI-generated people.
 *  - Never invent achievements, statistics or success stories.
 *
 * TODO(links): CTA hrefs are placeholder anchors until the destination pages exist.
 */
export const heroSlides: HeroSlide[] = [
  {
    id: "birth-of-a-hero",
    chapter: "Birth of a Hero",
    layout: "split-left",
    headline: [
      { text: "Birth of a", tone: "light", size: "lead" },
      { text: "Hero", tone: "accent", size: "display" },
    ],
    headlineLabel: "Birth of a Hero",
    // INTERIM: lettering lifted from the client's design mockup
    // (scripts/extract-headline-artwork.py). Swap for the designer's original artwork.
    headlineArt: {
      layers: [
        { src: "/images/headline-birth-of-a.png", reveal: "rise" },
        { src: "/images/headline-hero.png", reveal: "paint" },
      ],
      width: 1084,
      height: 668,
      status: "interim",
    },
    subheadline: "Every champion starts somewhere.",
    body: "Discover Muaythai empowers young people through Muaythai training, education and life skills development, helping them build discipline, confidence and a brighter future.",
    ctas: [
      { label: "Discover our mission", href: "#our-mission", variant: "primary", icon: "arrow" }, // TODO(links): /our-mission
      { label: "Watch our story", href: "#our-story", variant: "secondary", icon: "play" }, // TODO(links): story video
    ],
    image: {
      // INTERIM: extracted from the client's design mockup (see scripts/prepare-interim-hero-photo.py).
      // The left 520px are a synthetic dark continuation of the gym background (no people).
      // Replace with the original full-resolution photograph and update width/height/extendedLeft.
      src: "/images/slide-01-birth-of-a-hero.interim.jpg",
      expectedFile: "slide-01-birth-of-a-hero.jpg",
      alt: "Discover Muaythai students in fighting stance with their coaches at the training gym",
      width: 1592,
      height: 841,
      extendedLeft: 520,
      status: "interim",
      frame: "natural",
      // Phones centre the group; tablets anchor right (the extension stays mostly off-screen).
      focal: { mobile: "88% 30%", tablet: "100% 30%", desktop: "100% 40%" },
      grade: "contrast(1.06) saturate(1.04) brightness(0.97)",
      // Push in towards the group, drifting gently left.
      motion: { zoom: 1.08, pan: [-1, 0], origin: "62% 45%" },
    },
    overlay: {
      copyShade: 1,
      topShade: 1,
      bottomShade: 0.85,
      texture: { side: "left", opacity: 0.9 },
      glow: { x: "0%", y: "100%", size: "36vmax", opacity: 0.7 },
      grain: true,
    },
  },
  {
    id: "beyond-the-ring",
    chapter: "Beyond the Ring",
    layout: "split-left",
    headline: [
      { text: "More than", tone: "light", size: "lead" },
      { text: "a fight.", tone: "accent", size: "display" },
    ],
    headlineLabel: "More than a fight.",
    headlineArt: generatedArt("beyond-the-ring"),
    subheadline: "Building discipline, confidence and character that last a lifetime.",
    pillars: [
      "Muaythai training",
      "Education and English classes",
      "Personal development",
      "Teamwork and leadership",
      "Life skills",
    ],
    ctas: [{ label: "Explore the programme", href: "#programme", variant: "primary", icon: "arrow" }], // TODO(links): /programme
    image: {
      // Client photo (assets/photos/classroom.jfif → scripts/prepare-photos.py).
      src: "/images/slide-02-beyond-the-ring.jpg",
      expectedFile: "slide-02-beyond-the-ring.jpg",
      alt: "A Discover Muaythai session: a mentor talks with students in team shirts around a table",
      width: 1440,
      height: 810,
      status: "final",
      frame: "full",
      focal: { mobile: "50% 40%", desktop: "0% 45%" },
      grade: "contrast(1.08) saturate(0.95) brightness(0.84)",
      // Push in towards the mentor, drifting away from the copy.
      motion: { zoom: 1.12, pan: [1.5, -0.5], origin: "45% 40%" },
    },
    overlay: {
      copyShade: 1,
      topShade: 0.85,
      bottomShade: 0.8,
      texture: null,
      glow: { x: "0%", y: "100%", size: "36vmax", opacity: 0.45 },
      grain: true,
    },
  },
  {
    id: "real-impact",
    chapter: "Real Impact",
    layout: "split-right",
    headline: [
      { text: "Every hero", tone: "light", size: "lead" },
      { text: "has a story.", tone: "accent", size: "display" },
    ],
    headlineLabel: "Every hero has a story.",
    headlineArt: generatedArt("real-impact"),
    subheadline: "Behind every achievement is a journey of courage, growth and determination.",
    ctas: [{ label: "Read their stories", href: "#stories", variant: "primary", icon: "arrow" }], // TODO(links): /stories
    image: {
      // Client photo, branded banner cropped off the bottom (scripts/prepare-photos.py).
      src: "/images/slide-03-real-impact.jpg",
      expectedFile: "slide-03-real-impact.jpg",
      alt: "Discover Muaythai “Birth of a Hero” achievement awards and trophies lined up on a table",
      width: 1080,
      height: 1195,
      status: "final",
      frame: "full",
      focal: { mobile: "50% 38%", desktop: "50% 46%" },
      grade: "contrast(1.05) saturate(1.02) brightness(0.92)",
      // Push in towards the front award.
      motion: { zoom: 1.1, pan: [-1, -1], origin: "35% 55%" },
    },
    overlay: {
      copyShade: 0.95,
      topShade: 0.7,
      bottomShade: 1,
      texture: null,
      glow: { x: "100%", y: "100%", size: "36vmax", opacity: 0.45 },
      grain: true,
    },
  },
  {
    id: "be-part-of-their-story",
    chapter: "Get Involved",
    layout: "split-left",
    headline: [
      { text: "The next hero", tone: "light", size: "lead" },
      { text: "could be you.", tone: "accent", size: "display" },
    ],
    headlineLabel: "The next hero could be you.",
    headlineArt: generatedArt("be-part-of-their-story"),
    subheadline: "Your support can help change a young person's future.",
    body: "Together, we can create opportunities, build confidence and transform lives.",
    ctas: [
      { label: "Support our cause", href: "#support", variant: "primary", icon: "arrow" }, // TODO(links): /support
      { label: "Partner with us", href: "#partner", variant: "secondary" }, // TODO(links): /partner
    ],
    image: {
      // The client's choice for this chapter (assets/photos/beach jogging.jpg →
      // scripts/prepare-photos.py). Only 720px wide: a larger original would look sharper.
      src: "/images/slide-04-be-part-of-the-story.jpg",
      expectedFile: "slide-04-be-part-of-the-story.jpg",
      alt: "Discover Muaythai trainees on a group run along the beach",
      width: 720,
      height: 543,
      status: "interim",
      frame: "full",
      // Runners stay right of the copy; the sky carries the headline.
      focal: { mobile: "72% 50%", desktop: "50% 58%" },
      // Daylight beach: pulled down slightly to sit with the darker chapters.
      grade: "contrast(1.08) saturate(0.92) brightness(0.86)",
      // Drift left with the runners, so the line seems to move forward.
      motion: { zoom: 1.1, pan: [-2.5, 0], origin: "60% 55%" },
    },
    overlay: {
      copyShade: 0.9,
      topShade: 0.8,
      bottomShade: 0.9,
      texture: null,
      glow: { x: "0%", y: "100%", size: "36vmax", opacity: 0.45 },
      grain: true,
    },
  },
];

/** Default time each chapter stays on screen during autoplay. */
export const HERO_AUTOPLAY_MS = 6000;
