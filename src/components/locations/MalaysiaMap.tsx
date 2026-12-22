"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { m, type Variants } from "framer-motion";
import { locations, type MapTag } from "@/data/locations";
import { easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { MapPinMark, PlaceIcon } from "./PlaceIcon";

/*
 * The map of Malaysia: the dashed rings, the two glowing landmasses (cut from
 * the mockup) and the places, each a red pin on a white tag. Everything sits in
 * one box (the landmasses' bounds, in mockup px), placed in % of it, so phones
 * show the same map at their width. On desktop the box is placed on the stage.
 */

const { map } = locations;
const [BX, BY] = [722, 39];
const BW = map.borneo.box[0] + map.borneo.box[2] - BX;
const BH = map.borneo.box[1] + map.borneo.box[3] - BY;

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

const ringIn: Variants = composited({
  enter: { opacity: 0, scale: 0.7 },
  center: { opacity: 1, scale: 1, transition: { duration: 1.4, ease: easeStrike } },
});
const landIn: Variants = composited({
  enter: { opacity: 0, scale: 0.9, y: 24 },
  center: { opacity: 1, scale: 1, y: 0, transition: { duration: 1.2, ease: easeStrike } },
});
const tagIn: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.1, delayChildren: 0.25 } },
};
const pinIn: Variants = composited({
  enter: { opacity: 0, y: "-70%", scale: 0.6 },
  center: { opacity: 1, y: "0%", scale: 1, transition: { type: "spring", stiffness: 420, damping: 18 } },
});
const pillIn: Variants = composited({
  enter: { opacity: 0, x: -14 },
  center: { opacity: 1, x: 0, transition: { duration: 0.7, ease: easeStrike } },
});

export function MalaysiaMap() {
  return (
    <div
      role="img"
      aria-label={map.alt}
      className="relative mx-auto aspect-[876/425] w-full max-w-2xl lg:absolute lg:left-[calc(var(--u)*722)] lg:top-[calc(var(--u)*39)] lg:aspect-auto lg:h-[calc(var(--u)*425)] lg:w-[calc(var(--u)*876)] lg:max-w-none"
    >
      {/* The rings, from the inside out. */}
      {map.rings.r.map((r) => {
        const d = 2 * r;
        return (
          <m.div
            key={r}
            aria-hidden
            variants={ringIn}
            className="absolute aspect-square"
            style={{ left: pct(map.rings.cx - r - BX, BW), top: pct(map.rings.cy - r - BY, BH), width: pct(d, BW) }}
          >
            <svg viewBox="0 0 100 100" className="size-full overflow-visible">
              <circle
                cx="50"
                cy="50"
                r="50"
                fill="none"
                stroke="#e8435c"
                strokeOpacity="0.55"
                strokeWidth={(1.5 / d) * 100}
                strokeDasharray={`${(6 / d) * 100} ${(5.5 / d) * 100}`}
              />
            </svg>
          </m.div>
        );
      })}

      {[map.peninsula, map.borneo].map(({ src, box: [x, y, w, h] }) => (
        <m.div
          key={src}
          aria-hidden
          variants={landIn}
          className="absolute will-change-transform"
          style={{ left: pct(x - BX, BW), top: pct(y - BY, BH), width: pct(w, BW), height: pct(h, BH) }}
        >
          <Image src={src} alt="" fill sizes="(width >= 64rem) 33vw, 60vw" />
        </m.div>
      ))}

      {map.tags.map((tag) => (
        <Tag key={tag.name} tag={tag} />
      ))}
    </div>
  );
}

/** A place on the map: the pin, and its name on a white tag (sized to the mockup on desktop). */
function Tag({ tag }: { tag: MapTag }) {
  return (
    <m.div
      aria-hidden
      variants={tagIn}
      className="absolute left-[var(--pl)] top-[var(--pt)] lg:left-[var(--dl)] lg:top-[var(--dt)]"
      style={
        {
          "--pl": `${tag.phone.left}%`,
          "--pt": `${tag.phone.top}%`,
          "--dl": pct(tag.x - BX, BW),
          "--dt": pct(tag.y - BY, BH),
        } as CSSProperties
      }
    >
      <m.span
        variants={pillIn}
        className="flex h-7 items-center whitespace-nowrap rounded-full bg-white pl-7 pr-2.5 font-heading text-[0.75rem] font-extrabold italic tracking-[-0.03em] text-[#070708] shadow-[0_6px_16px_-6px_rgb(170_20_40/0.35)] sm:h-9 sm:pl-9 sm:text-sm lg:h-[calc(var(--u)*50)] lg:w-[var(--w)] lg:pl-[calc(var(--u)*48)] lg:pr-0 lg:text-[calc(var(--u)*22)] lg:tracking-[-0.055em] lg:shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_calc(var(--u)*-4)_rgb(170_20_40/0.3)]"
        style={{ "--w": `calc(var(--u) * ${tag.width})` } as CSSProperties}
      >
        {tag.icon === "gym" && <PlaceIcon icon="gym" className="mr-1 size-[1.15em] lg:mr-[calc(var(--u)*6)] lg:size-[calc(var(--u)*30)]" />}
        {tag.name}
      </m.span>
      <m.span variants={pinIn} className="absolute -top-1 left-0 block w-[1.4rem] sm:-top-1.5 sm:w-[1.8rem] lg:-top-[calc(var(--u)*7)] lg:w-[calc(var(--u)*40)]">
        <MapPinMark className="block h-auto w-full" />
      </m.span>
    </m.div>
  );
}
