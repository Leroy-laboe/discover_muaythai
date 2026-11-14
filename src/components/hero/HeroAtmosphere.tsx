"use client";

import { m, useTransform, type Variants } from "framer-motion";
import type { HeroOverlay } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import { useHeroLife } from "./HeroLife";

/** Map a % position in the hero to the glow's oversized (-6% inset) box. */
const inBox = (p: string) => `${((parseFloat(p) + 6) / 112) * 100}%`;

interface HeroAtmosphereProps {
  overlay: HeroOverlay;
  variants: Variants;
  direction: Direction;
  /** Rendered beneath the photograph (texture) or above it (glow, grain). */
  layer: "under" | "over";
}

/**
 * Atmosphere for the dark copy side: red dry-brush grunge along the edge
 * (under the photo), a smoky red glow and film grain (over everything).
 * No blur and no photo duplication — the photograph itself stays untouched.
 */
export function HeroAtmosphere({
  overlay,
  variants,
  direction,
  layer,
}: HeroAtmosphereProps) {
  const { texture, glow, grain } = overlay;
  const { px, py } = useHeroLife();
  // Light follows the pointer a little.
  const glowX = useTransform(px, (v) => v * 28);
  const glowY = useTransform(py, (v) => v * 18);

  if (layer === "under") {
    if (!texture) return null;
    const left = texture.side === "left";
    return (
      <m.div
        aria-hidden
        variants={variants}
        custom={direction}
        // Phones: beneath the photo band. Desktop: above the photo's dark extension.
        className={`pointer-events-none absolute inset-0 z-0 overflow-hidden lg:z-[2] ${left ? "grunge-mask-left" : "grunge-mask-right"}`}
        style={{ opacity: texture.opacity }}
      >
        {/* Oversized + rotated so the drag marks run on a diagonal, like a brush sweep. */}
        <div
          className={`grunge hero-deferred absolute -inset-y-[15%] w-[70%] ${left ? "-left-[12%] origin-left -rotate-[16deg]" : "-right-[12%] origin-right rotate-[16deg] -scale-x-100"}`}
        />
      </m.div>
    );
  }

  return (
    <>
      {glow && (
        <m.div
          aria-hidden
          variants={variants}
          custom={direction}
          className="pointer-events-none absolute inset-0 z-[3]"
        >
          {/* Oversized so the glow can drift with the pointer without showing an edge. */}
          <m.div
            className="absolute -inset-[6%]"
            style={{ x: glowX, y: glowY }}
          >
            <div
              className="hero-life hero-breathe absolute inset-0"
              style={{
                transformOrigin: `${inBox(glow.x)} ${inBox(glow.y)}`,
                background: `radial-gradient(${glow.size} ${glow.size} at ${inBox(glow.x)} ${inBox(glow.y)}, rgb(215 25 45 / ${glow.opacity}) 0%, rgb(215 25 45 / ${glow.opacity * 0.35}) 35%, transparent 66%)`,
              }}
            />
          </m.div>
        </m.div>
      )}
      {grain && (
        <div
          aria-hidden
          className="hero-deferred pointer-events-none absolute inset-0 z-[4] overflow-hidden opacity-[0.16] mix-blend-overlay"
        >
          <div className="hero-grain-texture hero-grain-live hero-life absolute -inset-[10%]" />
        </div>
      )}
    </>
  );
}
