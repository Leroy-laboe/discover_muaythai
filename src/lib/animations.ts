import type { Transition, Variants } from "framer-motion";
import { composited } from "./composited";

/** Signature easing — fast attack, long controlled settle (like a strike recoiling). */
export const easeStrike = [0.16, 1, 0.3, 1] as const;
export const easeSoft = [0.4, 0, 0.2, 1] as const;

/** Slide direction: 1 = forward, -1 = backward. Passed as `custom` to variants. */
export type Direction = 1 | -1;

/* ---------------------------------------------------------------------------
 * Photography
 * ------------------------------------------------------------------------- */

/*
 * Slide change: the next chapter wipes in over the current one along a
 * forward-leaning edge (the brand's italic angle) while a red strike rides the
 * edge. The outgoing chapter stays fully lit underneath — never a dip to black.
 */
export const WIPE_DURATION = 0.75;
/** Quick through the middle, soft landing. */
export const easeWipe = [0.76, 0, 0.16, 1] as const;
/** Half the edge's lean, in % of the width (top is LEAN right of centre, bottom LEAN left). */
export const WIPE_LEAN = 8;

/** Edge position (% of width) before and after the wipe, off-screen with room for the strike. */
export const wipeFrom = (dir: Direction) => (dir > 0 ? 113 : -13);
export const wipeTo = (dir: Direction) => (dir > 0 ? -13 : 113);

/** Revealed area with the leading edge centred at `e` (% of width). */
export function wipeClip(dir: Direction, e: number): string {
  const top = e + WIPE_LEAN;
  const bottom = e - WIPE_LEAN;
  return dir > 0
    ? `polygon(${top}% 0%, 100% 0%, 100% 100%, ${bottom}% 100%)`
    : `polygon(0% 0%, ${top}% 0%, ${bottom}% 100%, 0% 100%)`;
}

/** A band `width`% wide centred on the edge at `e` (used for the red strike). */
export function wipeBand(e: number, width: number): string {
  const h = width / 2;
  return `polygon(${e + WIPE_LEAN - h}% 0%, ${e + WIPE_LEAN + h}% 0%, ${e - WIPE_LEAN + h}% 100%, ${e - WIPE_LEAN - h}% 100%)`;
}

export const slideVariants: Variants = composited({
  enter: (dir: Direction) => ({ clipPath: wipeClip(dir, wipeFrom(dir)) }),
  center: (dir: Direction) => ({
    clipPath: wipeClip(dir, wipeTo(dir)),
    transition: { duration: WIPE_DURATION, ease: easeWipe },
  }),
  // Outgoing: stays fully lit and drifts away under the incoming chapter.
  exit: (dir: Direction) => ({ x: `${-dir * 4}%`, transition: { duration: WIPE_DURATION, ease: easeWipe } }),
});

/** First slide as the page loads: no wipe (the copy still animates in). */
export const slideIntroVariants: Variants = {
  enter: {},
  center: {},
  exit: slideVariants.exit,
};

/** Reduced motion: the next chapter fades in over the current one (no dip to black). */
export const slideVariantsReduced: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.45 } },
  // Hold the outgoing chapter underneath until the incoming one has faded in.
  exit: { opacity: 0.99, transition: { duration: 0.45 } },
};

/* ---------------------------------------------------------------------------
 * Photography
 * ------------------------------------------------------------------------- */

/** Photo settles into place as it is revealed (no fade — it is wiped in at full strength). */
export const mediaVariants: Variants = composited({
  enter: (dir: Direction) => ({ scale: 1.08, x: `${dir * 3}%` }),
  center: { scale: 1, x: "0%", transition: { duration: 1.4, ease: easeStrike } },
  exit: {},
});

export const mediaVariantsReduced: Variants = {
  enter: {},
  center: {},
  exit: {},
};

/* ---------------------------------------------------------------------------
 * Copy — staggered editorial entrance
 * ------------------------------------------------------------------------- */

export const copyContainer: Variants = {
  enter: {},
  // Starts as the wipe crosses the screen.
  center: { transition: { staggerChildren: 0.07, delayChildren: 0.24 } },
  // No fade: the outgoing copy is simply wiped over with its photo.
  exit: {},
};

/** Headline lines rise from behind a mask (parent must be overflow-hidden). */
export const headlineLine: Variants = composited({
  enter: { y: "105%" },
  center: { y: "0%", transition: { duration: 0.8, ease: easeStrike } },
  exit: {},
});

/** Brush lettering is "painted" on left → right, with a slight overshoot in scale. */
export const brushPaint: Variants = composited({
  enter: { clipPath: "inset(-30% 102% -30% -10%)", scale: 1.04 },
  center: {
    clipPath: "inset(-30% -10% -30% -10%)",
    scale: 1,
    transition: {
      clipPath: { duration: 0.6, ease: [0.65, 0, 0.35, 1], delay: 0.1 },
      transform: { duration: 1, ease: easeStrike, delay: 0.1 },
    },
  },
  exit: {},
});

/** Artwork line rises into view from its baseline. */
export const artRise: Variants = composited({
  enter: { clipPath: "inset(100% -10% -10% -10%)", y: "6%" },
  center: {
    clipPath: "inset(-10% -10% -10% -10%)",
    y: "0%",
    transition: { duration: 0.75, ease: easeStrike },
  },
  exit: {},
});

export const copyItem: Variants = composited({
  enter: (dir: Direction) => ({ opacity: 0, y: 18, x: dir * 12 }),
  center: { opacity: 1, y: 0, x: 0, transition: { duration: 0.65, ease: easeStrike } },
  exit: {},
});

/** Red rule draws in from the left. */
export const ruleDraw: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { duration: 0.9, ease: easeStrike, delay: 0.15 } },
  exit: {},
});

/** The eyebrow's chevron underline is uncovered from the left (scaling it would squash the chevrons). */
export const ruleWipe: Variants = {
  enter: { clipPath: "inset(0% 100% 0% 0%)" },
  center: {
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 0.9, ease: easeStrike, delay: 0.15 },
  },
  exit: {},
};

/** Neon arcs (chapter 01) are drawn along their path once the photo has settled. */
export const arcDraw: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { duration: 1.6, ease: easeStrike, delay: 0.5 },
      opacity: { duration: 0.25, delay: 0.5 },
    },
  },
  exit: {},
};

/** The arcs' white-hot highlight lights up once the arc has been drawn. */
export const arcFlare: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.8, ease: easeSoft, delay: 1.3 } },
  exit: {},
};

export const copyContainerReduced: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.4 } },
  exit: { opacity: 0, transition: { duration: 0.3 } },
};

/** Children of a reduced-motion container simply inherit the container fade. */
export const staticItem: Variants = { enter: {}, center: {}, exit: {} };

/* ---------------------------------------------------------------------------
 * Navigation
 * ------------------------------------------------------------------------- */

export const navEntrance: Transition = { duration: 1, ease: easeStrike, delay: 0.1 };

export const mobileMenuPanel: Variants = {
  closed: { opacity: 0, transition: { duration: 0.3, ease: easeSoft, when: "afterChildren" } },
  open: {
    opacity: 1,
    transition: { duration: 0.35, ease: easeSoft, staggerChildren: 0.05, delayChildren: 0.1 },
  },
};

export const mobileMenuItem: Variants = composited({
  closed: { opacity: 0, y: 24 },
  open: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeStrike } },
});
