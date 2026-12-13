"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { CalendarDays, Megaphone } from "lucide-react";
import { ButtonArrow } from "@/components/ui/GlassButton";
import { news, type NewsStory } from "@/data/news";
import { copyItem, easeStrike } from "@/lib/animations";

const settle = { duration: 0.9, ease: easeStrike };

const cardRise: Variants = {
  enter: { opacity: 0, y: 70 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1.1 } },
};
const photoIn: Variants = {
  enter: { scale: 1.14 },
  center: { scale: 1, transition: { ...settle, duration: 1.6 } },
};
/** The red sweep comes in from the corner once the card has risen. */
const brushIn: Variants = {
  enter: { opacity: 0, x: "32%" },
  center: { opacity: 1, x: "0%", transition: { ...settle, duration: 1.2, delay: 0.35 } },
};
/** The copy: after the card on the way in; at once when another story is featured. */
const copyGroup: Variants = {
  enter: {},
  center: (changed: boolean) => ({ transition: { staggerChildren: 0.07, delayChildren: changed ? 0.05 : 0.4 } }),
};
const leave = { opacity: 0, y: -12, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] as const } };

interface FeaturedStoryProps {
  stories: NewsStory[];
  index: number;
  /** The visitor has featured another story. */
  changed: boolean;
}

/**
 * The featured story, with its photo full bleed: a red "Featured" tag, the
 * date, the title, a summary and "Read Full Story". The whole card is the link.
 * Featuring another story crossfades the photos and replaces the copy.
 */
export function FeaturedStory({ stories, index, changed }: FeaturedStoryProps) {
  const story = stories[index];
  const titleId = `news-featured-${index}`;

  return (
    <m.article
      variants={cardRise}
      className="group/feat relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-[#141518] text-white shadow-[-6px_12px_30px_-8px_rgb(232_16_40/0.45)] sm:aspect-[808/606] lg:aspect-auto lg:h-full lg:rounded-[calc(var(--u)*30)] lg:shadow-[calc(var(--u)*-10)_calc(var(--u)*16)_calc(var(--u)*44)_calc(var(--u)*-4)_rgb(232_16_40/0.36)]"
    >
      {/* The photos, one over another: the featured one shows. */}
      <m.div aria-hidden variants={photoIn} className="absolute inset-0 -z-10 will-change-transform">
        {stories.map((s, i) => (
          <div
            key={s.href}
            className={`absolute inset-0 transition-[opacity,scale] duration-[900ms] ease-strike motion-reduce:transition-opacity ${
              i === index ? "opacity-100" : "scale-[1.06] opacity-0 motion-reduce:scale-100"
            }`}
          >
            <Image
              src={s.photo.src}
              alt=""
              fill
              sizes="(width >= 64rem) 49vw, 100vw"
              className="object-cover transition-transform duration-700 ease-strike group-hover/feat:scale-[1.03]"
              style={{ objectPosition: s.photo.focus.featured }}
            />
          </div>
        ))}
      </m.div>
      {/* Shade under the copy (the mockup's photo has its own, on desktop). */}
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(10_10_12/0.9),rgb(10_10_12/0.55)_42%,transparent_72%),linear-gradient(to_right,rgb(10_10_12/0.5),transparent_62%)] transition-opacity duration-700 ${
          story.photo.shaded ? "lg:opacity-0" : ""
        }`}
      />
      {/* The red sweep across the bottom-right corner. */}
      <m.div
        aria-hidden
        variants={brushIn}
        className="absolute bottom-0 right-0 -z-10 aspect-[386/179] w-[58%] will-change-transform lg:left-[calc(var(--u)*422)] lg:top-[calc(var(--u)*427)] lg:w-[calc(var(--u)*386)]"
      >
        <Image src={news.backdrop.cardBrush} alt="" fill sizes="(width >= 64rem) 24vw, 58vw" />
      </m.div>

      <m.span
        variants={copyItem}
        custom={1}
        className="absolute left-5 top-5 inline-flex h-10 items-center gap-2.5 rounded-full bg-[linear-gradient(90deg,#ec020f,#fc1541)] pl-3.5 pr-4 text-[0.8125rem] font-bold uppercase tracking-[0.02em] shadow-[0_8px_20px_-6px_rgb(236_2_15/0.65)] lg:left-[calc(var(--u)*38)] lg:top-[calc(var(--u)*31)] lg:h-[calc(var(--u)*52)] lg:gap-[calc(var(--u)*13)] lg:pl-[calc(var(--u)*19)] lg:pr-[calc(var(--u)*24)] lg:text-[max(0.6875rem,calc(var(--u)*18.6))]"
      >
        <Megaphone aria-hidden strokeWidth={2} className="size-[1.55em]" />
        {news.featuredLabel}
      </m.span>

      <div className="px-5 pb-5 lg:pb-[calc(var(--u)*20)] lg:pl-[calc(var(--u)*39)] lg:pr-0">
        <AnimatePresence mode="wait">
          <m.div key={story.href} variants={copyGroup} custom={changed} exit={leave}>
            <m.p variants={copyItem} custom={1} className="flex items-center gap-2 text-[0.875rem] font-medium lg:ml-[calc(var(--u)*2)] lg:gap-[calc(var(--u)*9)] lg:text-[max(0.6875rem,calc(var(--u)*18.5))] lg:tracking-[0.015em]">
              <CalendarDays aria-hidden strokeWidth={1.75} className="size-[1.35em]" />
              <time dateTime={story.date}>{story.dateLabel}</time>
            </m.p>
            <m.h3
              id={titleId}
              variants={copyItem}
              custom={1}
              className="mt-3 max-w-[22rem] text-balance text-[1.75rem] font-[850] italic leading-[1.08] tracking-[-0.01em] sm:max-w-[28rem] lg:mt-[calc(var(--u)*11.5)] lg:max-w-[calc(var(--u)*480)] lg:text-pretty lg:text-[calc(var(--u)*41.5)] lg:leading-[calc(var(--u)*42)] lg:tracking-normal"
            >
              {story.title}
            </m.h3>
            <m.p
              variants={copyItem}
              custom={1}
              className="mt-3 max-w-[34rem] text-[0.9375rem] leading-snug text-white/90 lg:ml-[calc(var(--u)*2)] lg:mt-[calc(var(--u)*13)] lg:max-w-none lg:whitespace-pre-line lg:text-[max(0.6875rem,calc(var(--u)*18.5))] lg:leading-[calc(var(--u)*24)]"
            >
              {story.summary}
            </m.p>
            <m.span
              aria-hidden
              variants={copyItem}
              custom={1}
              className="btn btn-primary btn-md mt-5 lg:mt-[calc(var(--u)*19)]"
            >
              {news.readMore}
              <ButtonArrow />
            </m.span>
          </m.div>
        </AnimatePresence>
      </div>

      {/* The link: the whole card (named by its title). */}
      <Link
        href={story.href}
        aria-labelledby={titleId}
        className="absolute inset-0 z-10 rounded-[inherit] focus-visible:-outline-offset-4 focus-visible:outline-white!"
      />
      {/* A faint lit edge. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/15" />
      <p className="sr-only" aria-live="polite">
        {changed ? `Featured: ${story.title}` : ""}
      </p>
    </m.article>
  );
}
