"use client";

import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { LineIcon } from "@/components/ui/LineIcon";
import type { Programme } from "@/data/programmes";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";

const settle = { duration: 0.9, ease: easeStrike };

/** The card is dealt in from the right. */
const cardIn: Variants = composited({
  enter: { opacity: 0, x: 110, y: 26 },
  center: { opacity: 1, x: 0, y: 0, transition: { ...settle, duration: 1.05 } },
});
const photoZoom: Variants = composited({
  enter: { scale: 1.22 },
  center: { scale: 1, transition: { ...settle, duration: 1.5 } },
});
const tileIn: Variants = composited({
  enter: { scale: 0.4, opacity: 0, rotate: -18 },
  center: { scale: 1, opacity: 1, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 17, delay: 0.25 } },
});
const strokeIn: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: {
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { ...settle, delay: 0.45 }, opacity: { duration: 0.1, delay: 0.45 } },
  },
};
const arrowIn: Variants = composited({
  enter: { opacity: 0, scale: 0.6 },
  center: { opacity: 1, scale: 1, transition: { ...settle, delay: 0.55 } },
});

/** Upright again inside the leaning card (each line keeps to the card's slant). */
const UPRIGHT = "skew-x-[6.5deg]";
const swap = "duration-700 ease-strike motion-reduce:transition-none";
// The card and its photo have their own layers (will-change): painted once and
// moved as they come in, not repainted every frame (the shadows, the photo).

interface ProgrammeCardProps {
  programme: Programme;
  /** The highlighted card: wider and taller on desktop, tinted red, glowing. */
  active: boolean;
  /** The mouse moving over the card (not the page scrolling it under a still mouse). */
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerLeave: () => void;
  onFocus: () => void;
}

/*
 * Desktop sizes are mockup px (calc(var(--u)*N)) of a resting card, 369×492;
 * the highlighted one is 446×535 and its copy 8.5% larger. Positions inside
 * are measured from the card's slanted left edge.
 */
export function ProgrammeCard({ programme, active, onPointerMove, onPointerLeave, onFocus }: ProgrammeCardProps) {
  const [lead, rest] = programme.title.split("\n");

  return (
    <m.div variants={cardIn} className="h-full will-change-transform">
      <Link
        href={programme.href}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onFocus={onFocus}
        aria-current={active ? "true" : undefined}
        className={`group/card relative block h-[26rem] -skew-x-[6.5deg] overflow-hidden rounded-[1.5rem] bg-[#16171a] text-white outline-none transition-[height,margin,box-shadow] focus-visible:ring-4 focus-visible:ring-[#e8132b]/50 lg:rounded-[calc(var(--u)*26)] ${swap} ${
          active
            ? "shadow-[0_0_0_1px_rgb(255_45_85/0.55),0_0_28px_rgb(255_30_70/0.5),0_24px_44px_-16px_rgb(190_0_30/0.55)] lg:-mt-[calc(var(--u)*30)] lg:h-[calc(var(--u)*535)]"
            : "shadow-[0_18px_34px_-16px_rgb(20_10_12/0.5)] lg:h-[calc(var(--u)*492)]"
        }`}
      >
        {/* The photo, upright, a little wider than the card so it fills the slant. */}
        <span aria-hidden className={`absolute -inset-x-[1.75rem] inset-y-0 block lg:-inset-x-[calc(var(--u)*32)] ${UPRIGHT}`}>
          <m.span variants={photoZoom} className="absolute inset-0 block will-change-transform">
            <Image
              src={programme.photo.src}
              alt=""
              fill
              sizes="(width >= 64rem) 31vw, 24rem"
              className="object-cover transition-transform duration-700 ease-strike group-hover/card:scale-[1.05]"
            />
          </m.span>
        </span>
        <span
          aria-hidden
          className={`absolute inset-0 bg-[linear-gradient(180deg,rgb(120_0_18/0.1),transparent_28%,transparent_44%,rgb(140_0_22/0.42)_68%,rgb(100_0_16/0.78))] transition-opacity ${swap} ${active ? "opacity-100" : "opacity-0"}`}
        />
        <span
          aria-hidden
          className={`absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_2px_#ff2350,inset_0_0_22px_rgb(255_35_80/0.5)] transition-opacity ${swap} ${active ? "opacity-100" : "opacity-0"}`}
        />

        {/* The copy, from the foot of the card. */}
        <span
          className={`absolute inset-0 flex flex-col justify-end p-6 pb-7 pr-[4.75rem] lg:inset-x-0 lg:top-auto lg:block lg:h-[calc(var(--u)*492)] lg:origin-bottom-left lg:p-0 lg:transition-[scale] ${swap} ${
            active ? "lg:scale-[1.085]" : ""
          }`}
        >
          <span className={`block size-14 lg:absolute lg:left-[calc(var(--u)*34)] lg:top-[calc(var(--u)*250)] lg:h-[calc(var(--u)*61)] lg:w-[calc(var(--u)*66)] ${UPRIGHT}`}>
            <m.span
              variants={tileIn}
              className="flex size-full items-center justify-center rounded-xl bg-[linear-gradient(150deg,#f0213a,#c20c22)] shadow-[0_8px_18px_-6px_rgb(200_10_30/0.65),inset_0_1px_0_rgb(255_255_255/0.18)] lg:rounded-[calc(var(--u)*11)]"
            >
              <LineIcon name={programme.icon} variants={strokeIn} className="size-8 lg:size-[calc(var(--u)*38)] [&_path]:[stroke-width:2.6]" />
            </m.span>
          </span>

          <m.span
            variants={copyItem}
            custom={1}
            className="mt-4 block font-heading text-[1.625rem] font-extrabold italic leading-[1.02] tracking-[-0.02em] lg:absolute lg:left-[calc(var(--u)*35)] lg:top-[calc(var(--u)*321)] lg:mt-0 lg:text-[calc(var(--u)*28.5)] lg:leading-[calc(var(--u)*30.5)]"
          >
            <span className={`block whitespace-nowrap ${UPRIGHT}`}>{lead}</span>
            <span className={`block whitespace-nowrap ${UPRIGHT}`}>{rest}</span>
          </m.span>

          <m.span
            variants={copyItem}
            custom={1}
            className="mt-3 block text-[0.9375rem] leading-snug text-white/90 lg:absolute lg:left-[calc(var(--u)*35)] lg:top-[calc(var(--u)*399)] lg:mt-0 lg:text-[calc(var(--u)*16.6)] lg:leading-[calc(var(--u)*22)]"
          >
            {/* Phones: wrapped to fit, upright as a block. Desktop: the mockup's lines, each upright. */}
            <span className="block max-lg:skew-x-[6.5deg]">
              {programme.summary.split("\n").map((line) => (
                <span key={line} className="lg:block lg:skew-x-[6.5deg] lg:whitespace-nowrap">
                  {line}{" "}
                </span>
              ))}
            </span>
          </m.span>
        </span>

        {/* The arrow: the card's own corner, so it stays there as the card grows. */}
        <span
          aria-hidden
          className={`absolute bottom-6 right-6 block transition-[translate,scale] lg:bottom-[calc(var(--u)*31)] lg:right-[calc(var(--u)*25)] ${swap} ${
            active ? "lg:-translate-x-[calc(var(--u)*14.5)] lg:-translate-y-[calc(var(--u)*7)] lg:scale-[1.12]" : ""
          }`}
        >
          <m.span variants={arrowIn} className="block">
            <span
              className={`btn btn-icon size-11 lg:size-[calc(var(--u)*44)] ${UPRIGHT}`}
            >
              <ArrowRight
                strokeWidth={2.5}
                className="size-5 transition-transform duration-300 ease-strike group-hover/card:translate-x-0.5 lg:size-[calc(var(--u)*22)]"
              />
            </span>
          </m.span>
        </span>
      </Link>
    </m.div>
  );
}
