import type { HeadlineArtwork, HeroImage } from "@/types/hero";
import { frameOf } from "./heroFrame";

/** Photos: the film grain and grade hide JPEG/WebP artefacts, so 75 looks the same as 90 at ~half the bytes. */
export const PHOTO_QUALITY = 75;

/**
 * `sizes` for each hero image. Shared by the visible components and the
 * prefetcher so the browser picks (and caches) the same srcset candidate.
 */
export function photoSizes(image: HeroImage): string {
  // Phones/tablets: object-cover in a band ≈ 86vw tall, so wide photos render wider than the screen.
  const band = `${Math.max(100, Math.round((86 * image.width) / image.height))}vw`;
  if (frameOf(image) === "natural") {
    // Extended photos render wider than the viewport on desktop.
    return `(min-width: 1024px) ${(image.extendedLeft ?? 0) > 0 ? "110vw" : "65vw"}, ${band}`;
  }
  return `(min-width: 1024px) 100vw, ${band}`;
}

/** Headline artwork is drawn at chapter 01's lettering scale (1084px canvas). */
export const ART_REFERENCE_WIDTH = 1084;

export function artSizes(art: HeadlineArtwork): string {
  const k = art.width / ART_REFERENCE_WIDTH;
  return `(min-width: 1024px) ${Math.min(60, Math.round(31 * k))}vw, ${Math.min(100, Math.round(78 * k))}vw`;
}
