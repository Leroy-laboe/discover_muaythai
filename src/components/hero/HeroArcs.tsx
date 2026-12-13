"use client";

import { Fragment, useId } from "react";
import { m, useTransform, type MotionValue, type Variants } from "framer-motion";
import type { HeroArc, HeroImage } from "@/types/hero";
import { frameOf, frameVars } from "@/lib/heroFrame";
import { useHeroLife } from "./HeroLife";

interface HeroArcsProps {
  arcs: HeroArc[];
  image: HeroImage;
  /** Draw-on animation for each arc (static with reduced motion). */
  draw: Variants;
  flare: Variants;
}

type Pt = [number, number];

const bezier = (a: HeroArc, t: number): Pt => {
  const s = 1 - t;
  const k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  const pts = [a.from, a.c1, a.c2, a.to];
  return [
    pts.reduce((sum, p, i) => sum + p[0] * k[i], 0),
    pts.reduce((sum, p, i) => sum + p[1] * k[i], 0),
  ];
};

/** Point on the arc at a fraction of its horizontal run (the gradients run along x). */
function pointAtX(a: HeroArc, fraction: number): Pt {
  const x = a.from[0] + (a.to[0] - a.from[0]) * fraction;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if ((bezier(a, mid)[0] - x) * Math.sign(a.to[0] - a.from[0]) < 0) lo = mid;
    else hi = mid;
  }
  return bezier(a, (lo + hi) / 2);
}

const pathOf = (a: HeroArc) =>
  `M${a.from.join(" ")}C${a.c1.join(" ")} ${a.c2.join(" ")} ${a.to.join(" ")}`;

/** Gradient stops along the arc: faded ends, a white-hot highlight at `hot`. */
function stops(a: HeroArc, core: boolean) {
  const base = core ? "#ff8aa0" : "#ff2d55";
  const hot = core ? "#fff4f6" : "#ff8fa6";
  const h = a.hot;
  const list: [number, string, number][] = [
    [0, base, 0],
    [Math.min(0.16, h * 0.6), base, 0.85],
    [Math.max(0, h - 0.1), base, 1],
    [h, hot, 1],
    [Math.min(1, h + 0.12), base, 1],
  ];
  if (a.fade === "both") list.push([0.62, base, 0.55], [0.86, base, 0]);
  else list.push([1, base, 1]);
  return list.map(([offset, color, opacity], i) => (
    <stop key={i} offset={offset} stopColor={color} stopOpacity={opacity} />
  ));
}

/** SVG equivalent of the photo's CSS object-position (0% / 50% / 100% per axis). */
function sliceAlign(position: string): string {
  const [x = 50, y = 50] = position.split(/\s+/).map((v) => parseFloat(v));
  const pick = (v: number) => (v < 25 ? "Min" : v > 75 ? "Max" : "Mid");
  return `x${pick(x)}Y${pick(y)} slice`;
}

/**
 * Glowing neon arcs orbiting the group (chapter 01's neon design). The layer
 * shares the photo's box and the arcs are drawn in the photo's own pixel space,
 * so they keep their place around the people at every desktop size: a natural
 * frame is matched box for box, a full-bleed photo by cropping the drawing the
 * way object-fit: cover crops the photo. They sit above the photo, under the copy.
 */
export function HeroArcs({ arcs, image, draw, flare }: HeroArcsProps) {
  const { x, y } = useArcDrift();
  const full = frameOf(image) === "full";
  // A desktop version (HeroImage.desktop) has extra room left and above: shift
  // the drawing's origin so the arcs keep `src`'s pixels.
  const d = image.desktop;
  const viewBox = d
    ? `${-d.left} ${-d.top} ${d.width} ${d.height}`
    : `0 0 ${image.width} ${image.height}`;

  return (
    <div
      aria-hidden
      className={`pointer-events-none z-[3] hidden lg:block ${full ? "hero-frame-cover" : "hero-frame-split lg:right-0"}`}
      style={frameVars(image)}
    >
      <ArcDrawing
        arcs={arcs}
        viewBox={viewBox}
        preserveAspectRatio={full ? sliceAlign(image.focal.desktop) : undefined}
        draw={draw}
        flare={flare}
        style={{ x, y }}
      />
    </div>
  );
}

/** The arcs are a nearer layer than the photo: they drift slightly with the pointer. */
function useArcDrift(): { x: MotionValue<number>; y: MotionValue<number> } {
  const { px, py } = useHeroLife();
  const x = useTransform(px, (v) => v * 6);
  const y = useTransform(py, (v) => v * 4);
  return { x, y };
}

/**
 * The arcs themselves, filling their box: a wide soft glow, a tighter glow, a
 * hot core and a white-hot highlight on each, drawn on as the slide opens.
 */
function ArcDrawing({
  arcs,
  viewBox,
  preserveAspectRatio,
  draw,
  flare,
  style,
}: {
  arcs: HeroArc[];
  viewBox: string;
  preserveAspectRatio?: string;
  draw: Variants;
  flare: Variants;
  style?: { x: MotionValue<number>; y: MotionValue<number> };
}) {
  // Unique ids: two slides can be on screen at once during a transition.
  const id = `arc${useId().replace(/[^\w-]/g, "")}`;

  return (
    <m.svg
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      overflow="visible"
      className="absolute inset-0 size-full"
      style={style}
    >
      <defs>
        <filter id={`${id}-blur-wide`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={`${id}-blur`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <radialGradient id={`${id}-flare`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#ffc2d0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff2d55" stopOpacity="0" />
        </radialGradient>
        {arcs.map((a, i) => (
          <Fragment key={i}>
            <linearGradient
              id={`${id}-${i}`}
              gradientUnits="userSpaceOnUse"
              x1={a.from[0]}
              y1="0"
              x2={a.to[0]}
              y2="0"
            >
              {stops(a, false)}
            </linearGradient>
            <linearGradient
              id={`${id}-core-${i}`}
              gradientUnits="userSpaceOnUse"
              x1={a.from[0]}
              y1="0"
              x2={a.to[0]}
              y2="0"
            >
              {stops(a, true)}
            </linearGradient>
          </Fragment>
        ))}
      </defs>

      {arcs.map((a, i) => {
        const d = pathOf(a);
        const [hx, hy] = pointAtX(a, a.hot);
        const [ax, ay] = pointAtX(a, Math.max(0, a.hot - 0.02));
        const [bx, by] = pointAtX(a, Math.min(1, a.hot + 0.02));
        const tilt = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        return (
          <g key={i} fill="none" strokeLinecap="round">
            <g opacity={0.5}>
              <m.path
                d={d}
                variants={draw}
                stroke={`url(#${id}-${i})`}
                strokeWidth={16}
                filter={`url(#${id}-blur-wide)`}
              />
            </g>
            <m.path
              d={d}
              variants={draw}
              stroke={`url(#${id}-${i})`}
              strokeWidth={5}
              filter={`url(#${id}-blur)`}
            />
            <m.path
              d={d}
              variants={draw}
              stroke={`url(#${id}-core-${i})`}
              strokeWidth={2.2}
            />
            {/* White-hot highlight, stretched along the arc. */}
            <g transform={`rotate(${tilt.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)})`}>
              <m.ellipse
                variants={flare}
                cx={hx.toFixed(1)}
                cy={hy.toFixed(1)}
                rx={70}
                ry={22}
                fill={`url(#${id}-flare)`}
              />
            </g>
          </g>
        );
      })}
    </m.svg>
  );
}
