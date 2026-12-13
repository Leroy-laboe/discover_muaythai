"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import type { NewsStory } from "@/data/news";
import { NewsTag } from "./NewsTag";

/**
 * The news on phones and tablets: one card at a time in a row that is swiped
 * (the next one peeks in at the edge), with a dot per story under it. Native
 * scrolling with snap points, so it moves like the rest of the page.
 */
export function NewsSwipe({ stories }: { stories: NewsStory[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);

  /** The distance from one card to the next. */
  const stepOf = (list: HTMLUListElement) => {
    const [a, b] = list.children as unknown as HTMLElement[];
    return b ? b.offsetLeft - a.offsetLeft : list.clientWidth;
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Latest news">
      <ul
        ref={listRef}
        onScroll={(e) => {
          const list = e.currentTarget;
          setAt(Math.min(stories.length - 1, Math.round(list.scrollLeft / stepOf(list))));
        }}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-6 pt-2 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {stories.map((story, i) => (
          <li
            key={story.href}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${stories.length}`}
            className="w-[86%] shrink-0 snap-start sm:w-[62%]"
          >
            <SwipeCard story={story} index={i} />
          </li>
        ))}
      </ul>

      <div role="group" aria-label="Choose a story" className="flex justify-center gap-1">
        {stories.map((story, i) => (
          <button
            key={story.href}
            type="button"
            aria-label={`Story ${i + 1}: ${story.title}`}
            aria-current={i === at ? "true" : undefined}
            onClick={() => {
              const list = listRef.current;
              if (!list) return;
              const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              list.scrollTo({ left: i * stepOf(list), behavior: smooth ? "smooth" : "auto" });
            }}
            className="grid size-8 place-items-center rounded-full"
          >
            <span
              className={`block size-3 rounded-full transition-[background-color,box-shadow] duration-300 ${
                i === at ? "bg-[#e5091a] shadow-[0_0_8px_rgb(229_9_26/0.55)]" : "bg-white shadow-[inset_0_0_0_1.5px_#cbc4c5]"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function SwipeCard({ story, index }: { story: NewsStory; index: number }) {
  const titleId = `news-swipe-${index}`;
  return (
    <article className="group/card relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-[#141518] text-white shadow-[0_0_0_2px_rgb(255_236_239/0.7),0_14px_30px_-10px_rgb(225_0_30/0.45)] sm:aspect-[5/4]">
      <Image
        src={story.photo.src}
        alt=""
        fill
        sizes="(width >= 40rem) 62vw, 86vw"
        className="-z-10 object-cover"
        style={{ objectPosition: story.photo.focus.small }}
      />
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(30_4_8/0.94),rgb(60_8_16/0.6)_42%,transparent_70%)]"
      />
      <div className="p-5">
        <NewsTag tag={story.tag} className="h-7 px-3 text-[0.6875rem]" />
        <p className="mt-3 flex items-center gap-1.5 text-[0.8125rem] font-medium">
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-[1.3em]" />
          <time dateTime={story.date}>{story.dateLabel}</time>
        </p>
        <h3 id={titleId} className="mt-2 text-balance text-[1.5rem] font-[850] italic leading-[1.1]">
          {story.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-[0.875rem] leading-snug text-white/90">{story.summary.replace("\n", " ")}</p>
      </div>
      <Link href={story.href} aria-labelledby={titleId} className="absolute inset-0 z-10 rounded-[inherit] focus-visible:-outline-offset-4 focus-visible:outline-white!" />
    </article>
  );
}
