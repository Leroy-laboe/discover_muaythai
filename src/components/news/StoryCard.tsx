"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { ArrowRight, CalendarDays, GraduationCap, Handshake, UsersRound } from "lucide-react";
import type { NewsStory, NewsTagIcon } from "@/data/news";
import { copyItem, easeStrike } from "@/lib/animations";

const settle = { duration: 0.9, ease: easeStrike };

const cardIn: Variants = {
  enter: { opacity: 0, x: 70 },
  center: { opacity: 1, x: 0, transition: { ...settle, duration: 1 } },
};
const contentIn: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};
const photoIn: Variants = {
  enter: { opacity: 0, scale: 1.12 },
  center: { opacity: 1, scale: 1, transition: { ...settle, duration: 1.2 } },
};
const leave = { opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] as const } };

const icons: Record<NewsTagIcon, typeof GraduationCap> = {
  community: UsersRound,
  programme: GraduationCap,
  partnership: Handshake,
};

/** Past this many characters a title is set smaller here, to fit its three lines whole. */
const LONG_TITLE = 55;

/**
 * A story beside the featured one: its photo on the left, then its tag, date
 * and title, and an arrow. The whole card is the link. When another story is
 * featured, the card's content is replaced (the card itself stays).
 */
export function StoryCard({ story }: { story: NewsStory }) {
  const Icon = icons[story.tag.icon];
  const long = story.title.length > LONG_TITLE;
  const titleId = `news-story-${story.href.replace(/\W/g, "")}`;

  return (
    <m.article
      variants={cardIn}
      className="glass-host group/story relative h-full rounded-2xl bg-white shadow-[0_10px_28px_-12px_rgb(70_20_24/0.22)] transition-[translate,box-shadow] duration-300 ease-strike hover:-translate-y-1 hover:shadow-[0_18px_34px_-14px_rgb(70_20_24/0.3)] lg:rounded-[calc(var(--u)*26)] lg:shadow-[0_calc(var(--u)*10)_calc(var(--u)*30)_calc(var(--u)*-10)_rgb(70_20_24/0.2)]"
    >
      <AnimatePresence mode="wait">
        <m.div key={story.href} variants={contentIn} exit={leave} className="flex h-full gap-4 p-1.5 lg:block lg:p-0">
          <span aria-hidden className="relative block min-h-[8.5rem] w-[40%] shrink-0 overflow-hidden rounded-xl lg:absolute lg:bottom-[calc(var(--u)*5)] lg:left-[calc(var(--u)*5)] lg:top-[calc(var(--u)*5)] lg:min-h-0 lg:w-[calc(var(--u)*362)] lg:rounded-[calc(var(--u)*16)]">
            <m.span variants={photoIn} className="absolute inset-0 block will-change-transform">
              <Image
                src={story.photo.src}
                alt=""
                fill
                sizes="(width >= 64rem) 22vw, 40vw"
                className="object-cover transition-transform duration-700 ease-strike group-hover/story:scale-105"
                style={{ objectPosition: story.photo.focus.small }}
              />
            </m.span>
          </span>

          <div className="min-w-0 flex-1 py-3 pr-12 lg:absolute lg:inset-y-0 lg:left-[calc(var(--u)*395)] lg:right-0 lg:py-0 lg:pr-0 lg:pt-[calc(var(--u)*28)]">
            <m.p
              variants={copyItem}
              custom={-1}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#ffdadd] pl-2 pr-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.02em] text-[#d8101f] lg:h-[calc(var(--u)*39)] lg:gap-[calc(var(--u)*9)] lg:pl-[calc(var(--u)*10)] lg:pr-[calc(var(--u)*16)] lg:text-[max(0.625rem,calc(var(--u)*17.5))] lg:tracking-[-0.01em]"
            >
              <Icon aria-hidden strokeWidth={2} className="size-[1.6em]" />
              {story.tag.label}
            </m.p>
            <m.p
              variants={copyItem}
              custom={-1}
              className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-[#2e3134] lg:mt-[calc(var(--u)*13)] lg:gap-[calc(var(--u)*8)] lg:text-[max(0.6875rem,calc(var(--u)*18))] lg:tracking-[-0.02em]"
            >
              <CalendarDays aria-hidden strokeWidth={1.75} className="size-[1.3em]" />
              <time dateTime={story.date}>{story.dateLabel}</time>
            </m.p>
            <m.h3
              id={titleId}
              variants={copyItem}
              custom={-1}
              className={`mt-1.5 font-[850] lg:line-clamp-3 italic leading-tight text-[#0d0f12] text-pretty lg:mt-[calc(var(--u)*8.7)] lg:max-w-[calc(var(--u)*268)] lg:pr-[0.1em] lg:tracking-[-0.04em] ${
                long
                  ? "text-base sm:text-[1.0625rem] lg:text-[calc(var(--u)*26)] lg:leading-[calc(var(--u)*28)]"
                  : "text-[1.125rem] sm:text-lg lg:text-[calc(var(--u)*30)] lg:leading-[calc(var(--u)*30.5)]"
              }`}
            >
              {story.title}
            </m.h3>
          </div>

          <m.span
            aria-hidden
            variants={copyItem}
            custom={-1}
            className="btn btn-icon absolute bottom-3 right-3 size-9 lg:bottom-[calc(var(--u)*50)] lg:right-[calc(var(--u)*27)] lg:size-[calc(var(--u)*50)]"
          >
            <ArrowRight strokeWidth={1.9} className="size-[55%] transition-transform duration-300 ease-strike group-hover/story:translate-x-0.5" />
          </m.span>
        </m.div>
      </AnimatePresence>

      <Link href={story.href} aria-labelledby={titleId} className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-offset-4" />
    </m.article>
  );
}
