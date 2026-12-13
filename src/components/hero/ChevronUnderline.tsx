"use client";

import { useId } from "react";
import { m, type Variants } from "framer-motion";

/**
 * The flourish on every chapter's eyebrow, from the client's drawing: a red line that
 * fades in under the words, kicks up at the end and runs into three chevrons.
 * Sized in em, so it follows the type. Place it inside a `relative` box that
 * wraps the words (with leading-none): the line spans the box whatever its
 * width, the chevrons hang off its right edge.
 */
export function ChevronUnderline({ variants }: { variants: Variants }) {
  const id = useId().replace(/[^\w-]/g, "");
  const fade = `fade-${id}`;
  const kick = `kick-${id}`;

  return (
    <m.span
      aria-hidden
      variants={variants}
      className="pointer-events-none absolute left-0 -right-[3.786em] top-[0.123em] block h-[1.643em] text-fight"
    >
      {/* The line: thin and clear on the left, full by the last letters. */}
      <svg viewBox="0 0 100 46" preserveAspectRatio="none" className="absolute left-0 top-0 h-full w-[calc(100%-3.786em)]">
        <defs>
          <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="100" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.25" stopColor="currentColor" stopOpacity="0.2" />
            <stop offset="0.38" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="0.63" stopColor="currentColor" stopOpacity="0.92" />
            <stop offset="0.75" stopColor="currentColor" />
          </linearGradient>
        </defs>
        <path fill={`url(#${fade})`} d="M10 40.2 100 38.3V43.2L10 41.8Z" />
      </svg>
      <svg viewBox="0 0 106 46" fill="currentColor" className="absolute right-0 top-0 h-full w-[3.786em] overflow-visible">
        <defs>
          <linearGradient id={kick} gradientUnits="userSpaceOnUse" x1="13" y1="38" x2="27" y2="20">
            <stop offset="0" stopColor="currentColor" />
            <stop offset="0.6" stopColor="currentColor" stopOpacity="0.8" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path fill={`url(#${kick})`} d="M-1 38.3H11.3L28 19.5 13.2 43.2H-1Z" />
        {[0, 24.1, 48.2].map((x) => (
          <path key={x} transform={`translate(${x} 0)`} d="M27.7 3H41.3L53.3 18 40.7 34H26.7L39.2 18Z" />
        ))}
      </svg>
    </m.span>
  );
}
