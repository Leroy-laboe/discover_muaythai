"use client";

import Image from "next/image";
import { m, type Variants } from "framer-motion";
import type { HeadlineArtwork, HeadlineLine, HeroLayout } from "@/types/hero";
import { artSizes } from "@/lib/heroImageSizes";

export interface HeadlineVariants {
  /** Live-type line rising from behind its baseline (fallback). */
  line: Variants;
  /** Artwork layer revealed from its baseline. */
  rise: Variants;
  /** Artwork layer painted on left → right. */
  brush: Variants;
}

interface HeroHeadlineProps {
  lines: HeadlineLine[];
  label: string;
  layout: HeroLayout;
  variants: HeadlineVariants;
  /** Lettering artwork; when present it replaces the live type visually. */
  art?: HeadlineArtwork;
}

/**
 * All headline artwork is drawn at one lettering scale (chapter 01's canvas is
 * 1084px wide at that scale — ART_REFERENCE_WIDTH; keep the literal 1084 in the
 * width class below in sync). Sizing each box by its own canvas width keeps
 * the letters the same size on every chapter; longer headlines simply get a
 * wider box, capped at the copy column. On desktop the base keeps chapter 01's
 * lockup clear of the nearest student's face, and is capped by screen height so
 * the copy block always fits between the navigation and the slide controls.
 */
const artBase =
  "[--art-base:min(74%,24rem)] sm:[--art-base:min(100%,26rem)] lg:[--art-base:min(clamp(22rem,30vw,40rem),52svh)]";

export function HeroHeadline({
  lines,
  label,
  layout,
  variants,
  art,
}: HeroHeadlineProps) {
  const centered = layout === "centered";

  if (art) {
    const sizes = artSizes(art);
    return (
      <h2>
        <span className="sr-only">{label}</span>
        <span
          aria-hidden
          // Definite width (not a % of the column): some layouts size the column to its content.
          // (Class written literally — Tailwind only generates classes it can see in source.)
          className={`relative block w-[calc(var(--art-base)*var(--art-w)/1084)] max-w-full [filter:drop-shadow(0_0.35rem_1.2rem_rgb(0_0_0/0.45))] ${artBase} ${
            centered ? "lg:mx-auto" : ""
          }`}
          style={
            {
              aspectRatio: `${art.width} / ${art.height}`,
              "--art-w": art.width,
            } as React.CSSProperties
          }
        >
          {art.layers.map((layer) => (
            <m.span
              key={layer.src}
              variants={
                layer.reveal === "paint" ? variants.brush : variants.rise
              }
              className="absolute inset-0 block"
            >
              <Image
                src={layer.src}
                alt=""
                fill
                loading="eager"
                quality={90}
                sizes={sizes}
                className="object-contain"
              />
            </m.span>
          ))}
        </span>
      </h2>
    );
  }

  // Fallback for chapters without artwork: plain condensed display type.
  return (
    <h2 aria-label={label} className={centered ? "lg:text-center" : ""}>
      {lines.map((line, i) => (
        <span key={i} aria-hidden className="block overflow-hidden pt-[0.04em]">
          <m.span
            variants={variants.line}
            className={`type-display block leading-[0.88] ${line.tone === "accent" ? "text-brand" : "text-white"} ${
              line.size === "display"
                ? "text-[17vw] sm:text-[12vw] lg:text-[clamp(4.5rem,8vw,10rem)]"
                : "text-[12vw] sm:text-[8.5vw] lg:text-[clamp(3.25rem,5.4vw,7rem)]"
            }`}
          >
            {line.text}
          </m.span>
        </span>
      ))}
    </h2>
  );
}
