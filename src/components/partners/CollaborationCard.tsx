"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { partnerById, type Collaboration } from "@/data/partners";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { PartnerLogo } from "./PartnerLogo";

const settle = { duration: 0.9, ease: easeStrike };

const cardIn: Variants = composited({
  enter: { opacity: 0, y: 44 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1, staggerChildren: 0.07, delayChildren: 0.15 } },
});
const photoIn: Variants = composited({
  enter: { scale: 1.14 },
  center: { scale: 1, transition: { ...settle, duration: 1.3 } },
});
const pillIn: Variants = composited({
  enter: { opacity: 0, scale: 0.7 },
  center: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 380, damping: 22 } },
});

/** The logos are drawn this much smaller on the cards than in the strip (as in the mockup). */
const CARD_LOGO = 0.74;

/**
 * A collaboration: its photo on the left, then the partner's logo, what kind
 * of work it is and a line about it, and an arrow. The whole card is the link.
 */
export function CollaborationCard({ item }: { item: Collaboration }) {
  const partner = partnerById[item.partner];

  return (
    <m.article
      variants={cardIn}
      className="glass-host group/collab relative flex h-full rounded-2xl bg-white shadow-[0_10px_26px_-12px_rgb(40_16_20/0.22)] transition-[translate,box-shadow] duration-300 ease-strike hover:-translate-y-1 hover:shadow-[0_18px_34px_-14px_rgb(40_16_20/0.3)] lg:rounded-[calc(var(--u)*24)] lg:shadow-[0_calc(var(--u)*8)_calc(var(--u)*24)_calc(var(--u)*-6)_rgb(40_16_20/0.16)]"
    >
      <span aria-hidden className="relative block min-h-[9rem] w-[40%] shrink-0 overflow-hidden rounded-l-2xl lg:min-h-0 lg:w-[calc(var(--u)*272)] lg:rounded-l-[calc(var(--u)*24)]">
        <m.span variants={photoIn} className="absolute inset-0 block will-change-transform">
          <Image
            src={item.photo.src}
            alt=""
            fill
            sizes="(width >= 64rem) 17vw, 40vw"
            className="object-cover transition-transform duration-700 ease-strike group-hover/collab:scale-105"
            style={{ objectPosition: item.photo.focus }}
          />
        </m.span>
      </span>

      <div className="min-w-0 flex-1 py-4 pl-4 pr-12 lg:py-0 lg:pl-[calc(var(--u)*33)] lg:pr-[calc(var(--u)*8)] lg:pt-[calc(var(--u)*5.5)]">
        <m.div variants={copyItem} custom={-1} className="flex h-9 items-center lg:ml-[calc(var(--u)*3)] lg:h-[calc(var(--u)*61)]">
          <PartnerLogo
            partner={partner}
            sizes="(width >= 64rem) 11vw, 30vw"
            className="text-[length:calc(var(--lh)*0.38px)] sm:text-[length:calc(var(--lh)*0.5px)] lg:text-[length:calc(var(--u)*var(--lh)*var(--card-logo))]"
            style={{ "--lh": partner.logo.height, "--card-logo": CARD_LOGO } as CSSProperties}
          />
        </m.div>
        <m.p
          variants={pillIn}
          className="mt-2 inline-flex h-7 origin-left items-center whitespace-nowrap rounded-full bg-[#ec0a19] px-3 text-[0.8125rem] font-medium text-white lg:mt-[calc(var(--u)*11.5)] lg:h-[calc(var(--u)*29)] lg:px-[calc(var(--u)*13)] lg:text-[max(0.6875rem,calc(var(--u)*15.5))] lg:tracking-[-0.005em]"
        >
          {item.tag}
        </m.p>
        <m.p
          variants={copyItem}
          custom={-1}
          className="mt-2 text-[0.9375rem] leading-snug text-[#141518] lg:mt-[calc(var(--u)*7.5)] lg:whitespace-pre lg:text-[max(0.75rem,calc(var(--u)*17.3))] lg:leading-[calc(var(--u)*20.2)] lg:tracking-[-0.012em]"
        >
          {item.description}
        </m.p>
      </div>

      <m.span
        aria-hidden
        variants={copyItem}
        custom={-1}
        className="btn btn-icon absolute bottom-3 right-3 size-9 lg:bottom-[calc(var(--u)*6.5)] lg:right-[calc(var(--u)*17)] lg:size-[calc(var(--u)*39)]"
      >
        <ArrowRight strokeWidth={1.9} className="size-[52%] transition-transform duration-300 ease-strike group-hover/collab:translate-x-0.5" />
      </m.span>

      <Link
        href={item.href}
        aria-label={`${partner.name}: ${item.tag}`}
        className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-offset-4"
      />
    </m.article>
  );
}
