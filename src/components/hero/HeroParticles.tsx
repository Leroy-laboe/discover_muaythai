"use client";

import { m, useTransform } from "framer-motion";
import { useHeroLife, usePageReady } from "./HeroLife";

interface Particle {
  left: number;
  /** Rendered box size (px); the visible dot is about a third of it, the rest is its soft glow. */
  size: number;
  duration: number;
  delay: number;
  /** Lean of the drift path, in degrees (a static rotation; the animation itself only moves up). */
  lean: number;
  alpha: number;
  ember: boolean;
  bokeh: boolean;
}

/** Deterministic PRNG (mulberry32): identical particles on server and client. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 18 on desktop; phones show the first 9 (see .hero-particle-slot in globals.css). */
const PARTICLES: Particle[] = (() => {
  const rand = seeded(1987);
  return Array.from({ length: 18 }, (_, i) => {
    const bokeh = i % 6 === 0; // a few large, soft, out-of-focus motes for depth
    const dot = bokeh ? 5 + rand() * 4 : 1.6 + rand() * 2.2;
    return {
      left: rand() * 100,
      size: Math.round(dot * (bokeh ? 1.6 : 3)),
      duration: 11 + rand() * 12,
      delay: rand() * 22,
      lean: (rand() - 0.5) * 7,
      alpha: bokeh ? 0.16 + rand() * 0.1 : 0.35 + rand() * 0.4,
      ember: rand() < 0.35,
      bokeh,
    };
  });
})();

/** Soft dot drawn as a gradient: no blur filter or box-shadow to re-render every frame. */
function dotFill(p: Particle): string {
  const core = p.ember ? "236 45 62" : "255 240 226";
  return p.bokeh
    ? `radial-gradient(circle, rgb(${core}) 0%, rgb(${core} / 0.55) 40%, transparent 70%)`
    : `radial-gradient(circle, rgb(${core}) 0%, rgb(${core}) 16%, rgb(${core} / 0.35) 34%, transparent 68%)`;
}

/**
 * Dust and embers drifting up through the light; sits between the photo and
 * the copy. Starts once the page has loaded (usePageReady).
 */
export function HeroParticles() {
  const { still, px, py } = useHeroLife();
  const ready = usePageReady();
  // Nearest layer: moves the most with the pointer.
  const x = useTransform(px, (v) => v * 22);
  const y = useTransform(py, (v) => v * 14);

  if (still || !ready) return null;

  return (
    <m.div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
      style={{ x, y }}
    >
      {PARTICLES.map((p, i) => (
        // Static slot: position, lean and strength. Only the inner dot animates
        // (transform + opacity with fixed keyframes), so it runs on the compositor.
        <span
          key={i}
          className="hero-particle-slot absolute"
          style={{
            left: `${p.left}%`,
            bottom: -p.size,
            width: p.size,
            height: p.size,
            opacity: p.alpha,
            transform: `rotate(${p.lean}deg)`,
            transformOrigin: "50% 100%",
          }}
        >
          <span
            className="hero-life hero-particle absolute inset-0"
            style={{
              background: dotFill(p),
              animationDuration: `${p.duration}s`,
              animationDelay: `-${p.delay}s`,
            }}
          />
        </span>
      ))}
    </m.div>
  );
}
