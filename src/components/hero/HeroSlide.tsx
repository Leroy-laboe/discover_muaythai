"use client";

import { useRef, useState } from "react";
import { m, useIsPresent, useMotionValueEvent, type MotionValue } from "framer-motion";
import type { HeroSlide as HeroSlideData } from "@/types/hero";
import { HeroMedia } from "./HeroMedia";
import { HeroPaperMedia } from "./HeroPaperMedia";
import { HeroGalleryPanel, HeroGalleryStrip } from "./HeroGallery";
import { HeroAtmosphere } from "./HeroAtmosphere";
import { HeroContent, type ContentVariants } from "./HeroContent";
import type { Variants } from "framer-motion";
import type { Direction } from "@/lib/animations";
import { HeroParticles } from "./HeroParticles";
import { HeroArcs } from "./HeroArcs";
import { watchFromStart } from "./HeroVideo";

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
  /** Neon arcs: drawn on, then their highlight lights up. */
  arcVariants: { draw: Variants; flare: Variants };
  /** 0 → 1: how much of the current slide's time has passed (plays its gallery). */
  progress: MotionValue<number>;
  /** A deliberate choice inside the slide ("Watch in Action"): stops autoplay. */
  onInteract: () => void;
  /** A gallery photo was chosen, at this point (0 → 1) of the slide's time. */
  onPickPhoto: (at: number) => void;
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
  arcVariants,
  progress,
  onInteract,
  onPickPhoto,
}: HeroSlideProps) {
  // The outgoing chapter stays mounted under the incoming one; it must not catch clicks.
  // Solid backdrop: each slide is its own isolated layer (the wipe clips it), so it
  // needs one for the film grain's overlay blend to look the same everywhere. Paper
  // design: the copy sits on paper on phones; desktop shows ink through the tears.
  const isPresent = useIsPresent();
  const paper = slide.design === "paper";
  // Gallery (chapter 03): which photo is shown. Each visit opens on the first, then
  // the photos share the slide's time equally.
  const { gallery } = slide;
  const photoCount = gallery?.length ?? 1;
  const [shown, setShown] = useState(0);
  const [wasPresent, setWasPresent] = useState(isPresent);
  if (isPresent !== wasPresent) {
    setWasPresent(isPresent);
    // Called back while it was still leaving.
    if (isPresent) setShown(0);
  }
  useMotionValueEvent(progress, "change", (p) => {
    if (!gallery || !isPresent) return;
    const due = Math.min(Math.floor(p * photoCount), photoCount - 1);
    // Only ever forward: when the slide's time is up, the timer restarts for the
    // next slide, and this one must leave on its last photo.
    setShown((i) => Math.max(i, due));
  });
  const choose = (i: number) => {
    setShown(i);
    // Halfway through the photo's share of the time.
    onPickPhoto((i + 0.5) / photoCount);
  };
  // Video (chapter 04): the background's player, for "Watch in Action".
  const { video } = slide.image;
  const videoRef = useRef<HTMLVideoElement>(null);
  const watch = () => {
    onInteract();
    if (videoRef.current) watchFromStart(videoRef.current);
  };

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
      className={`relative flex min-h-svh flex-col [grid-area:1/1] lg:block lg:h-svh lg:min-h-[40rem] ${
        paper ? "bg-paper lg:bg-ink" : "bg-ink"
      } ${
        isPresent ? "z-[2]" : "pointer-events-none z-[1]"
      }`}
    >
      <HeroAtmosphere
        overlay={slide.overlay}
        variants={mediaVariants}
        direction={direction}
        layer="under"
      />

      {paper ? (
        <HeroPaperMedia
          image={slide.image}
          overlay={slide.overlay}
          variants={mediaVariants}
          direction={direction}
          preload={isFirst}
        />
      ) : (
        <HeroMedia
          image={slide.image}
          overlay={slide.overlay}
          layout={slide.layout}
          variants={mediaVariants}
          direction={direction}
          preload={isFirst}
          photos={gallery?.map((g) => g.image)}
          active={shown}
          videoRef={videoRef}
        >
          {gallery && <HeroGalleryStrip items={gallery} active={shown} onSelect={choose} />}
        </HeroMedia>
      )}

      <HeroAtmosphere
        overlay={slide.overlay}
        variants={mediaVariants}
        direction={direction}
        layer="over"
      />

      {slide.overlay.arcs && (
        <HeroArcs
          arcs={slide.overlay.arcs}
          image={slide.image}
          draw={arcVariants.draw}
          flare={arcVariants.flare}
        />
      )}

      {/* Dust in the light: not on the bright paper design, nor over a video. */}
      {!paper && !video && <HeroParticles />}

      <div className="relative mx-auto flex w-full max-w-[120rem] flex-col px-5 pb-[5.25rem] sm:px-8 sm:pb-28 lg:absolute lg:inset-0 lg:px-12 lg:pb-0 xl:px-16">
        <HeroContent
          slide={slide}
          variants={contentVariants}
          direction={direction}
          onWatch={video ? watch : undefined}
        />
      </div>

      {gallery && (
        <HeroGalleryPanel
          items={gallery}
          active={shown}
          onSelect={choose}
          variants={contentVariants.item}
          direction={direction}
        />
      )}
    </m.div>
  );
}
