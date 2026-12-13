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
  // Paper design: right of the copy's paper, 55–65% of the screen wide, plus the
  // camera's push-in (×1.09). Wide, short windows (e.g. 1920×865) give it the most.
  if (frameOf(image) === "beside") {
    return `(min-width: 1024px) and (min-aspect-ratio: 2/1) 72vw, (min-width: 1024px) 64vw, ${band}`;
  }
  if (frameOf(image) === "natural") {
    // Extended photos render wider than the viewport on desktop.
    return `(min-width: 1024px) ${(image.extendedLeft ?? 0) > 0 ? "110vw" : "65vw"}, ${band}`;
  }
  return `(min-width: 1024px) 100vw, ${band}`;
}

/**
 * `sizes` for a slide's desktop version (HeroImage.desktop): the real photo is
 * at most 59vw wide (the copy keeps 41vw), and the whole picture is wider by
 * the extension. Full-bleed: it covers the screen.
 */
export function desktopSizes(image: HeroImage): string {
  const d = image.desktop;
  if (!d) return photoSizes(image);
  if (frameOf(image) === "full") {
    return `max(100vw, ${Math.ceil((100 * d.width) / d.height)}vh)`;
  }
  const realWidth = image.width - (image.extendedLeft ?? 0);
  return `${Math.ceil((59 * d.width) / realWidth)}vw`;
}

/** Gallery thumbnails (chapter 03): 238 mockup px wide on desktop, 64–80 px on phones. */
export const GALLERY_THUMB_SIZES = "(min-width: 1024px) 15vw, 80px";

/** Headline artwork is drawn at chapter 01's lettering scale (1084px canvas). */
export const ART_REFERENCE_WIDTH = 1084;

export function artSizes(art: HeadlineArtwork): string {
  const k = art.width / ART_REFERENCE_WIDTH;
  return `(min-width: 1024px) ${Math.min(60, Math.round(31 * k))}vw, ${Math.min(100, Math.round(78 * k))}vw`;
}
