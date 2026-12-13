"use client";

import Image from "next/image";
import { m, type Variants } from "framer-motion";
import type { HeroGalleryItem } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import { GALLERY_THUMB_SIZES, PHOTO_QUALITY } from "@/lib/heroImageSizes";

interface HeroGalleryProps {
  items: HeroGalleryItem[];
  active: number;
  onSelect: (index: number) => void;
}

const numbered = (i: number, item: HeroGalleryItem) =>
  `${String(i + 1).padStart(2, "0")} - ${item.label}`;

/** The chosen thumbnail: a hot-pink neon edge (chapter 03 mockup). */
const ACTIVE_RING = "shadow-[0_0_0_2px_#ff2d6f,0_0_16px_1px_rgb(255_45_111/0.7)]";

function Thumb({ item, className }: { item: HeroGalleryItem; className?: string }) {
  if (!item.image.src) return <span className={`hero-hatch ${className}`} />;
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <Image
        src={item.image.src}
        alt=""
        fill
        quality={PHOTO_QUALITY}
        sizes={GALLERY_THUMB_SIZES}
        className="object-cover"
        style={{ objectPosition: item.image.focal.mobile, filter: item.image.grade }}
      />
    </span>
  );
}

/**
 * Desktop: the glass panel in the bottom-right corner (chapter 03 mockup:
 * 803 × 198 px, 159 px from the right and 61 px from the bottom at 1672×941),
 * edged with the red neon. Each thumbnail shows its photo large.
 */
export function HeroGalleryPanel({
  items,
  active,
  onSelect,
  variants,
  direction,
}: HeroGalleryProps & { variants: Variants; direction: Direction }) {
  return (
    <m.div
      variants={variants}
      custom={direction}
      role="group"
      aria-label="Photos"
      className="absolute bottom-[calc(var(--u)*61)] right-[calc(var(--u)*159)] z-[12] hidden rounded-[calc(var(--u)*26)] lg:block"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-px -z-10 rounded-[inherit] opacity-60 blur-[6px]"
      >
        <span className="neon-ring neon-red absolute inset-0 [--neon-w:3px]" />
      </span>
      <ul className="flex gap-[calc(var(--u)*17.5)] rounded-[inherit] bg-[#0e0b11]/90 px-[calc(var(--u)*26)] pb-[calc(var(--u)*7)] pt-[calc(var(--u)*17)]">
        {items.map((item, i) => (
          <li key={item.label}>
            <button
              type="button"
              aria-pressed={i === active}
              onClick={() => onSelect(i)}
              className="group/thumb flex w-[calc(var(--u)*238)] flex-col items-center rounded-[calc(var(--u)*16)] focus-visible:outline-offset-4"
            >
              <Thumb
                item={item}
                className={`aspect-[238/128] w-full rounded-[calc(var(--u)*16)] transition-shadow duration-300 ${
                  i === active
                    ? ACTIVE_RING
                    : "shadow-[0_0_0_1px_rgb(255_255_255/0.22)] group-hover/thumb:shadow-[0_0_0_1px_rgb(255_255_255/0.55)]"
                }`}
              />
              <span className="mt-[calc(var(--u)*11)] whitespace-nowrap text-[max(0.75rem,calc(var(--u)*18.7))] font-medium leading-none text-white">
                {numbered(i, item)}
              </span>
              <span
                aria-hidden
                className={`mt-[calc(var(--u)*10)] block h-[calc(var(--u)*5)] w-[calc(var(--u)*78)] rounded-full bg-fight transition-opacity duration-300 ${
                  i === active ? "opacity-100" : "opacity-0"
                }`}
              />
            </button>
          </li>
        ))}
      </ul>
      <span
        aria-hidden
        className="neon-ring neon-red pointer-events-none absolute inset-0 rounded-[inherit] opacity-90 [--neon-w:1.5px]"
      />
    </m.div>
  );
}

/**
 * Phones/tablets: the same choice as small thumbnails over the photo band's
 * lower right, clear of the copy beneath.
 */
export function HeroGalleryStrip({ items, active, onSelect }: HeroGalleryProps) {
  return (
    <ul
      aria-label="Photos"
      className="absolute bottom-[5.25rem] right-4 z-[2] flex gap-2 sm:bottom-[6.25rem] sm:right-8 lg:hidden"
    >
      {items.map((item, i) => (
        <li key={item.label}>
          <button
            type="button"
            aria-pressed={i === active}
            aria-label={numbered(i, item)}
            onClick={() => onSelect(i)}
            className="block rounded-lg focus-visible:outline-offset-2"
          >
            <Thumb
              item={item}
              className={`h-11 w-16 rounded-lg transition-[box-shadow,opacity] duration-300 sm:h-12 sm:w-20 ${
                i === active ? ACTIVE_RING : "opacity-80 shadow-[0_0_0_1px_rgb(255_255_255/0.5)]"
              }`}
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
