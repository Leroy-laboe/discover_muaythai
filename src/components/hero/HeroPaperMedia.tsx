"use client";

import { m, type Variants } from "framer-motion";
import type { HeroImage, HeroOverlay } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import { LivingPhoto, PhotoPlaceholder, shade } from "./HeroMedia";

interface HeroPaperMediaProps {
  image: HeroImage;
  overlay: HeroOverlay;
  variants: Variants;
  direction: Direction;
  /** First slide: fetched first (the LCP image). */
  preload: boolean;
}

/**
 * The paper design's backdrop (chapter 02, after the client's third mockup).
 *
 * Desktop: white paper under the copy, torn along a dry-brush edge; the photo
 * fills the screen beside it (its left edge melting into the dark backdrop that
 * shows through the tears), and a red brush sweep fills the bottom-right corner.
 * Phones/tablets: the photo band, with the paper's torn edge rising into its
 * lower edge; the copy sits on the paper below (the slide's own background).
 *
 * The paint is pre-rendered (scripts/render-paper-textures.py); everything is
 * placed in mockup px (--u) from --stage-x (globals.css → hero-stage), so it
 * keeps the mockup's proportions at every desktop size.
 */
export function HeroPaperMedia({
  image,
  overlay,
  variants,
  direction,
  preload,
}: HeroPaperMediaProps) {
  return (
    // `contents`: the band stays a flex item of the slide on phones.
    <div className="hero-stage contents">
      <div className="hero-band hero-band-paper hero-frame-beside z-[1] overflow-hidden">
        <m.div
          variants={variants}
          custom={direction}
          className="absolute inset-0 will-change-transform"
        >
          {image.src ? (
            <LivingPhoto image={image} src={image.src} preload={preload} />
          ) : (
            <PhotoPlaceholder image={image} copy="left" />
          )}
        </m.div>

        {/* The menu sits over the photo's top: keep the ceiling lights from glaring behind it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${shade(overlay.topShade)} 0%, ${shade(overlay.topShade * 0.82)} 9%, ${shade(overlay.topShade * 0.32)} 18%, ${shade(0)} 28%)`,
          }}
        />

        {/* Phones/tablets: the paper's torn edge rises into the band's lower edge. */}
        <div
          aria-hidden
          className="paper-edge-mobile pointer-events-none absolute inset-x-0 -bottom-px h-14 sm:h-16 lg:hidden"
        />
      </div>

      {/* Desktop: the paper, solid up to mockup x = 420, then its torn edge. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[2] hidden lg:block">
        <div className="absolute inset-y-0 left-0 w-[calc(var(--stage-x)+var(--u)*424)] bg-paper" />
        <div className="paper-edge absolute inset-y-0 left-[calc(var(--stage-x)+var(--u)*420)] w-[calc(var(--u)*760)]" />
      </div>

      {/* Desktop: the red sweep in the bottom-right corner. */}
      <div
        aria-hidden
        className="brush-corner pointer-events-none absolute bottom-0 right-0 z-[3] hidden aspect-[720/340] w-[calc(var(--u)*720)] lg:block"
      />
    </div>
  );
}
