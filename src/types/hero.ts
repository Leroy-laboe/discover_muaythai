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
  /** arrow: after the label · play: a play ring before it · calendar: a calendar before it (arrow after). */
  icon?: "arrow" | "play" | "calendar";
  /** watch: plays the slide's own video (HeroImage.video) full-screen instead of following href. */
  action?: "watch";
}

/**
 * - final:   approved client photograph at production resolution
 * - interim: authentic client photograph, but a temporary/low-res extraction
 * - pending: no photograph supplied yet — a labelled placeholder is rendered
 */
export type HeroImageStatus = "final" | "interim" | "pending";

/**
 * A video that plays, silent and looping, in place of a slide's photo (neon
 * design, chapter 04). The photo is its first frame (shown until it plays).
 * Files are made by scripts/prepare-video.py.
 */
export interface HeroVideo {
  src: string;
  /** Smaller file for phones and tablets; each device downloads only its own. */
  mobileSrc: string;
  /** Desktop: enlarged by `zoom` from `origin` (CSS transform-origin), to place the people beside the copy. */
  zoom: number;
  origin: string;
}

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
   * its own aspect, anchored bottom on the side opposite the copy · beside:
   * the photo fills the screen right of the copy's paper (paper design).
   * Phones/tablets always show the photo as a band above the copy.
   */
  frame?: "natural" | "full" | "beside";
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
  /**
   * Desktop: a larger version of the photo whose extra room (left and top)
   * fills the screen behind the copy, made by scripts/extend-photo.py (natural
   * frame: the people stay where `src` would put them) or
   * extend-learning-photo.py (full frame: pair it with a right-hand `focal`).
   * The photo sits at [left, top] in it. Phones keep `src`; each device
   * downloads only its own file.
   */
  desktop?: { src: string; width: number; height: number; left: number; top: number };
  /** CSS filter used for the cinematic grade. Keep subtle: the photo must stay authentic. */
  grade?: string;
  /** Plays in place of the photo. */
  video?: HeroVideo;
  /** What the photograph should show (displayed on the placeholder). */
  brief?: string;
}

export interface HeroOverlay {
  /** 0–1. Strength of the shadow on the copy side for readability. */
  copyShade: number;
  /**
   * Custom copy-side shade on desktop as [% across the photo frame from the copy
   * side, opacity 0–1] stops, replacing the default gradient. Lets a slide keep
   * its copy side near-black while the people stay fully lit.
   */
  copyShadeStops?: [number, number][];
  /**
   * Desktop: shade across the whole screen from the copy side as [% of the
   * screen width, opacity 0–1] stops, with a fade behind the navigation; the
   * rest of the photo stays fully lit. For photos that fill the screen: a
   * natural frame with a desktop version (HeroImage.desktop, chapter 01) or a
   * full frame (chapter 03).
   */
  screenShade?: [number, number][];
  /**
   * What screenShade's positions are measured in. screen (default): % of the
   * screen width · copy: mockup px (1672 wide), so the shade ends where the copy
   * does on any screen and the people beside it stay lit.
   */
  screenShadeBy?: "screen" | "copy";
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
  /** Glowing neon arcs around the people (neon design, desktop only). */
  arcs?: HeroArc[];
}

type Point = [number, number];

/**
 * One neon arc: a cubic Bézier in the photo's own pixel space (HeroImage
 * width × height, including any extendedLeft), so it follows the photo at every
 * screen size (also when a full-bleed photo is cropped to fit the screen).
 * Points may lie outside the photo. Re-trace if the photo changes.
 */
export interface HeroArc {
  from: Point;
  c1: Point;
  c2: Point;
  to: Point;
  /** Where along the arc (0–1, left → right) the white-hot highlight sits. */
  hot: number;
  /** Which ends fade out: both, or only the left one (the arc runs off-screen on the right). */
  fade: "both" | "start";
}

/**
 * A key fact shown under the CTAs (neon design), or a card above them (paper
 * design: who the programme is for). Figures must be verified.
 */
export interface HeroStat {
  icon: "people" | "education" | "work" | "school" | "partnership" | "community";
  /** Bold figure, e.g. "140+". Omit for a text-only item. */
  value?: string;
  label: string;
}

/** A programme dimension: an icon over a short label (neon design, chapter 03). */
export interface HeroPillar {
  icon: "leadership" | "teamwork" | "idea" | "growth";
  label: string;
}

/**
 * A photo in a chapter's gallery panel (neon design, chapter 03): a thumbnail
 * the visitor can choose to show it large.
 */
export interface HeroGalleryItem {
  /** Under the thumbnail, numbered in order: "01 - Learning". */
  label: string;
  image: HeroImage;
}

/**
 * Visual treatment of a chapter.
 * - brush (default): dry-brush lettering artwork, skewed "strike" buttons.
 * - neon: chapter 01's newer design: eyebrow + rule, heavy italic live-type
 *   headline, neon pill buttons, key-fact row and glowing arcs around the photo.
 *   Chapter 03 uses it too, with a three-line headline (set smaller), a row of
 *   pillars over the buttons and a gallery panel over a full-bleed photo.
 *   Chapter 04 uses it over a video (HeroImage.video).
 * - paper: chapter 02's light design: the copy on white paper torn along a
 *   dry-brush edge, the photo beside it, the accent line on a red brush stroke,
 *   cards, a red sweep in the corner. Navigation and controls turn dark.
 */
export type HeroDesign = "brush" | "neon" | "paper";

/**
 * What the navigation and slide controls sit on: dark (photos, ink) or paper
 * (the paper design's light copy side), where they turn dark.
 */
export type HeroSurface = "dark" | "paper";

export const surfaceOf = (design?: HeroDesign): HeroSurface =>
  design === "paper" ? "paper" : "dark";

export interface HeroSlide {
  id: string;
  /** Short chapter title shown in the progress indicator. */
  chapter: string;
  layout: HeroLayout;
  design?: HeroDesign;
  /** Small spaced-out label above the headline (neon design). */
  eyebrow?: string;
  headline: HeadlineLine[];
  /** Accessible, plain-text version of the headline. */
  headlineLabel: string;
  /** Optional lettering artwork that replaces the live-type headline visually. */
  headlineArt?: HeadlineArtwork;
  subheadline: string;
  body?: string;
  /** Programme dimensions, an icon over each label (neon design: above the buttons). */
  pillars?: HeroPillar[];
  ctas: HeroCta[];
  /** Key facts under the CTAs (neon design; above them over a video), or cards above them (paper design). */
  stats?: HeroStat[];
  image: HeroImage;
  /**
   * Photos shown one after another during the slide (they share its time equally),
   * which the visitor can also switch between with the gallery panel (neon design).
   * The first is shown when the chapter opens: give it the same image as `image`.
   */
  gallery?: HeroGalleryItem[];
  overlay: HeroOverlay;
  /** Per-slide autoplay duration override (ms). */
  durationMs?: number;
}
