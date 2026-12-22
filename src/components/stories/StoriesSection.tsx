"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { stories } from "@/data/stories";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { StoryCard } from "./StoryCard";

/*
 * "Every journey starts somewhere", from the client's mockup, drawn on the
 * hero's grid (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup
 * pixels, placed on a stage of the mockup's size. The copy and cards fill only
 * the stage's middle 800 px of height (y 46 to 846), so on screens wider than
 * the mockup the section sizes --u to that band rather than the whole stage,
 * and the art's empty top and bottom run off the screen: the scene fills the
 * width instead of leaving dark margins at the sides. The band is centred, and
 * the copy on the left moves out into what margin is left (--sx); the cards
 * stay on the dark panel's curved edge. The
 * backdrop (athlete, gym, dark panel, brush paint) is cut from the mockup by
 * scripts/extract-stories-art.py; the copy and cards are live on top of it.
 */

const settle = { duration: 0.9, ease: easeStrike };

/** Lines rise from behind a mask. */
const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
/** Red rules draw from the left. */
const drawX: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { ...settle, duration: 1.1, delay: 0.2 } },
});
const pillIn: Variants = composited({
  enter: { opacity: 0, x: -24, skewX: -12 },
  center: { opacity: 1, x: 0, skewX: 0, transition: settle },
});

/** When each group comes in on desktop: `t` 1 = the section has reached the top of the screen. */
const CUE = { headline: 0.42, intro: 0.52, cards: [0.48, 0.58, 0.68], featured: 0.66, explore: 0.8 };

export function StoriesSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "start start"] });
  // The scene comes up out of the dark and settles as the section rises.
  const scale = useTransform(t, [0, 1], reduceMotion ? [1, 1] : [1.14, 1]);
  const y = useTransform(t, [0, 1], reduceMotion ? ["0%", "0%"] : ["-7%", "0%"]);
  const shade = useTransform(t, [0.15, 0.85], reduceMotion ? [0, 0] : [0.85, 0]);

  const { headline, featured } = stories;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id="stories"
            aria-labelledby="stories-heading"
            className="relative isolate overflow-hidden bg-[linear-gradient(#0f1013,#15181d)] pb-24 font-section text-white lg:h-svh lg:min-h-[36rem] lg:pb-0 lg:[--u:min(calc(100vw/1672),calc(100svh/800))] lg:[--sx:clamp(0px,(100vw-var(--u)*1672)*0.4,var(--u)*50)]"
          >
            {/* Backdrop: desktop, the whole scene; phones, the athlete (below the intro). */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-[calc(50%-var(--u)*446)] hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*2312)] -translate-x-1/2 lg:block">
              <m.div className="absolute inset-0 will-change-transform" style={{ scale, y }}>
                <Image src={stories.backdrop.src} alt="" fill sizes="calc(100vw * 1.4)" quality={90} />
              </m.div>
              {/* Screens taller than the mockup: the scene fades out above and below. */}
              <div className="absolute inset-x-0 -top-px hidden h-[14%] bg-[linear-gradient(#0f1013,transparent)] [@media(max-aspect-ratio:1672/941)]:block" />
              <div className="absolute inset-x-0 -bottom-px hidden h-[14%] bg-[linear-gradient(transparent,#15181d)] [@media(max-aspect-ratio:1672/941)]:block" />
            </div>
            <m.div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-[1] hidden bg-[#0f1013] will-change-[opacity] lg:block"
              style={{ opacity: shade }}
            />

            <div className="relative z-[2] flex flex-col px-5 pt-20 sm:px-8 sm:pt-28 lg:absolute lg:left-1/2 lg:top-[calc(50%-var(--u)*446)] lg:block lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:p-0">
              {/* Intro */}
              <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*74-var(--sx))] lg:top-[calc(var(--u)*80)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="whitespace-nowrap font-heading text-[0.8125rem] font-medium uppercase leading-none tracking-[0.2em] sm:text-sm lg:text-[calc(var(--u)*19.5)] lg:tracking-[0.155em]"
                >
                  <span className="relative inline-block">
                    {stories.eyebrow}
                    <ChevronUnderline variants={ruleWipe} />
                  </span>
                </m.p>
                <h2
                  id="stories-heading"
                  className="mt-6 font-heading text-[clamp(2.375rem,10.6vw,3.75rem)] font-extrabold italic leading-[1.02] tracking-[-0.02em] lg:mt-[calc(var(--u)*39)] lg:text-[calc(var(--u)*62)] lg:leading-[calc(var(--u)*58)] lg:tracking-[-0.025em]"
                >
                  <Line>{headline.lead}</Line>
                  <Line>
                    {headline.rest} <span className="text-[#f0203f]">{headline.accent}</span>
                  </Line>
                </h2>
              </Reveal>

              <Reveal at={CUE.intro} className="lg:absolute lg:left-[calc(var(--u)*77-var(--sx))] lg:top-[calc(var(--u)*281)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="mt-5 max-w-[30rem] text-[1.0625rem] font-medium leading-snug text-white/90 lg:mt-0 lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*23.4)] lg:leading-[calc(var(--u)*28.5)]"
                >
                  {stories.intro}
                </m.p>
              </Reveal>

              {/* Phones and tablets: the athlete, the featured story tucked into its foot. */}
              <div aria-hidden className="relative -mx-5 mt-8 aspect-[740/941] max-h-[34rem] sm:-mx-8 lg:hidden">
                <Image src={stories.backdrop.mobileSrc} alt="" fill sizes="100vw" className="object-cover object-top" />
                <div className="absolute inset-0 bg-[linear-gradient(#111215,transparent_14%,transparent_55%,#14171b)]" />
              </div>

              {/* Featured story */}
              <Reveal at={CUE.featured} className="relative -mt-24 lg:absolute lg:left-[calc(var(--u)*85-var(--sx))] lg:top-[calc(var(--u)*453)] lg:mt-0">
                <div className="flex items-center gap-[calc(var(--u)*19)]">
                  <m.p
                    variants={pillIn}
                    className="rounded-full bg-[linear-gradient(90deg,#a8142a,#c22a40)] px-4 py-2 text-[0.8125rem] font-medium uppercase leading-none tracking-[0.03em] shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] lg:px-[calc(var(--u)*22)] lg:py-[calc(var(--u)*14)] lg:text-[max(0.6875rem,calc(var(--u)*16.5))]"
                  >
                    {featured.label}
                  </m.p>
                  <m.span
                    aria-hidden
                    variants={drawX}
                    className="hidden h-[3px] w-[calc(var(--u)*110)] origin-left rounded-full bg-[linear-gradient(90deg,#e8132b,#e8132b_60%,transparent)] lg:block"
                  />
                </div>
                <h3 className="mt-4 whitespace-pre-line font-heading text-[2rem] font-extrabold italic leading-[1.05] tracking-[-0.015em] lg:ml-[calc(var(--u)*3)] lg:mt-[calc(var(--u)*13)] lg:text-[calc(var(--u)*47)] lg:leading-[calc(var(--u)*47)]">
                  {featured.title.split("\n").map((line) => (
                    <Line key={line}>{line}</Line>
                  ))}
                </h3>
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="mt-3 max-w-[24rem] text-base leading-snug text-white/90 lg:ml-[calc(var(--u)*3)] lg:mt-[calc(var(--u)*13)] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*21)] lg:leading-[calc(var(--u)*26)]"
                >
                  {featured.summary}
                </m.p>
                <m.div variants={copyItem} custom={1} className="mt-6 lg:ml-[calc(var(--u)*5)] lg:mt-[calc(var(--u)*22)]">
                  <UnderlinedLink {...featured.link} className="text-[1.0625rem] lg:text-[calc(var(--u)*21.5)]" />
                </m.div>
              </Reveal>

              {/* Stories */}
              <ul className="mt-14 flex flex-col lg:mt-0 lg:contents">
                {stories.cards.map((card, i) => (
                  <li key={card.href} className={`lg:absolute ${placement[i]}`}>
                    <Reveal at={CUE.cards[i]}>
                      <StoryCard card={card} first={i === 0} />
                    </Reveal>
                  </li>
                ))}
              </ul>

              <Reveal at={CUE.explore} className="mt-10 lg:absolute lg:left-[calc(var(--u)*1300)] lg:top-[calc(var(--u)*764)] lg:mt-0">
                <m.div variants={copyItem} custom={-1}>
                  <UnderlinedLink {...stories.explore} className="text-[1.1875rem] lg:text-[calc(var(--u)*26)]" />
                </m.div>
              </Reveal>
            </div>
          </section>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

/** Each card follows the dark panel's curved edge (mockup x of its photo, y of its top). */
const placement = [
  "lg:left-[calc(var(--u)*1100)] lg:top-[calc(var(--u)*151)] lg:w-[calc(var(--u)*522)] [--px:15] [--py:1] [--pw:192] [--ph:145] [--cx:237] [--ty:11] [--tt:3]",
  "lg:left-[calc(var(--u)*1070)] lg:top-[calc(var(--u)*325)] lg:w-[calc(var(--u)*552)] [--rx:30] [--px:8] [--py:25] [--pw:204] [--ph:145] [--cx:242] [--ty:35] [--tt:8]",
  "lg:left-[calc(var(--u)*1070)] lg:top-[calc(var(--u)*522)] lg:w-[calc(var(--u)*552)] [--rx:0] [--px:3] [--py:25] [--pw:209] [--ph:153] [--cx:242] [--ty:35] [--tt:8]",
];

/** A headline line that rises from behind a mask (with room for the italic and descenders). */
function Line({ children }: { children: React.ReactNode }) {
  return (
    <span className="-mb-[0.2em] -ml-[0.06em] block overflow-hidden whitespace-nowrap pb-[0.2em] pl-[0.06em] pr-[0.12em]">
      <m.span variants={lineIn} className="block">
        {children}
      </m.span>
    </span>
  );
}

/** A link over a red line that runs out to the right; the arrow and line reach further on hover. */
function UnderlinedLink({ label, href, className }: { label: string; href: string; className: string }) {
  return (
    <Link href={href} className={`group/link relative inline-flex items-center gap-[0.55em] pb-[0.7em] font-semibold leading-none ${className}`}>
      {label}
      <ArrowRight aria-hidden strokeWidth={2} className="size-[1.1em] transition-transform duration-300 ease-strike group-hover/link:translate-x-1" />
      <m.span
        aria-hidden
        variants={drawX}
        className="absolute bottom-0 left-0 h-[3px] w-[95%] origin-left rounded-full bg-[linear-gradient(90deg,#e8132b,#e8132b_55%,rgb(232_19_43/0))] transition-[width] duration-500 ease-strike group-hover/link:w-[115%]"
      />
    </Link>
  );
}
