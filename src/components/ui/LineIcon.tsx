"use client";

import { m, type Variants } from "framer-motion";
export type LineIconName = "work" | "education" | "people" | "trophy" | "gloves" | "van" | "pin" | "buildings";

/** Line icons after the mockups', as separate strokes: each can be drawn on as it arrives. */
const strokes: Record<LineIconName, string[]> = {
  work: [
    "M8 14h32a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z",
    "M16.5 14v-3.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3V14",
    "M4 24.5c5 2 10 2.8 16 3M44 24.5c-5 2-10 2.8-16 3",
    "M21.5 24.5h5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5Z",
  ],
  education: ["M24 8 45 18 24 28 3 18Z", "M10.5 22v12.5L24 41l13.5-6.5V22", "M44 19v16"],
  people: [
    "M24 6.5a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6Z",
    "M12.5 41.5V36a11.5 11.5 0 0 1 23 0v5.5Z",
    "M9 14a5.2 5.2 0 1 1 0 10.4A5.2 5.2 0 0 1 9 14Z",
    "M39 14a5.2 5.2 0 1 1 0 10.4A5.2 5.2 0 0 1 39 14Z",
    "M8.5 38.5h-6V35a7.5 7.5 0 0 1 9.5-7.2",
    "M39.5 38.5h6V35a7.5 7.5 0 0 0-9.5-7.2",
  ],
  trophy: [
    "M14 6.5h20V18a10 10 0 0 1-20 0Z",
    "M14 10.5H7.5V13a7.5 7.5 0 0 0 7.5 7.5M34 10.5h6.5V13a7.5 7.5 0 0 1-7.5 7.5",
    "M24 28v7M17 41.5h14M19.5 35h9",
  ],
  gloves: [
    "M9 30.5c-2.8-1.9-4.5-5-4.5-8.8C4.5 15.2 8.6 10 14.2 10S23 14.3 23 20.4v3.1c0 3.3-1.5 6-4 7.4V38H9Z",
    "M4.6 22.6c2.7-1.2 5.7-.5 7.4 2",
    "M9 33.5h10",
    "M39 30.5c2.8-1.9 4.5-5 4.5-8.8C43.5 15.2 39.4 10 33.8 10S25 14.3 25 20.4v3.1c0 3.3 1.5 6 4 7.4V38h10Z",
    "M43.4 22.6c-2.7-1.2-5.7-.5-7.4 2",
    "M39 33.5H29",
  ],
  pin: [
    "M24 37.5S13 27.6 13 19.5a11 11 0 0 1 22 0c0 8.1-11 18-11 18Z",
    "M24 15a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z",
    "M15.5 35.2C10.1 36.1 6.5 37.8 6.5 39.7c0 2.7 7.8 4.8 17.5 4.8s17.5-2.1 17.5-4.8c0-1.9-3.6-3.6-9-4.5",
  ],
  buildings: [
    "M7 43.5V12.5L23 6v37.5",
    "M23 43.5V17.5h18v26",
    "M3.5 43.5h41",
    "M12.5 15v2.5M17.5 15v2.5M12.5 22v2.5M17.5 22v2.5M12.5 29v2.5M17.5 29v2.5",
    "M28.5 23v2.5M35.5 23v2.5M28.5 30v2.5M35.5 30v2.5",
    "M12.5 43.5v-7h5v7M29.5 43.5v-6h5v6",
  ],
  van: [
    "M9.5 35H6.5a2.5 2.5 0 0 1-2.5-2.5V15a4 4 0 0 1 4-4h24.8a4 4 0 0 1 3.3 1.8L42 21.5a6 6 0 0 1 2 4.4v6.6a2.5 2.5 0 0 1-2.5 2.5h-3",
    "M18.5 35h11",
    "M9 17h7.5v6H9ZM21 17h8v6h-8ZM33.5 17l3.5 6",
    "M14 31a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM34 31a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z",
  ],
};

interface LineIconProps {
  name: LineIconName;
  /** Each stroke's, "enter" → "center". */
  variants: Variants;
  className?: string;
}

export function LineIcon({ name, variants, className }: LineIconProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {strokes[name].map((d) => (
        <m.path key={d} d={d} variants={variants} />
      ))}
    </svg>
  );
}
