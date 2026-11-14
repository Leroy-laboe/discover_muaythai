/**
 * Hero carousel data model.
 *
 * Every slide is a "chapter" of one organisational story. Content, imagery,
 * composition and atmosphere are all described here as data so presentation
 * components stay generic.
 */

/** Where the copy sits on desktop (the photo's framing is set by HeroImage.frame). */
export type HeroLayout =
  /** Copy on the left, vertically centred. */
  | "split-left"
  /** Copy on the right, vertically centred. */
  | "split-right"
  /** Copy in the lower third, on the left. */
  | "lower-third"
  /** Copy centred. */
  | "centered";

export type HeadlineTone = "light" | "accent";
export type HeadlineSize = "lead" | "display";

export interface HeadlineLine {
  text: string;
  /** light = white, accent = brand red */
  tone: HeadlineTone;
  /** lead = supporting line, display = the oversized hero word(s) */
  size: HeadlineSize;
}

/**
 * Headline supplied as lettering artwork (e.g. from the design mockup) instead
 * of live type. Layers are transparent PNGs sharing one canvas, bottom → top.
 * The plain-text headline is still rendered for screen readers and SEO.
 */
export interface HeadlineArtwork {
  layers: { src: string; reveal: "rise" | "paint" }[];
  /** Canvas size in px (drives the aspect ratio). */
  width: number;
  height: number;
  /**
   * final: designer artwork · interim: lifted from the mockup ·
   * generated: rendered by scripts/render-headline-art.py in the chapter-01 style
   */
  status: "final" | "interim" | "generated";
}

export interface HeroCta {
  label: string;
  /** Placeholder anchors until destination pages exist (see TODOs in data). */
  href: string;
  variant: "primary" | "secondary";
  icon?: "arrow" | "play";
}

/**
 * - final:   approved client photograph at production resolution
 * - interim: authentic client photograph, but a temporary/low-res extraction
 * - pending: no photograph supplied yet — a labelled placeholder is rendered
 */
export type HeroImageStatus = "final" | "interim" | "pending";

export interface HeroImage {
  /** Path under /public. `null` renders a clearly labelled placeholder. */
  src: string | null;
  /** Intended filename, shown on the placeholder so the client knows what to supply. */
  expectedFile: string;
  alt: string;
  /** Intrinsic pixel size of the source (drives the photo frame's aspect ratio). */
  width: number;
  height: number;
  status: HeroImageStatus;
  /** CSS object-position per breakpoint — keeps the students in frame. */
  focal: { mobile: string; tablet?: string; desktop: string };
  /**
   * Desktop framing. full (default): full-bleed, the copy is laid over the
   * photo with a translucent shade on the copy side · natural: the photo keeps
   * its own aspect, anchored bottom on the side opposite the copy.
   * Phones/tablets always show the photo as a band above the copy.
   */
  frame?: "natural" | "full";
  /**
   * Slow camera move while the slide is on screen (Ken Burns).
   * zoom: end scale (default 1.1) · pan: drift in % of the frame [x, y] ·
   * origin: CSS transform-origin, i.e. what the camera pushes in towards.
   */
  motion?: { zoom?: number; pan?: [number, number]; origin?: string };
  /**
   * Width (source px) of synthetic dark background added to the LEFT of the
   * photograph so it melts into the copy side on desktop without a seam.
   * The desktop frame widens by this amount; the real photo keeps its position.
   * Set to 0 / omit for a photo that already has enough background.
   */
  extendedLeft?: number;
  /** CSS filter used for the cinematic grade. Keep subtle: the photo must stay authentic. */
  grade?: string;
  /** What the photograph should show (displayed on the placeholder). */
  brief?: string;
}

export interface HeroOverlay {
  /** 0–1. Strength of the shadow on the copy side for readability. */
  copyShade: number;
  /** 0–1. Darkening fade at the top (behind navigation). */
  topShade: number;
  /** 0–1. Darkening fade at the bottom (behind carousel controls). */
  bottomShade: number;
  /** Red dry-brush grunge painted along one edge of the copy side. `null` to disable. */
  texture: { side: "left" | "right"; opacity: number } | null;
  /** Subtle red atmospheric glow. `null` to disable. */
  glow: { x: string; y: string; size: string; opacity: number } | null;
  /** Film grain texture over the photograph. */
  grain: boolean;
}

export interface HeroSlide {
  id: string;
  /** Short chapter title shown in the progress indicator. */
  chapter: string;
  layout: HeroLayout;
  headline: HeadlineLine[];
  /** Accessible, plain-text version of the headline. */
  headlineLabel: string;
  /** Optional lettering artwork that replaces the live-type headline visually. */
  headlineArt?: HeadlineArtwork;
  subheadline: string;
  body?: string;
  /** Optional list (e.g. programme dimensions on Slide 02). */
  pillars?: string[];
  ctas: HeroCta[];
  image: HeroImage;
  overlay: HeroOverlay;
  /** Per-slide autoplay duration override (ms). */
  durationMs?: number;
}
