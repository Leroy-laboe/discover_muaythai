"use client";

import { m } from "framer-motion";
import {
  WIPE_DURATION,
  easeWipe,
  wipeBand,
  wipeFrom,
  wipeTo,
  type Direction,
} from "@/lib/animations";

const transition = { duration: WIPE_DURATION, ease: easeWipe };

/**
 * The red strike that rides the leading edge of a slide wipe: a crisp brand-red
 * line over a soft glow. Mounted once per slide change (keyed by step); it ends
 * off-screen.
 */
export function HeroStrike({ direction }: { direction: Direction }) {
  const from = wipeFrom(direction);
  const to = wipeTo(direction);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[15]">
      <div className="absolute inset-0 opacity-60 blur-[10px]">
        <m.div
          className="absolute inset-0 bg-brand"
          initial={{ clipPath: wipeBand(from, 3.2) }}
          animate={{ clipPath: wipeBand(to, 3.2) }}
          transition={transition}
        />
      </div>
      <m.div
        className="absolute inset-0 bg-brand"
        initial={{ clipPath: wipeBand(from, 0.7) }}
        animate={{ clipPath: wipeBand(to, 0.7) }}
        transition={transition}
      />
    </div>
  );
}
