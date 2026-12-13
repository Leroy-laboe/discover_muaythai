import type { HeroImage, HeroLayout } from "@/types/hero";

export type HeroFrame = NonNullable<HeroImage["frame"]>;

/** Desktop framing for a slide's photograph (see HeroImage.frame). */
export const frameOf = (image: HeroImage): HeroFrame => image.frame ?? "full";

/**
 * CSS variables for the natural frame (hero-frame-split in globals.css), shared
 * by the photo and the layers that must match it box for box (the arcs).
 * --ar: the real photo's aspect, which sizes the frame · --ext-x / --ext-y: how
 * much wider / taller the whole picture is than the real photo (a left
 * extension, or the desktop version's extra room on the left and top).
 */
export function frameVars(image: HeroImage): React.CSSProperties {
  const realWidth = image.width - (image.extendedLeft ?? 0);
  const d = image.desktop;
  return {
    "--ar": realWidth / image.height,
    "--ext-x": (d ? d.width : image.width) / realWidth,
    "--ext-y": (d ? d.height : image.height) / image.height,
  } as React.CSSProperties;
}

/**
 * The camera's transform-origin (HeroImage.motion.origin, in % of `src`)
 * moved to the same spot of the desktop version, so the push-in still heads
 * for the people.
 */
export function desktopOrigin(image: HeroImage, origin: string): string {
  const d = image.desktop;
  if (!d) return origin;
  const [ox = 50, oy = 50] = origin.split(/\s+/).map((v) => parseFloat(v));
  const x = ((d.left + (ox / 100) * image.width) / d.width) * 100;
  const y = ((d.top + (oy / 100) * image.height) / d.height) * 100;
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
}

export type CopySide = "left" | "right" | "center";

/** Where the copy sits on desktop; shading darkens that side of the photo. */
export function copySide(layout: HeroLayout): CopySide {
  if (layout === "split-right") return "right";
  if (layout === "centered") return "center";
  return "left";
}
