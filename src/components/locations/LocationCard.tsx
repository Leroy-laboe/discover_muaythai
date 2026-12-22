"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Location } from "@/data/locations";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { PlaceIcon } from "./PlaceIcon";

const settle = { duration: 0.9, ease: easeStrike };

const cardIn: Variants = composited({
  enter: { opacity: 0, y: 48 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1, staggerChildren: 0.07, delayChildren: 0.18 } },
});
const photoIn: Variants = composited({
  enter: { scale: 1.16 },
  center: { scale: 1, transition: { ...settle, duration: 1.4 } },
});
const lipIn: Variants = composited({
  enter: { scaleX: 0.2, opacity: 0 },
  center: { scaleX: 1, opacity: 1, transition: { ...settle, duration: 1.1, delay: 0.25 } },
});

/**
 * A place DMT works: its photo, then its name, a line about the work there and
 * an arrow, on a white card with a glow of its own colour along its foot. The
 * whole card is the link.
 */
export function LocationCard({ place }: { place: Location }) {
  const [light, dark] = place.accent;

  return (
    <m.article
      variants={cardIn}
      className="glass-host group/place relative flex h-full flex-col"
      style={{ "--lip-a": light, "--lip-b": dark } as CSSProperties}
    >
      {/* The coloured lip along its foot, with its glow. */}
      <m.span
        aria-hidden
        variants={lipIn}
        className="absolute inset-x-[4%] -bottom-2 h-10 rounded-b-[1.25rem] bg-[linear-gradient(90deg,var(--lip-a),var(--lip-b))] shadow-[0_8px_18px_-6px_var(--lip-b)] lg:inset-x-[calc(var(--u)*6)] lg:-bottom-[calc(var(--u)*8.5)] lg:h-[calc(var(--u)*40)] lg:rounded-b-[calc(var(--u)*22)] lg:shadow-[0_calc(var(--u)*8)_calc(var(--u)*18)_calc(var(--u)*-6)_var(--lip-b)]"
      />
      <div className="relative flex h-full flex-col overflow-hidden rounded-[1.25rem] bg-white shadow-[0_14px_30px_-14px_rgb(120_20_40/0.3)] ring-1 ring-white transition-[translate,box-shadow] duration-300 ease-strike group-hover/place:-translate-y-1 group-hover/place:shadow-[0_22px_36px_-16px_rgb(120_20_40/0.38)] lg:rounded-[calc(var(--u)*20)] lg:shadow-[0_calc(var(--u)*12)_calc(var(--u)*28)_calc(var(--u)*-12)_rgb(140_20_40/0.28)]">
        <span aria-hidden className="relative block aspect-[300/146] shrink-0 overflow-hidden lg:aspect-auto lg:h-[calc(var(--u)*146)]">
          <m.span variants={photoIn} className="absolute inset-0 block will-change-transform">
            <Image
              src={place.photo.src}
              alt=""
              fill
              sizes="(width >= 64rem) 19vw, (width >= 40rem) 50vw, 100vw"
              className="object-cover transition-transform duration-700 ease-strike group-hover/place:scale-105"
            />
          </m.span>
        </span>

        <div className="relative flex-1 px-5 pb-6 pt-4 pr-16 lg:px-0 lg:pb-0 lg:pl-[calc(var(--u)*31)] lg:pr-[calc(var(--u)*50)] lg:pt-[calc(var(--u)*10)]">
          <m.h3
            variants={copyItem}
            custom={1}
            className="flex items-center gap-2 font-heading text-xl font-extrabold italic leading-none tracking-[-0.035em] text-[#0d0e10] lg:gap-[calc(var(--u)*8)] lg:text-[calc(var(--u)*23)] lg:tracking-[-0.05em]"
          >
            <PlaceIcon icon={place.icon} className={place.icon === "gym" ? "size-[1.2em] lg:size-[calc(var(--u)*30)]" : "h-[1.2em] w-[0.95em] lg:h-[calc(var(--u)*29)] lg:w-[calc(var(--u)*23)]"} />
            <span className={place.icon === "gym" ? "" : "lg:ml-[calc(var(--u)*6)]"}>{place.name}</span>
          </m.h3>
          <m.p
            variants={copyItem}
            custom={-1}
            className="mt-2 text-[0.9375rem] leading-snug text-[#17181b] lg:mt-[calc(var(--u)*3)] lg:whitespace-pre lg:text-[max(0.6875rem,calc(var(--u)*17.4))] lg:leading-[calc(var(--u)*21.3)] lg:tracking-[-0.012em]"
          >
            {place.description}
          </m.p>
        </div>

        <m.span
          aria-hidden
          variants={copyItem}
          custom={-1}
          className="btn btn-icon absolute bottom-5 right-4 size-10 lg:bottom-[calc(var(--u)*22)] lg:right-[calc(var(--u)*14)] lg:size-[calc(var(--u)*42)]"
        >
          <ArrowRight strokeWidth={1.9} className="size-[50%] transition-transform duration-300 ease-strike group-hover/place:translate-x-0.5" />
        </m.span>
      </div>

      <Link
        href={place.href}
        aria-label={`${place.name}: ${place.description.replace(/\n/g, " ")}`}
        className="absolute inset-0 z-10 rounded-[1.25rem] focus-visible:outline-offset-4 lg:rounded-[calc(var(--u)*20)]"
      />
    </m.article>
  );
}
