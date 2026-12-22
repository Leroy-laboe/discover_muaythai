"use client";

import { useRef } from "react";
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
import { GlassButton } from "@/components/ui/GlassButton";
import { news } from "@/data/news";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { NewsCarousel } from "./NewsCarousel";
import { NewsSwipe } from "./NewsSwipe";

/*
 * "News & Updates", from the client's carousel mockup
 * (assets/news/news-carousel-mockup.png, 1774×887). The heading keeps the
 * hero's grid (1672×941: desktop sizes `calc(var(--u)*N)`, N in mockup px,
 * like the other sections); the carousel is drawn in the carousel mockup's
 * px, --k (0.94 of a stage px, so its arrows stay on screen at the mockup's
 * proportions). The red strokes in the corners are cut from the mockup by
 * scripts/extract-news-carousel-art.py; the rest is live.
 *
 * Desktop: the 3D carousel (NewsCarousel). Phones and tablets: a row of cards
 * that is swiped (NewsSwipe).
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.1 } },
});
const deckIn: Variants = composited({
  enter: { opacity: 0, y: 60 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1.2 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.36,
  intro: 0.44,
  deck: 0.5,
  more: 0.66,
};

export function NewsSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The red strokes come in from their corners.
  const still = reduceMotion ? 0 : 1;
  const brushTop = useTransform(t, [0.2, 0.85], [`${40 * still}%`, "0%"]);
  const brushCorner = useTransform(t, [0.3, 0.95], [`${-60 * still}%`, "0%"]);

  const { headline, backdrop, stories } = news;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id="news"
            aria-labelledby="news-heading"
            className="focus-ink relative isolate overflow-hidden bg-[radial-gradient(70%_62%_at_50%_58%,#ffffff_0%,#fffafa_48%,#fcf2f2_100%)] font-section text-[#1d1e21] lg:stage-fill lg:min-h-[36rem] lg:[--k:calc(var(--u)*0.94)]"
          >
            {/* The red strokes, at the screen's top-right and bottom-left corners. */}
            <m.div
              aria-hidden
              className="pointer-events-none absolute right-0 top-0 z-[1] aspect-[444/128] w-52 will-change-transform sm:w-72 lg:w-[calc(var(--k)*444)]"
              style={{ x: brushTop }}
            >
              <Image src={backdrop.brushTopRight} alt="" fill sizes="(width >= 64rem) 27vw, 72vw" />
            </m.div>
            <m.div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 z-[1] aspect-[340/152] w-44 will-change-transform lg:w-[calc(var(--k)*340)]"
              style={{ x: brushCorner }}
            >
              <Image src={backdrop.brushBottomLeft} alt="" fill sizes="(width >= 64rem) 20vw, 45vw" />
            </m.div>

            <div className="relative z-[2] px-5 pb-16 pt-24 sm:px-8 sm:pt-28 lg:absolute lg:left-1/2 lg:top-1/2 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:p-0">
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

              {/* Desktop: the carousel, its centre card's middle at stage y 412. */}
              <Reveal
                at={CUE.deck}
                className="hidden lg:absolute lg:inset-x-0 lg:top-[calc(var(--u)*412-var(--k)*280)] lg:block lg:h-[calc(var(--k)*620)]"
              >
                <m.div variants={deckIn} className="h-full">
                  <NewsCarousel stories={stories} />
                </m.div>
              </Reveal>

              {/* Phones and tablets: the swiped row. */}
              <Reveal at={CUE.deck} className="mt-10 lg:hidden">
                <m.div variants={deckIn}>
                  <NewsSwipe stories={stories} />
                </m.div>
              </Reveal>

              <Reveal
                at={CUE.more}
                className="mt-8 flex justify-center lg:absolute lg:left-1/2 lg:top-[calc(var(--u)*412+var(--k)*341)] lg:mt-0 lg:-translate-x-1/2"
              >
                <m.div variants={copyItem} custom={1}>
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
