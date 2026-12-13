"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAnimationFrame, useMotionValue, type MotionValue } from "framer-motion";
import type { Direction } from "@/lib/animations";

/**
 * What the timer does on a slide: runs and moves on to the next slide, runs once
 * and stays there (a gallery playing on a slide the visitor chose), or is frozen
 * (user paused, hover hold, menu open...).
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
  /** 0 → 1 progress of the current slide's autoplay timer. */
  progress: MotionValue<number>;
  goTo: (index: number) => void;
  next: () => void;
  prev: () => void;
}

/**
 * Index + autoplay timer for the hero carousel.
 *
 * The timer is frame-driven (not setInterval) so the progress bar, pausing
 * and resuming are all exact: pausing freezes the bar where it is and resume
 * continues from the same point.
 */
export function useCarousel({ count, durationFor, modeFor }: UseCarouselOptions): UseCarouselResult {
  // `step` counts slide changes (0 = the first slide as the page loads).
  const [state, setState] = useState<{ index: number; direction: Direction; step: number }>({
    index: 0,
    direction: 1,
    step: 0,
  });
  const progress = useMotionValue(0);

  const mode = modeFor(state.index);
  const modeRef = useRef(mode);
  const indexRef = useRef(state.index);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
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

  // Real wall-clock delta. (Framer's own `delta` is clamped to 40ms per frame,
  // which would slow autoplay on devices rendering below 60fps.)
  const lastFrameRef = useRef<number | null>(null);

  useAnimationFrame((time) => {
    const last = lastFrameRef.current;
    lastFrameRef.current = time;
    if (modeRef.current === "paused" || last === null) return;
    // Cap a single step so returning to a backgrounded tab doesn't skip slides.
    const step = Math.min(time - last, 250) / durationFor(indexRef.current);
    const value = progress.get() + step;
    if (value >= 1 && modeRef.current === "once") {
      progress.set(1);
    } else if (value >= 1) {
      next();
    } else {
      progress.set(value);
    }
  });

  return { index: state.index, direction: state.direction, step: state.step, progress, goTo, next, prev };
}
