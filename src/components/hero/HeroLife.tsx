"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import type { MotionValue } from "framer-motion";
import type { HeroImage } from "@/types/hero";

/**
 * Ambient "life" for the hero: slow camera moves on the photographs, pointer
 * parallax, floating particles, breathing light and living film grain.
 *
 * Ambient effects start only once the page has loaded (usePageReady), so they
 * never compete with the first paint.
 *
 * - `frozen`: ambient motion is paused (pause button, menu open, off-screen).
 * - `still`:  no ambient motion at all (prefers-reduced-motion).
 */
export interface HeroLife {
  frozen: boolean;
  still: boolean;
  /** Smoothed pointer position over the hero, -1…1 on each axis (0 when parallax is off). */
  px: MotionValue<number>;
  py: MotionValue<number>;
}

export const HeroLifeContext = createContext<HeroLife | null>(null);

export function useHeroLife(): HeroLife {
  const life = useContext(HeroLifeContext);
  if (!life) throw new Error("useHeroLife must be used inside <HeroSection>");
  return life;
}

/*
 * Page-ready signal, shared by every component that needs it (module-level
 * store), so flipping it re-renders only those components, not the whole hero.
 * Ready = the window has loaded and the browser has had an idle moment.
 */
let pageReady = false;
const readyListeners = new Set<() => void>();
let readyScheduled = false;

function whenIdle(fn: () => void, timeout: number) {
  // Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout });
  else window.setTimeout(fn, 600);
}

function schedulePageReady() {
  if (readyScheduled || typeof window === "undefined") return;
  readyScheduled = true;
  const settle = () =>
    whenIdle(() => {
      pageReady = true;
      readyListeners.forEach((l) => l());
    }, 2000);
  if (document.readyState === "complete") settle();
  else window.addEventListener("load", settle, { once: true });
}

function subscribeReady(listener: () => void) {
  schedulePageReady();
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

/** True once the page has loaded (false during server render and hydration). */
export function usePageReady(): boolean {
  return useSyncExternalStore(subscribeReady, () => pageReady, () => false);
}

/** Run `fn` once the page is ready (immediately if it already is). */
export function onPageReady(fn: () => void): () => void {
  if (pageReady) {
    fn();
    return () => {};
  }
  const listener = () => {
    readyListeners.delete(listener);
    fn();
  };
  return subscribeReady(listener);
}

/** Becomes true one further idle moment after the page is ready (for low-priority work). */
export function useLaterReady(): boolean {
  const ready = usePageReady();
  const [later, setLater] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    whenIdle(() => live && setLater(true), 3000);
    return () => {
      live = false;
    };
  }, [ready]);
  return later;
}

/** Resting state of a photo: slightly enlarged so parallax and camera moves never reveal an edge. */
export const KEN_BURNS_REST = "translate(0%, 0%) scale(1.03)";

/**
 * Ken Burns camera move on `ref` (see HeroImage.motion): a steady push over
 * `seconds`, then a slow breath so a slide left open never goes static.
 *
 * Runs as a Web Animation on the compositor (no per-frame JavaScript), starts
 * once the page is ready, and pauses/resumes in place with `frozen`.
 */
export function useKenBurns(
  ref: RefObject<HTMLElement | null>,
  motion: HeroImage["motion"],
  seconds = 14,
) {
  const { frozen, still } = useHeroLife();
  const ready = usePageReady();
  const animation = useRef<Animation | null>(null);
  const frozenRef = useRef(frozen);

  const zoom = motion?.zoom ?? 1.1;
  const [panX, panY] = motion?.pan ?? [0, 0];

  useEffect(() => {
    frozenRef.current = frozen;
    if (frozen) animation.current?.pause();
    else animation.current?.play();
  }, [frozen]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready || still || typeof el.animate !== "function") return;
    const at = (k: number) =>
      `translate(${k * panX}%, ${k * panY}%) scale(${1.03 + (zoom - 1.03) * k})`;
    const track = (a: Animation) => {
      animation.current = a;
      if (frozenRef.current) a.pause();
      return a;
    };
    let current = track(
      el.animate([{ transform: at(0) }, { transform: at(1) }], {
        duration: seconds * 1000,
        easing: "linear",
        fill: "forwards",
      }),
    );
    let cancelled = false;
    current.finished
      .then(() => {
        if (cancelled) return;
        current = track(
          el.animate([{ transform: at(1) }, { transform: at(0.75) }], {
            duration: seconds * 800,
            easing: "ease-in-out",
            direction: "alternate",
            iterations: Infinity,
            fill: "both",
          }),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      current.cancel();
      animation.current = null;
    };
  }, [ref, ready, still, zoom, panX, panY, seconds]);
}

/** Subscribe to a CSS media query (false during server render). */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
