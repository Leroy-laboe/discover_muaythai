"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { news } from "@/data/news";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { FeaturedStory } from "./FeaturedStory";
import { StoryCard } from "./StoryCard";
import { GlassButton } from "@/components/ui/GlassButton";

/*
 * "News & Updates", from the client's mockup, drawn on the hero's grid
 * (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup pixels, on a
 * stage of the mockup's size centred on the screen. The paper, its brushes
 * and the tree are cut from the mockup by scripts/extract-news-art.py; the
 * rest is live on top.
 *
 * One story is featured, the other two are listed beside it; the dashes
 * feature another (no autoplay: it is news, to be read).
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = {
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
};
const dividerIn: Variants = {
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.1 } },
};

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.36,
  intro: 0.44,
  featured: 0.5,
  side: [0.6, 0.67],
  controls: 0.74,
};

/** The two small cards: where they sit (mockup px: x, y, width, height). */
const SLOTS = [
  "lg:left-[calc(var(--u)*894)] lg:top-[calc(var(--u)*220)] lg:h-[calc(var(--u)*259)] lg:w-[calc(var(--u)*743)]",
  "lg:left-[calc(var(--u)*894)] lg:top-[calc(var(--u)*506)] lg:h-[calc(var(--u)*249)] lg:w-[calc(var(--u)*743)]",
];

export function NewsSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);
  const [featured, setFeatured] = useState(0);
  // Set once the visitor has featured another story (its copy comes in at once then).
  const [changed, setChanged] = useState(false);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The mountains rise into place; the brushes and the leaves come in from their corners.
  const still = reduceMotion ? 0 : 1;
  const rise = useTransform(t, [0, 1], [`${5 * still}%`, "0%"]);
  const brushTop = useTransform(t, [0.2, 0.85], [`${45 * still}%`, "0%"]);
  const brushCorner = useTransform(t, [0.3, 0.95], [`${-60 * still}%`, "0%"]);
  const leaves = useTransform(t, [0.2, 0.9], [`${-28 * still}%`, "0%"]);

  const { headline, backdrop, stories } = news;
  const others = stories.filter((_, i) => i !== featured);
  const feature = (i: number) => {
    setChanged(true);
    setFeatured(i);
  };

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id="news"
            aria-labelledby="news-heading"
            className="focus-ink relative isolate overflow-hidden bg-[#fefefe] font-section text-[#1d1e21] lg:stage-fill lg:min-h-[36rem]"
          >
            {/* Desktop: the paper and its mountains, continued off both sides for wide screens (and down to the foot on tall ones). */}
            <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*2312)] -translate-x-1/2 lg:block">
              <m.div className="absolute inset-0 will-change-transform" style={{ y: rise }}>
                <Image src={backdrop.src} alt="" fill sizes="calc(100vw * 1.4)" quality={85} />
              </m.div>
            </div>
            {/* Phones: just the mountains along the foot. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 aspect-[2312/941] w-full overflow-hidden lg:hidden">
              <Image src={backdrop.src} alt="" fill sizes="300vw" className="scale-[3] object-cover object-[50%_100%] [transform-origin:50%_100%]" />
            </div>

            {/* The leaves in the top-right corner and the red strokes in the bottom-left, at the screen's corners. */}
            <m.div
              aria-hidden
              className="pointer-events-none absolute right-0 top-0 z-[1] aspect-[202/160] w-28 origin-top-right will-change-transform sm:w-36 lg:w-[calc(var(--u)*202)]"
              style={{ x: leaves, y: leaves }}
            >
              <Image src={backdrop.tree} alt="" fill sizes="(width >= 64rem) 13vw, 36vw" />
            </m.div>
            <m.div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 z-[1] aspect-[300/121] w-44 will-change-transform lg:w-[calc(var(--u)*300)]"
              style={{ x: brushCorner }}
            >
              <Image src={backdrop.brushCorner} alt="" fill sizes="(width >= 64rem) 19vw, 45vw" />
            </m.div>

            <div className="relative z-[2] px-5 pb-36 pt-24 sm:px-8 sm:pt-28 lg:absolute lg:left-1/2 lg:top-1/2 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:p-0">
              {/* The pale red strokes along the top. */}
              <m.div
                aria-hidden
                className="pointer-events-none absolute left-[calc(var(--u)*880)] top-0 hidden aspect-[410/64] w-[calc(var(--u)*410)] will-change-transform lg:block"
                style={{ x: brushTop }}
              >
                <Image src={backdrop.brushTop} alt="" fill sizes="25vw" />
              </m.div>

              <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*90)] lg:top-[calc(var(--u)*46)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="whitespace-nowrap font-heading text-[0.8125rem] font-bold uppercase leading-none tracking-[0.2em] text-[#141619] sm:text-sm lg:text-[calc(var(--u)*20)] lg:tracking-[0.055em]"
                >
                  <span className="relative inline-block">
                    {news.eyebrow}
                    <ChevronUnderline variants={ruleWipe} />
                  </span>
                </m.p>
                <h2
                  id="news-heading"
                  className="mt-6 font-heading lg:-ml-[calc(var(--u)*7)] text-[clamp(2.25rem,9.6vw,3.75rem)] font-extrabold italic leading-[1.04] tracking-[-0.03em] lg:mt-[calc(var(--u)*14.5)] lg:text-[calc(var(--u)*81.6)] lg:leading-[calc(var(--u)*82)] lg:tracking-[-0.075em] lg:[word-spacing:-0.04em]"
                >
                  <Line>
                    {headline.lead} <span className="text-[#ea0710]">{headline.accent}</span>
                  </Line>
                </h2>
              </Reveal>

              <Reveal at={CUE.intro} className="mt-5 flex gap-4 lg:absolute lg:left-[calc(var(--u)*974)] lg:top-[calc(var(--u)*91)] lg:mt-0 lg:gap-[calc(var(--u)*46)]">
                <m.span aria-hidden variants={dividerIn} className="w-0.5 shrink-0 origin-top bg-[#2e3336] lg:h-[calc(var(--u)*61)] lg:w-[calc(var(--u)*2)]" />
                <m.p
                  variants={copyItem}
                  custom={-1}
                  className="max-w-[34rem] text-[1.0625rem] leading-snug text-[#1f2226] lg:-mt-[calc(var(--u)*0.5)] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*24.3)] lg:leading-[calc(var(--u)*30)] lg:tracking-[-0.022em]"
                >
                  {news.intro}
                </m.p>
              </Reveal>

              {/* The featured story */}
              <Reveal at={CUE.featured} className="mt-10 lg:absolute lg:left-[calc(var(--u)*58)] lg:top-[calc(var(--u)*213)] lg:mt-0 lg:h-[calc(var(--u)*606)] lg:w-[calc(var(--u)*808)]">
                <FeaturedStory stories={stories} index={featured} changed={changed} />
              </Reveal>

              {/* The dashes: phones, right under the featured story. */}
              <Reveal at={CUE.controls} className="mt-2 flex justify-center lg:absolute lg:left-[calc(var(--u)*749)] lg:top-[calc(var(--u)*851)] lg:mt-0">
                <m.div variants={copyItem} custom={1} role="group" aria-label="Featured story" className="flex items-center gap-2.5 lg:gap-[calc(var(--u)*10)]">
                  {stories.map((story, i) => {
                    const on = i === featured;
                    return (
                      <button
                        key={story.href}
                        type="button"
                        onClick={() => feature(i)}
                        aria-label={`Feature “${story.title}”`}
                        aria-current={on ? "true" : undefined}
                        className="group/dash rounded-full py-3 lg:py-[calc(var(--u)*10)]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-strike lg:h-[calc(var(--u)*11)] ${
                            on ? "w-12 bg-[#e90008] lg:w-[calc(var(--u)*60)]" : "w-9 bg-[#d8d7d9] group-hover/dash:bg-[#b7b4b6] lg:w-[calc(var(--u)*50)]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </m.div>
              </Reveal>

              {/* The other two */}
              <ul aria-label="More news" className="mt-6 grid gap-4 lg:contents">
                {others.map((story, slot) => (
                  <li key={slot} className="lg:contents">
                    <Reveal at={CUE.side[slot]} className={`h-full lg:absolute ${SLOTS[slot]}`}>
                      <StoryCard story={story} />
                    </Reveal>
                  </li>
                ))}
              </ul>

              <Reveal at={CUE.controls} className="mt-10 flex justify-center lg:absolute lg:left-[calc(var(--u)*1300)] lg:top-[calc(var(--u)*822)] lg:mt-0">
                <m.div variants={copyItem} custom={-1}>
                  <GlassButton label={news.viewAll.label} href={news.viewAll.href} surface="light" />
                </m.div>
              </Reveal>
            </div>
          </section>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

/** A headline line that rises from behind a mask (with room for the italic and descenders). */
function Line({ children }: { children: React.ReactNode }) {
  return (
    <span className="-mb-[0.2em] -ml-[0.06em] block overflow-hidden pb-[0.2em] pl-[0.06em] pr-[0.12em] lg:whitespace-nowrap">
      <m.span variants={lineIn} className="block">
        {children}
      </m.span>
    </span>
  );
}
