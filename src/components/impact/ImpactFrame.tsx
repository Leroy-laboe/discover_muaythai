"use client";

import Image from "next/image";
import { m, useTransform, type MotionValue } from "framer-motion";
import { impact } from "@/data/impact";

/*
 * The framed photo from the client's upgraded mockup (its box x 440-1160,
 * y 20-885, 720×865): the picture, its red outline and the brush strokes over
 * its foot, cut out by scripts/extract-impact-art.py. Under it, the frame's
 * silhouette in red (red.webp), just inside the outline: the slash it opens out
 * of, hidden once it is open.
 */
/**
 * A slash along the frame's lean, reaching `w`% of the box to each side: a
 * sliver at first, the whole frame at OPEN.
 */
const slash = (w: number) =>
  `polygon(${68 - w}% -2%, ${68 + w}% -2%, ${32 + w}% 102%, ${32 - w}% 102%)`;
const OPEN = 46;

const span = (v: number, from: number, to: number) => Math.min(Math.max((v - from) / (to - from), 0), 1);
const easeOut = (v: number) => 1 - (1 - v) ** 3;

/**
 * The leaning photo. As `open` goes 0 → 1 a red slash cuts in and widens, the
 * photo opens inside it, rising into place and settling from a close-up. Scrubbed
 * with the scroll, so it opens and closes under the visitor's hand.
 */
export function ImpactFrame({ open }: { open: MotionValue<number> }) {
  const red = useTransform(open, (v) => slash(OPEN * easeOut(span(v, 0.02, 0.72))));
  const photo = useTransform(open, (v) => slash(OPEN * easeOut(span(v, 0.16, 0.9))));
  const y = useTransform(open, (v) => `${18 * (1 - easeOut(span(v, 0, 1)))}%`);
  const scale = useTransform(open, (v) => 1.14 - 0.14 * easeOut(span(v, 0, 1)));

  return (
    <m.div className="relative aspect-[720/865] will-change-transform" style={{ y, scale }}>
      <m.div aria-hidden className="absolute inset-0" style={{ clipPath: red }}>
        <Image src={impact.photo.red} alt="" fill sizes="(width >= 64rem) min(41vw, 81svh), 92vw" />
      </m.div>

      <m.div className="absolute inset-0" style={{ clipPath: photo }}>
        <Image
          src={impact.photo.src}
          alt={impact.photo.alt}
          fill
          quality={90}
          sizes="(width >= 64rem) min(41vw, 81svh), 92vw"
          className="will-change-transform"
        />
      </m.div>
    </m.div>
  );
}
