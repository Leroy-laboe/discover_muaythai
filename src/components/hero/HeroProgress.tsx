"use client";

import { m, type MotionValue } from "framer-motion";
import type { HeroSlide } from "@/types/hero";

interface HeroProgressProps {
  slides: HeroSlide[];
  index: number;
  progress: MotionValue<number>;
  onSelect: (index: number) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "01 / 04" counter + one progress indicator per chapter (also used as tabs). */
export function HeroProgress({
  slides,
  index,
  progress,
  onSelect,
}: HeroProgressProps) {
  return (
    <div className="flex min-w-0 flex-1 items-end gap-5 sm:gap-8">
      <p className="shrink-0 font-condensed text-lg font-semibold leading-none tracking-[0.06em] tabular-nums text-white/55 sm:text-xl">
        <span className="sr-only">Slide </span>
        <span className="text-white">{pad(index + 1)}</span>
        <span aria-hidden className="mx-1.5">
          /
        </span>
        <span className="sr-only"> of </span>
        {pad(slides.length)}
      </p>

      <ol className="flex min-w-0 max-w-[44rem] flex-1 gap-2 sm:gap-3">
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <li key={slide.id} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "true" : undefined}
                aria-label={`Go to slide ${i + 1}: ${slide.chapter}`}
                className="group/tab block w-full pb-1 pt-3 text-left"
              >
                <span
                  className={`mb-2.5 hidden truncate font-condensed text-[0.8125rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 xl:block ${
                    active
                      ? "text-white"
                      : "text-white/40 group-hover/tab:text-white/75"
                  }`}
                >
                  {slide.chapter}
                </span>
                <span
                  className={`relative block h-[3px] overflow-hidden transition-colors duration-300 ${
                    active
                      ? "bg-white/55"
                      : "bg-white/20 group-hover/tab:bg-white/35"
                  }`}
                >
                  {active && (
                    <m.span
                      className="absolute inset-0 origin-left bg-brand"
                      style={{ scaleX: progress }}
                    />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
