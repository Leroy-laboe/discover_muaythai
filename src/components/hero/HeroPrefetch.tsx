"use client";

import Image from "next/image";
import type { HeroSlide } from "@/types/hero";
import { PHOTO_QUALITY, artSizes, photoSizes } from "@/lib/heroImageSizes";

/**
 * Warms the browser cache with a slide's photo and headline artwork so the
 * chapter appears complete when the carousel reaches it. Uses the same
 * src / sizes / quality as the visible components, so the browser requests
 * exactly the files it will display.
 */
export function HeroPrefetch({ slide }: { slide: HeroSlide }) {
  const { image, headlineArt } = slide;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-0"
    >
      {image.src && (
        <Image
          src={image.src}
          alt=""
          fill
          loading="eager"
          quality={PHOTO_QUALITY}
          sizes={photoSizes(image)}
        />
      )}
      {headlineArt?.layers.map((layer) => (
        <Image
          key={layer.src}
          src={layer.src}
          alt=""
          fill
          loading="eager"
          quality={90}
          sizes={artSizes(headlineArt)}
        />
      ))}
    </div>
  );
}
