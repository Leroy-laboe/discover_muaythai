"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Region } from "@/data/reach";
import { easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";

const settle = { duration: 0.8, ease: easeStrike };

/** The pointer draws in from the card's edge, round the pin and back… */
const pointerIn: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: { pathLength: 1, opacity: 1, transition: { pathLength: settle, opacity: { duration: 0.15 } } },
};
/** …and the card opens there. */
const cardIn: Variants = composited({
  enter: { opacity: 0, scale: 0.9, y: 14 },
  center: { opacity: 1, scale: 1, y: 0, transition: { ...settle, delay: 0.3 } },
});
const photoIn: Variants = composited({
  enter: { scale: 1.18 },
  center: { scale: 1, transition: { ...settle, duration: 1.4, delay: 0.3 } },
});

/*
 * A region on the map: a callout card (desktop: where the mockup has it,
 * mockup px from data/reach.ts) and the pointer from its pin. Phones: the
 * cards are listed under the map, without pointers.
 */
export function RegionCard({ region }: { region: Region }) {
  const [x, y, w, h] = region.card;
  const [px, py] = region.pin;
  const [[ax, ay], [bx, by]] = region.pointer;
  const [lead, rest] = region.summary.split("\n");
  const place = { "--x": x, "--y": y, "--w": w, "--h": h, "--depth": region.photoDepth } as CSSProperties;

  return (
    <>
      <svg aria-hidden viewBox="0 0 1672 941" className="pointer-events-none absolute inset-0 hidden size-full overflow-visible lg:block">
        <m.path
          d={`M${ax} ${ay}L${px} ${py}L${bx} ${by}`}
          variants={pointerIn}
          fill="none"
          stroke="rgb(255 255 255 / 0.85)"
          strokeWidth={1.3}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <m.div variants={cardIn} style={place} className="origin-bottom lg:absolute lg:left-[calc(var(--u)*var(--x))] lg:top-[calc(var(--u)*var(--y))] lg:min-h-[calc(var(--u)*var(--h))] lg:w-[calc(var(--u)*var(--w))]">
        <Link
          href={region.href}
          className="group/region relative block h-full overflow-hidden lg:min-h-[inherit] lg:pb-[calc(var(--u)*12)] rounded-2xl border-[1.5px] border-[#ffd9e0]/90 bg-[#0d0e11]/92 text-white shadow-[0_0_14px_rgb(255_30_70/0.45),6px_8px_22px_-6px_rgb(255_20_60/0.4)] transition-[box-shadow,translate] duration-300 ease-strike hover:-translate-y-1 hover:shadow-[0_0_20px_rgb(255_30_70/0.7),6px_10px_28px_-6px_rgb(255_20_60/0.55)] lg:rounded-[calc(var(--u)*13)] lg:border-[max(1px,calc(var(--u)*1.5))]"
        >
          <span aria-hidden className="relative block h-28 overflow-hidden lg:h-[calc(var(--u)*var(--depth))]">
            <m.span variants={photoIn} className="absolute inset-0 block will-change-transform">
              <Image
                src={region.photo.src}
                alt=""
                fill
                sizes="(width >= 64rem) 16vw, 90vw"
                className="object-cover transition-transform duration-700 ease-strike group-hover/region:scale-105"
              />
            </m.span>
            <span className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(transparent,#0d0e11)]" />
          </span>
          <span className="block px-5 pb-4 pr-14 pt-1 lg:-mt-[calc(var(--u)*2)] lg:px-[calc(var(--u)*25)] lg:pb-0 lg:pt-0">
            <span className="block font-heading text-[1.5rem] font-extrabold italic leading-none tracking-[-0.015em] lg:text-[calc(var(--u)*24.5)] lg:leading-[calc(var(--u)*26)]">
              {region.name}
            </span>
            <span className="mt-1.5 block text-[0.9375rem] leading-snug text-white/90 lg:mt-[calc(var(--u)*3)] lg:whitespace-nowrap lg:text-[max(0.625rem,calc(var(--u)*15.8))] lg:leading-[calc(var(--u)*20)]">
              {lead} <br className="hidden lg:block" />
              {rest}
            </span>
          </span>
          <span
            aria-hidden
            className="btn btn-icon absolute bottom-5 right-4 size-9 lg:bottom-auto lg:right-[calc(var(--u)*15)] lg:top-[calc(var(--u)*(var(--depth)+15))] lg:size-[calc(var(--u)*33)]"
          >
            <ArrowRight strokeWidth={2} className="size-4 transition-transform duration-300 group-hover/region:translate-x-px lg:size-[calc(var(--u)*16)]" />
          </span>
        </Link>
      </m.div>
    </>
  );
}
