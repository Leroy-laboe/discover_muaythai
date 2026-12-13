"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { MotionValue } from "framer-motion";
import type { HeroSlide, HeroSurface } from "@/types/hero";
import { HeroProgress } from "./HeroProgress";

interface HeroControlsProps {
  surface: HeroSurface;
  slides: HeroSlide[];
  index: number;
  playing: boolean;
  progress: MotionValue<number>;
  progressFull: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
  onTogglePlay: () => void;
  /** Temporarily hold autoplay while the pointer/focus is on the controls. */
  onHold: (held: boolean) => void;
}

/** Outlined circle buttons (mockup: 46 px at 1672×941). */
const circleButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-[background-color,border-color,color] duration-300 ease-strike sm:size-11 lg:size-[max(2.5rem,calc(var(--u)*46))]";

/** White over photos; black on paper (chapter 02 mockup). [main ring, pause ring]. */
const surfaceButton = {
  dark: [
    "border-white text-white hover:bg-white hover:text-ink",
    "border-white/35 text-white hover:border-white hover:bg-white hover:text-ink",
  ],
  paper: [
    "border-paper-ink text-paper-ink hover:bg-paper-ink hover:text-white",
    "border-paper-ink/35 text-paper-ink hover:border-paper-ink hover:bg-paper-ink hover:text-white",
  ],
} as const;

/**
 * Bottom-left controls: ‹ 01 / 04 ▬▬▬ ▬ ▬ ▬ ›. The pause
 * button (not in the mockup) stays because the slideshow moves on its own:
 * visitors must be able to stop it (WCAG 2.2.2).
 */
export function HeroControls({
  surface,
  slides,
  index,
  playing,
  progress,
  progressFull,
  onPrev,
  onNext,
  onSelect,
  onTogglePlay,
  onHold,
}: HeroControlsProps) {
  const [ring, pauseRing] = surfaceButton[surface === "paper" ? "paper" : "dark"];

  return (
    <div className="mx-auto flex w-full max-w-[120rem] px-5 pb-6 sm:px-8 sm:pb-8 lg:px-12 lg:pb-[max(1.5rem,calc(var(--u)*87))] xl:px-16">
      <div
        role="group"
        aria-label="Slide controls"
        // Mouse and keyboard only: a tap would hold the slideshow until the next tap elsewhere.
        onPointerEnter={(e) => e.pointerType === "mouse" && onHold(true)}
        onPointerLeave={() => onHold(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && onHold(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            onHold(false);
        }}
        className={`pointer-events-auto flex items-center gap-4 max-[380px]:gap-2.5 sm:gap-6 lg:-ml-[calc(var(--u)*6)] lg:gap-[max(1.25rem,calc(var(--u)*34))] ${
          surface === "paper" ? "focus-ink" : ""
        }`}
      >
        <button
          type="button"
          onClick={onPrev}
          className={`${circleButton} ${ring}`}
        >
          <span className="sr-only">Previous slide</span>
          <ChevronLeft aria-hidden className="size-[45%]" strokeWidth={surface === "paper" ? 2.5 : 2} />
        </button>

        <HeroProgress
          surface={surface}
          slides={slides}
          index={index}
          progress={progress}
          full={progressFull}
          onSelect={onSelect}
        />

        <div className="flex items-center gap-2.5 lg:gap-[max(0.625rem,calc(var(--u)*14))]">
          <button
            type="button"
            onClick={onNext}
            className={`${circleButton} ${ring}`}
          >
            <span className="sr-only">Next slide</span>
            <ChevronRight aria-hidden className="size-[45%]" strokeWidth={surface === "paper" ? 2.5 : 2} />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className={`${circleButton} ${pauseRing}`}
          >
            <span className="sr-only">
              {playing ? "Pause slideshow" : "Play slideshow"}
            </span>
            {playing ? (
              <Pause aria-hidden className="size-[34%] fill-current" strokeWidth={0} />
            ) : (
              <Play aria-hidden className="ml-[6%] size-[34%] fill-current" strokeWidth={0} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
