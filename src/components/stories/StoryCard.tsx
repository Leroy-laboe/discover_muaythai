"use client";

import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { LineIcon } from "@/components/ui/LineIcon";
import type { StoryCard as StoryCardData } from "@/data/stories";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";

const settle = { duration: 0.9, ease: easeStrike };

/** The photo is uncovered from the right as it slides home, settling from a close-up. */
const photoIn: Variants = composited({
  enter: { clipPath: "inset(0% 0% 0% 100% round 9%)", x: 40 },
  center: { clipPath: "inset(0% 0% 0% 0% round 9%)", x: 0, transition: settle },
});
const photoZoom: Variants = composited({
  enter: { scale: 1.25 },
  center: { scale: 1, transition: { ...settle, duration: 1.3 } },
});
const strokeIn: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: {
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { ...settle, delay: 0.2 }, opacity: { duration: 0.1, delay: 0.2 } },
  },
};
const ruleIn: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { ...settle, duration: 1.2 } },
});
const arrowIn: Variants = composited({
  enter: { opacity: 0, x: -14 },
  center: { opacity: 1, x: 0, transition: { ...settle, delay: 0.3 } },
});

/*
 * Desktop placement inside the card, in mockup px (set per card in
 * StoriesSection): --px / --py the photo's corner, --pw / --ph its size, --cx
 * where the text starts, --rx where the rule above starts (none on the first).
 */

export function StoryCard({ card, first }: { card: StoryCardData; first: boolean }) {
  const [lead, rest] = card.title.split("\n");

  return (
    <div className="relative">
      {!first && (
        <m.span
          aria-hidden
          variants={ruleIn}
          className="absolute inset-x-0 top-0 block h-px origin-left bg-white/12 lg:left-[calc(var(--u)*var(--rx))]"
        />
      )}
      <Link
        href={card.href}
        className="group/card flex items-center gap-4 py-5 sm:gap-6 lg:block lg:h-[calc(var(--u)*197)] lg:py-0"
      >
        <m.span
          variants={photoIn}
          className="relative block aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-2xl sm:w-36 lg:absolute lg:left-[calc(var(--u)*var(--px))] lg:top-[calc(var(--u)*var(--py))] lg:aspect-auto lg:h-[calc(var(--u)*var(--ph))] lg:w-[calc(var(--u)*var(--pw))] lg:rounded-[calc(var(--u)*17)]"
        >
          <m.span variants={photoZoom} className="absolute inset-0 block">
            <Image
              src={card.photo.src}
              alt={card.photo.alt}
              fill
              sizes="(width >= 64rem) 13vw, 9rem"
              className="object-cover transition-transform duration-700 ease-strike group-hover/card:scale-[1.06]"
            />
          </m.span>
        </m.span>

        <span className="flex min-w-0 flex-1 items-center gap-3 lg:absolute lg:left-[calc(var(--u)*var(--cx))] lg:right-0 lg:top-[calc(var(--u)*var(--ty))] lg:gap-0">
          <span className="min-w-0 flex-1">
            <m.span variants={copyItem} custom={-1} className="flex items-center gap-2.5 lg:gap-[calc(var(--u)*17)]">
              <LineIcon name={card.icon} variants={strokeIn} className="size-6 shrink-0 text-[#f0203f] lg:size-[calc(var(--u)*38)]" />
              <span className="text-[0.75rem] font-medium uppercase leading-none tracking-[0.04em] text-white/90 lg:text-[max(0.6875rem,calc(var(--u)*16))] lg:tracking-[0.03em]">
                {card.category}
              </span>
            </m.span>
            <m.span
              variants={copyItem}
              custom={-1}
              className="mt-2 block font-heading text-[1.0625rem] font-bold italic leading-tight tracking-[-0.01em] transition-colors duration-300 group-hover/card:text-[#ff5a70] lg:ml-[calc(var(--u)*var(--tt))] lg:mt-[calc(var(--u)*12)] lg:text-[calc(var(--u)*25.5)] lg:leading-[calc(var(--u)*31)]"
            >
              {lead}
              <br className="hidden lg:block" /> {rest}
            </m.span>
          </span>
          <m.span variants={arrowIn} className="shrink-0 lg:-mr-[calc(var(--u)*6)] lg:translate-y-[calc(var(--u)*9)]">
            <ArrowRight
              aria-hidden
              strokeWidth={1.75}
              className="size-6 transition-transform duration-300 ease-strike group-hover/card:translate-x-1.5 lg:size-[calc(var(--u)*30)]"
            />
          </m.span>
        </span>
      </Link>
    </div>
  );
}
