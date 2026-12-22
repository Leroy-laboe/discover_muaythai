"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { useMotionValue, type MotionValue } from "framer-motion";
import type { Direction } from "@/lib/animations";

/**
 * What the timer does on a slide: runs and moves on to the next slide, runs once
 * and stays there (a gallery playing on a slide the visitor chose), or is frozen
 * (user paused, hover hold, menu open, off-screen, tab in the background).
 */
export type TimerMode = "advance" | "once" | "paused";

interface UseCarouselOptions {
  count: number;
  /** Duration per slide (ms). Can vary per index. */
  durationFor: (index: number) => number;
  modeFor: (index: number) => TimerMode;
}

interface UseCarouselResult {
  index: number;
  direction: Direction;
  /** Number of slide changes so far (0 on first load). */
  step: number;
  /** 0 → 1 progress of the current slide's autoplay timer, a few times a second. */
  progress: MotionValue<number>;
  /** The timer is running: what shows the progress can move by itself for `duration`. */
  running: boolean;
  /** The current slide's, in ms. */
  duration: number;
  goTo: (index: number) => void;
  next: () => void;
  prev: () => void;
}

/** How often the timer looks at the clock (ms). */
const TICK = 100;

const onVisibility = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
};

/**
 * Index + autoplay timer for the hero carousel.
 *
 * The timer looks at the clock ten times a second, and only while a slide is
 * running. Not every frame: that keeps the browser redrawing the whole page for as
 * long as it is open, even with the hero scrolled away. Pausing keeps the progress
 * where it is and resuming goes on from there.
 */
export function useCarousel({ count, durationFor, modeFor }: UseCarouselOptions): UseCarouselResult {
  // `step` counts slide changes (0 = the first slide as the page loads).
  const [state, setState] = useState<{ index: number; direction: Direction; step: number }>({
    index: 0,
    direction: 1,
    step: 0,
  });
  const progress = useMotionValue(0);

  const hidden = useSyncExternalStore(onVisibility, () => document.hidden, () => false);
  const mode = hidden ? "paused" : modeFor(state.index);
  const running = mode !== "paused";
  const duration = durationFor(state.index);
  const indexRef = useRef(state.index);
  useEffect(() => {
    indexRef.current = state.index;
  }, [state.index]);

  const goTo = useCallback(
    (target: number, dir?: Direction) => {
      const nextIndex = ((target % count) + count) % count;
      // Already there: leave its timer (and gallery) where it is.
      if (nextIndex === indexRef.current) return;
      progress.set(0);
      setState((s) =>
        s.index === nextIndex
          ? s
          : { index: nextIndex, direction: dir ?? (nextIndex > s.index ? 1 : -1), step: s.step + 1 },
      );
    },
    [count, progress],
  );

  const next = useCallback(() => goTo(indexRef.current + 1, 1), [goTo]);
  const prev = useCallback(() => goTo(indexRef.current - 1, -1), [goTo]);

  const advance = useEffectEvent((passed: number) => {
    const value = progress.get() + passed / duration;
    if (value < 1) progress.set(value);
    else if (mode === "once") progress.set(1);
    else next();
  });
  /** Stopping between two looks at the clock: that bit counts too, so the bar stays where it got to. */
  const settle = useEffectEvent((passed: number) => progress.set(Math.min(progress.get() + passed / duration, 1)));

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      advance(now - last);
      last = now;
    }, TICK);
    return () => {
      clearInterval(timer);
      settle(performance.now() - last);
    };
  }, [running]);

  return { index: state.index, direction: state.direction, step: state.step, progress, running, duration, goTo, next, prev };
}
