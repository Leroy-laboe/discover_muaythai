"use client";

import { m, useIsPresent } from "framer-motion";
import type { HeroSlide as HeroSlideData } from "@/types/hero";
import { HeroMedia } from "./HeroMedia";
import { HeroAtmosphere } from "./HeroAtmosphere";
import { HeroContent, type ContentVariants } from "./HeroContent";
import type { Variants } from "framer-motion";
import type { Direction } from "@/lib/animations";
import { HeroParticles } from "./HeroParticles";

interface HeroSlideProps {
  slide: HeroSlideData;
  position: number;
  total: number;
  isFirst: boolean;
  direction: Direction;
  /** Slide-level transition (wipe in, drift out). */
  slideVariants: Variants;
  mediaVariants: Variants;
  contentVariants: ContentVariants;
}

/**
 * One chapter. Slides are stacked in the same grid cell (no absolute
 * positioning, so mobile slides grow with their content); the incoming chapter
 * is wiped in on top of the outgoing one.
 */
export function HeroSlide({
  slide,
  position,
  total,
  isFirst,
  direction,
  slideVariants,
  mediaVariants,
  contentVariants,
}: HeroSlideProps) {
  // The outgoing chapter stays mounted under the incoming one; it must not catch clicks.
  // bg-ink: each slide is its own isolated layer (the wipe clips it), so it needs
  // a solid backdrop for the film grain's overlay blend to look the same everywhere.
  const isPresent = useIsPresent();

  return (
    <m.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${position} of ${total}: ${slide.chapter}`}
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      aria-hidden={!isPresent || undefined}
      className={`relative flex min-h-svh flex-col bg-ink [grid-area:1/1] lg:block lg:h-svh lg:min-h-[40rem] ${
        isPresent ? "z-[2]" : "pointer-events-none z-[1]"
      }`}
    >
      <HeroAtmosphere
        overlay={slide.overlay}
        variants={mediaVariants}
        direction={direction}
        layer="under"
      />

      <HeroMedia
        image={slide.image}
        overlay={slide.overlay}
        layout={slide.layout}
        variants={mediaVariants}
        direction={direction}
        preload={isFirst}
      />

      <HeroAtmosphere
        overlay={slide.overlay}
        variants={mediaVariants}
        direction={direction}
        layer="over"
      />

      <HeroParticles />

      <div className="relative mx-auto flex w-full max-w-[120rem] flex-col px-5 pb-[5.25rem] sm:px-8 sm:pb-28 lg:absolute lg:inset-0 lg:px-12 lg:pb-0 xl:px-16">
        <HeroContent
          slide={slide}
          variants={contentVariants}
          direction={direction}
        />
      </div>
    </m.div>
  );
}
