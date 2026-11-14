"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { MotionValue } from "framer-motion";
import type { HeroSlide } from "@/types/hero";
import { HeroProgress } from "./HeroProgress";

interface HeroControlsProps {
  slides: HeroSlide[];
  index: number;
  progress: MotionValue<number>;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
  onTogglePlay: () => void;
  /** Temporarily hold autoplay while the pointer/focus is on the controls. */
  onHold: (held: boolean) => void;
}

const iconButton =
  "inline-flex size-10 shrink-0 -skew-x-[14deg] items-center justify-center border border-white/35 text-white transition-[background-color,border-color,color] duration-300 ease-strike hover:border-white hover:bg-white hover:text-ink sm:size-12";

export function HeroControls({
  slides,
  index,
  progress,
  playing,
  onPrev,
  onNext,
  onSelect,
  onTogglePlay,
  onHold,
}: HeroControlsProps) {
  return (
    <div
      role="group"
      aria-label="Slide controls"
      onPointerEnter={() => onHold(true)}
      onPointerLeave={() => onHold(false)}
      onFocus={() => onHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          onHold(false);
      }}
      className="pointer-events-auto mx-auto flex w-full max-w-[120rem] items-end gap-5 px-5 pb-6 sm:gap-10 sm:px-8 sm:pb-8 lg:px-12 lg:pb-10 xl:px-16"
    >
      <HeroProgress
        slides={slides}
        index={index}
        progress={progress}
        onSelect={onSelect}
      />

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button type="button" onClick={onPrev} className={iconButton}>
          <span className="sr-only">Previous slide</span>
          <ChevronLeft
            aria-hidden
            className="size-5 skew-x-[14deg]"
            strokeWidth={2}
          />
        </button>
        <button type="button" onClick={onTogglePlay} className={iconButton}>
          <span className="sr-only">
            {playing ? "Pause slideshow" : "Play slideshow"}
          </span>
          {playing ? (
            <Pause
              aria-hidden
              className="size-4 skew-x-[14deg] fill-current"
              strokeWidth={0}
            />
          ) : (
            <Play
              aria-hidden
              className="size-4 skew-x-[14deg] fill-current"
              strokeWidth={0}
            />
          )}
        </button>
        <button type="button" onClick={onNext} className={iconButton}>
          <span className="sr-only">Next slide</span>
          <ChevronRight
            aria-hidden
            className="size-5 skew-x-[14deg]"
            strokeWidth={2}
          />
        </button>
      </div>
    </div>
  );
}
