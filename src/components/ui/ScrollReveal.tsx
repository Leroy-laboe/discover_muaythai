"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  animate,
  m,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { copyContainer, easeStrike } from "@/lib/animations";

/**
 * Where the visitor is in a section's entrance, for the <Reveal>s inside it.
 * - `t` (desktop): how far the section has come up into view, from its top
 *   at the foot of the screen (0) to the whole section on screen (1: for a
 *   section one screen tall, its top at the top of the screen).
 * - `wide`: desktop, where `t` cues everything. Elsewhere each group comes in
 *   as it scrolls into view.
 */
export const RevealScroll = createContext<{ t: MotionValue<number>; wide: boolean } | null>(null);

function useRevealScroll() {
  const scroll = useContext(RevealScroll);
  if (!scroll) throw new Error("<Reveal> must be inside a <RevealScroll.Provider>");
  return scroll;
}

/** Whether the surrounding <Reveal> is in. */
const Shown = createContext(false);

/** Scrolled back this far past its cue, a group leaves again (so it can replay). */
const SLACK = 0.14;

interface RevealProps {
  /** The cue on desktop, in `t`. */
  at: number;
  children: ReactNode;
  className?: string;
}

/**
 * A group that plays in once its cue is reached, and resets when scrolled back
 * above it. Its children animate from "enter" to "center", one after another.
 * Played, not scrubbed: wherever the visitor stops, nothing is left half done.
 */
export function Reveal({ at, children, className }: RevealProps) {
  const { t, wide } = useRevealScroll();
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useMotionValueEvent(t, "change", (v) => {
    if (!wide) return;
    if (v >= at) setShown(true);
    else if (v < at - SLACK) setShown(false);
  });

  // Landed here straight away (reload, link): no scroll event to wait for.
  useEffect(() => {
    if (!wide) return;
    const frame = requestAnimationFrame(() => {
      if (t.get() >= at) setShown(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [wide, t, at]);

  useEffect(() => {
    const el = ref.current;
    if (!el || wide) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true);
        // Back below the fold (leaving at the top, it stays in). Not when its whole
        // section is being skipped (RestOffScreen): it has no place then.
        else if (el.checkVisibility?.({ contentVisibilityAuto: true }) !== false) setShown(entry.boundingClientRect.top < 0);
      },
      { rootMargin: "0px 0px -14% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [wide]);

  return (
    <Shown.Provider value={shown}>
      <m.div
        ref={ref}
        className={className}
        variants={copyContainer}
        initial="enter"
        animate={shown || reduceMotion ? "center" : "enter"}
      >
        {children}
      </m.div>
    </Shown.Provider>
  );
}

interface CountUpProps {
  value: number;
  suffix?: string;
  delay?: number;
}

/** A number that counts up when its group comes in. */
export function CountUp({ value, suffix = "", delay = 0.2 }: CountUpProps) {
  const shown = useContext(Shown);
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const count = useMotionValue(0);
  const text = useTransform(count, (v) => `${Math.round(v)}${suffix}`);

  useEffect(() => {
    if (reduceMotion || !shown) {
      count.set(reduceMotion ? value : 0);
      return;
    }
    const run = animate(count, value, { duration: 1.5, delay, ease: easeStrike });
    return () => run.stop();
  }, [shown, reduceMotion, count, value, delay]);

  return (
    <>
      <span className="sr-only">{`${value}${suffix}`}</span>
      <m.span aria-hidden>{text}</m.span>
    </>
  );
}
