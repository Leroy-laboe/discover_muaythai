"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";
import type { HeroSlide, HeroSurface } from "@/types/hero";

export interface SlideTimer {
  /** 0 → 1: how much of the current slide's time has passed. */
  progress: MotionValue<number>;
  /** The time is running, out of `duration` ms. */
  running: boolean;
  duration: number;
  /** Show the current bar full (the slideshow was stopped by hand). */
  full: boolean;
}

interface HeroProgressProps {
  surface: HeroSurface;
  slides: HeroSlide[];
  index: number;
  timer: SlideTimer;
  onSelect: (index: number) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "01 / 04" counter + one bar per chapter (also used as tabs). The current bar
 * stretches longer, pushing the others along (all stay the same thickness), and
 * fills up red until the next slide comes in.
 */
export function HeroProgress({
  surface,
  slides,
  index,
  timer,
  onSelect,
}: HeroProgressProps) {
  const paper = surface === "paper";
  return (
    <div className="flex items-center gap-4 max-[380px]:gap-2.5 sm:gap-6 lg:gap-[max(1.25rem,calc(var(--u)*31))]">
      <p
        className={`shrink-0 text-[0.9375rem] leading-none tabular-nums transition-colors duration-300 sm:text-base lg:text-[max(1rem,calc(var(--u)*20))] ${
          paper ? "font-bold text-paper-ink" : "font-medium text-white"
        }`}
      >
        <span className="sr-only">Slide </span>
        {pad(index + 1)}
        <span aria-hidden className="mx-[0.3em]">
          /
        </span>
        <span className="sr-only"> of </span>
        {pad(slides.length)}
      </p>

      <ol className="flex items-center">
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <li key={slide.id}>
              {/* Roomy hit area around a thin bar. */}
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "true" : undefined}
                aria-label={`Go to slide ${i + 1}: ${slide.chapter}`}
                className="group/tab flex h-8 items-center px-1 lg:px-[max(4px,calc(var(--u)*4))]"
              >
                <span
                  className={`block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-strike motion-reduce:transition-none lg:h-[max(5px,calc(var(--u)*7))] ${
                    active
                      ? "w-11 sm:w-20 lg:w-[max(5rem,calc(var(--u)*104))]"
                      : "w-4 sm:w-6 lg:w-[max(1.25rem,calc(var(--u)*26))]"
                  } ${
                    paper
                      ? "bg-[#b5b3b4] group-hover/tab:bg-[#8e8c8d]"
                      : active
                        ? "bg-white/35"
                        : "bg-white/30 group-hover/tab:bg-white/55"
                  }`}
                >
                  {active && <Fill {...timer} />}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * The red in the current bar. While the time runs it is one animation from here to
 * full, which the browser plays by itself without redrawing the page.
 */
function Fill({ progress, running, duration, full }: SlideTimer) {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const scale = (v: number) => `scaleX(${v})`;
    const place = (v: number) => {
      el.style.transform = scale(v);
    };
    const from = full ? 1 : Math.min(progress.get(), 1);
    place(from);
    if (full) return;
    // A gallery photo chosen by hand moves it.
    if (!running) return progress.on("change", place);
    const fill = el.animate({ transform: [scale(from), scale(1)] }, { duration: (1 - from) * duration, fill: "forwards" });
    return () => fill.cancel();
  }, [progress, running, duration, full]);
  return <span ref={bar} className="block size-full origin-left bg-[#f20009]" style={{ transform: "scaleX(0)" }} />;
}
