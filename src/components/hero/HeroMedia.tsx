"use client";

import { useRef } from "react";
import Image from "next/image";
import { m, useTransform, type Variants } from "framer-motion";
import { ImageIcon } from "lucide-react";
import type { HeroImage, HeroLayout, HeroOverlay } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import {
  copySide,
  frameOf,
  type CopySide,
  type HeroFrame,
} from "@/lib/heroFrame";
import { PHOTO_QUALITY, photoSizes } from "@/lib/heroImageSizes";
import { KEN_BURNS_REST, useHeroLife, useKenBurns } from "./HeroLife";

interface HeroMediaProps {
  image: HeroImage;
  overlay: HeroOverlay;
  layout: HeroLayout;
  variants: Variants;
  direction: Direction;
  /** First slide: preload as the LCP image. */
  preload: boolean;
}

const INK = "8 9 11";
const shade = (alpha: number) =>
  `rgb(${INK} / ${Math.max(0, Math.min(1, alpha))})`;

/** Phones/tablets: a photo band above the copy. Desktop: see HeroImage.frame. */
function frameClasses(frame: HeroFrame, copy: CopySide): string {
  if (frame === "full") return "hero-band hero-frame-cover z-[1]";
  // Natural: anchored opposite the copy; the copy-facing edge melts into the
  // dark plate (short feather, no blur).
  return copy === "right"
    ? "hero-band hero-frame-split z-[1] lg:left-0 frame-feather-right"
    : "hero-band hero-frame-split z-[1] lg:right-0 frame-feather-left";
}

/**
 * Photograph + its cinematic treatment.
 *
 * The grade is intentionally restrained (a CSS filter only): the people must
 * look exactly like themselves. Readability comes from shaped, translucent ink
 * overlays and atmosphere, never from altering the photograph.
 */
export function HeroMedia({
  image,
  overlay,
  layout,
  variants,
  direction,
  preload,
}: HeroMediaProps) {
  const frame = frameOf(image);
  const copy = copySide(layout);
  // --ar: aspect of the real photo (drives the natural frame's size; --safe lives in globals.css).
  // --ar-full: including any synthetic background extension on the left.
  const extended = image.extendedLeft ?? 0;
  const style = {
    "--ar": (image.width - extended) / image.height,
    "--ar-full": image.width / image.height,
  } as React.CSSProperties;

  return (
    <div
      className={`${frameClasses(frame, copy)} overflow-hidden`}
      style={style}
    >
      <m.div
        variants={variants}
        custom={direction}
        className="absolute inset-0 will-change-transform"
      >
        {image.src ? (
          <LivingPhoto image={image} src={image.src} preload={preload} />
        ) : (
          <PhotoPlaceholder image={image} copy={copy} />
        )}
      </m.div>

      {/* Phones/tablets: the band dissolves into the copy beneath. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background: [
            `linear-gradient(180deg, ${shade(overlay.topShade)} 0%, ${shade(overlay.topShade * 0.55)} 9%, ${shade(overlay.topShade * 0.15)} 20%, ${shade(0)} 30%)`,
            `linear-gradient(0deg, ${shade(1)} 0%, ${shade(0.85)} 14%, ${shade(0.35)} 34%, ${shade(0)} 52%)`,
          ].join(","),
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{ background: desktopShade(frame, copy, overlay) }}
      />
    </div>
  );
}

/**
 * The photograph, alive: a slow camera move (Ken Burns, see HeroImage.motion)
 * inside a parallax layer that drifts against the pointer. At rest the photo
 * sits at 1.03x so neither movement can reveal the frame's edge.
 */
function LivingPhoto({
  image,
  src,
  preload,
}: {
  image: HeroImage;
  src: string;
  preload: boolean;
}) {
  const { px, py } = useHeroLife();
  const camera = useRef<HTMLDivElement>(null);
  useKenBurns(camera, image.motion);
  const origin = image.motion?.origin ?? "50% 50%";
  // Farthest layer: moves against the pointer.
  const x = useTransform(px, (v) => v * -10);
  const y = useTransform(py, (v) => v * -7);

  return (
    <m.div className="absolute inset-0" style={{ x, y }}>
      <div
        ref={camera}
        className="absolute inset-0"
        style={{ transform: KEN_BURNS_REST, transformOrigin: origin }}
      >
        <Image
          src={src}
          alt={image.alt}
          fill
          preload={preload}
          quality={PHOTO_QUALITY}
          sizes={photoSizes(image)}
          className="object-cover [object-position:var(--focal-m)] sm:[object-position:var(--focal-t)] lg:[object-position:var(--focal-d)]"
          style={
            {
              "--focal-m": image.focal.mobile,
              "--focal-t": image.focal.tablet ?? image.focal.mobile,
              "--focal-d": image.focal.desktop,
              filter: image.grade,
            } as React.CSSProperties
          }
        />
        {/* Cool shadows / warm highlights split-tone, very low strength */}
        <div
          aria-hidden
          className="absolute inset-0 mix-blend-soft-light"
          style={{
            background:
              "linear-gradient(180deg, rgb(20 28 40 / 0.35) 0%, rgb(0 0 0 / 0) 45%, rgb(60 14 18 / 0.25) 100%)",
          }}
        />
      </div>
    </m.div>
  );
}

/** Shaped ink overlays for desktop. Strengths come from slide config. */
function desktopShade(
  frame: HeroFrame,
  copy: CopySide,
  o: HeroOverlay,
): string {
  const top = (k: number, end: number) =>
    `linear-gradient(180deg, ${shade(o.topShade * k)} 0%, ${shade(0)} ${end}%)`;

  if (frame === "natural") {
    // Short, translucent copy-side shade: settles the photo's edge behind the
    // copy while the people stay fully lit.
    const toward = copy === "right" ? "270deg" : "90deg";
    return [
      `linear-gradient(${toward}, ${shade(o.copyShade * 0.55)} 0%, ${shade(o.copyShade * 0.2)} 6%, ${shade(0)} 13%)`,
      top(0.5, 20),
      `linear-gradient(0deg, ${shade(o.bottomShade)} 0%, ${shade(o.bottomShade * 0.45)} 10%, ${shade(0)} 24%)`,
    ].join(",");
  }

  // Full-bleed: one image under the copy. A long, translucent gradient from the
  // copy side over a light overall dim keeps the text readable while the photo
  // carries on behind it.
  const k = o.copyShade;
  const side =
    copy === "center"
      ? `radial-gradient(70% 65% at 50% 55%, ${shade(0.62 * k)} 0%, ${shade(0.3 * k)} 60%, ${shade(0)} 100%)`
      : `linear-gradient(${copy === "right" ? "270deg" : "90deg"}, ${shade(0.86 * k)} 0%, ${shade(0.74 * k)} 22%, ${shade(0.46 * k)} 42%, ${shade(0.18 * k)} 58%, ${shade(0)} 75%)`;
  return [
    side,
    top(0.65, 24),
    `linear-gradient(0deg, ${shade(o.bottomShade * 0.85)} 0%, ${shade(o.bottomShade * 0.35)} 16%, ${shade(0)} 34%)`,
    `linear-gradient(${shade(0.16)}, ${shade(0.16)})`,
  ].join(",");
}

/**
 * Shown while a chapter's photograph has not been supplied. Clearly labelled so
 * it can never be mistaken for final content — and never filled with stock or
 * AI-generated people.
 */
function PhotoPlaceholder({
  image,
  copy,
}: {
  image: HeroImage;
  copy: CopySide;
}) {
  const align =
    copy === "left"
      ? "lg:items-end lg:pr-[12%]"
      : copy === "right"
        ? "lg:items-start lg:pl-[12%]"
        : "!justify-start pt-28 lg:items-end lg:pt-32 lg:pr-16";

  return (
    <div
      className={`hero-hatch absolute inset-0 flex flex-col items-center justify-center p-8 ${align}`}
    >
      <div className="flex max-w-xs flex-col items-center gap-3 border border-dashed border-white/20 bg-ink/40 px-6 py-5 text-center backdrop-blur-sm lg:items-start lg:text-left">
        <span className="flex items-center gap-2 font-condensed text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          <ImageIcon aria-hidden className="size-4" strokeWidth={2} />
          Photograph pending
        </span>
        <code className="font-mono text-[0.75rem] text-white/80">
          /public/images/{image.expectedFile}
        </code>
        {image.brief && (
          <p className="text-sm leading-snug text-mist">{image.brief}</p>
        )}
      </div>
    </div>
  );
}
