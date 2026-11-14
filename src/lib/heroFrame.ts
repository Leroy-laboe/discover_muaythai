import type { HeroImage, HeroLayout } from "@/types/hero";

export type HeroFrame = NonNullable<HeroImage["frame"]>;

/** Desktop framing for a slide's photograph (see HeroImage.frame). */
export const frameOf = (image: HeroImage): HeroFrame => image.frame ?? "full";

export type CopySide = "left" | "right" | "center";

/** Where the copy sits on desktop; shading darkens that side of the photo. */
export function copySide(layout: HeroLayout): CopySide {
  if (layout === "split-right") return "right";
  if (layout === "centered") return "center";
  return "left";
}
