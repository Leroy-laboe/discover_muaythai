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
import { LineIcon } from "@/components/ui/LineIcon";
import { GlassButton, GlassPlayButton } from "@/components/ui/GlassButton";
import { CountUp, Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { reach } from "@/data/reach";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { RecentEngagements } from "./RecentEngagements";
import { RegionCard } from "./RegionCard";

/*
 * "Our Reach & Current Engagements", from the client's mockup, drawn on the
 * hero's grid (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup
 * pixels, on a stage of the mockup's size centred on the screen. The
 * backdrop (dusk mountains, the wave, the paper) and the map are cut from
 * the mockup by scripts/extract-reach-art.py; the rest is live on top.
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const strokeIn: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: {
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { ...settle, duration: 1.1, delay: 0.1 }, opacity: { duration: 0.1, delay: 0.1 } },
  },
};
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.3 } },
});
/** The peninsula rises into place; Borneo lights up after it. */
const peninsulaIn: Variants = composited({
  enter: { opacity: 0, y: 30 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1.2 } },
});
const borneoIn: Variants = composited({
  enter: { opacity: 0, scale: 0.92, y: 24 },
  center: { opacity: 1, scale: 1, y: 0, transition: { ...settle, duration: 1.3, delay: 0.35 } },
});
const pinIn: Variants = composited({
  enter: { opacity: 0, scale: 0 },
  center: (i: number) => ({ opacity: 1, scale: 1, transition: { type: "spring", stiffness: 320, damping: 16, delay: 0.9 + i * 0.25 } }),
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.36,
  intro: 0.44,
  stats: 0.5,
  buttons: 0.56,
  map: 0.4,
  regions: [0.62, 0.68, 0.74],
  recent: { heading: 0.74, cards: [0.78, 0.83, 0.88], controls: 0.9 },
};

/** Mockup px of the map's box (both layers): x, y, width, height. */
const MAP = [760, 200, 810, 335] as const;
const pct = (v: number, from: number, size: number) => `${((v - from) / size) * 100}%`;

export function ReachSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The dusk settles as the section rises.
  const scale = useTransform(t, [0, 1], reduceMotion ? [1, 1] : [1.08, 1]);
  const shade = useTransform(t, [0.15, 0.8], reduceMotion ? [0, 0] : [0.75, 0]);

  const { headline, backdrop } = reach;
  const [, , pw] = backdrop.peninsulaBox;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id="reach"
            aria-labelledby="reach-heading"
            className="relative isolate overflow-hidden bg-[#f8f4f4] font-section text-white lg:stage-fill lg:min-h-[36rem] lg:bg-[linear-gradient(#131416_0_55%,#f8f4f4_55%)]"
          >
            {/* Desktop: the whole scene, continued off both sides for wide screens. */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*2312)] -translate-x-1/2 -translate-y-1/2 lg:block">
              <m.div className="absolute inset-0 origin-[50%_30%] will-change-transform" style={{ scale }}>
                <Image src={backdrop.src} alt="" fill sizes="calc(100vw * 1.4)" quality={88} />
              </m.div>
              {/* Screens taller than the mockup: dark above, paper below. */}
              <div className="absolute inset-x-0 -top-px hidden h-[12%] bg-[linear-gradient(#131416,transparent)] [@media(max-aspect-ratio:1672/941)]:block" />
              <div className="absolute inset-x-0 -bottom-px hidden h-[10%] bg-[linear-gradient(transparent,#f8f4f4)] [@media(max-aspect-ratio:1672/941)]:block" />
            </div>
            <m.div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 z-[1] hidden h-[62%] bg-[#0b0c0e] will-change-[opacity] lg:block"
              style={{ opacity: shade }}
            />

            <div className="relative z-[2] lg:absolute lg:left-1/2 lg:top-1/2 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:-translate-y-1/2">
              {/* The dark part (phones: its own block, with the mountains behind). */}
              <div className="relative isolate overflow-hidden bg-[#131416] px-5 pb-16 pt-24 sm:px-8 sm:pt-28 lg:contents">
                <div aria-hidden className="absolute inset-0 -z-10 lg:hidden">
                  <Image src={backdrop.src} alt="" fill sizes="300vw" className="object-cover object-[72%_0%] opacity-70" />
                  <div className="absolute inset-0 bg-[linear-gradient(rgb(19_20_22/0.55),#131416_55%)]" />
                </div>

                <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*80)] lg:top-[calc(var(--u)*68)]">
                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="whitespace-nowrap font-heading text-[0.8125rem] font-medium uppercase leading-none tracking-[0.2em] sm:text-sm lg:text-[calc(var(--u)*18.2)] lg:tracking-[0.07em]"
                  >
                    <span className="relative inline-block">
                      {reach.eyebrow}
                      <ChevronUnderline variants={ruleWipe} />
                    </span>
                  </m.p>
                  <h2
                    id="reach-heading"
                    className="mt-6 font-heading text-[clamp(2.25rem,9.6vw,3.75rem)] font-extrabold italic leading-[1.04] tracking-[-0.03em] lg:mt-[calc(var(--u)*25)] lg:text-[calc(var(--u)*66)] lg:leading-[calc(var(--u)*65)] lg:tracking-[-0.05em]"
                  >
                    <Line>{headline.lead}</Line>
                    <Line>
                      <span className="text-[#ff1a36] lg:text-[0.935em]">{headline.accent}</span>
                    </Line>
                  </h2>
                </Reveal>

                <Reveal at={CUE.intro} className="mt-5 lg:absolute lg:left-[calc(var(--u)*80)] lg:top-[calc(var(--u)*261)] lg:mt-0">
                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="max-w-[34rem] text-[1.0625rem] leading-snug text-white/90 lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*23.6)] lg:leading-[calc(var(--u)*30)]"
                  >
                    {reach.intro}
                  </m.p>
                </Reveal>

                {/* Key figures */}
                <Reveal at={CUE.stats} className="mt-8 lg:absolute lg:left-[calc(var(--u)*80)] lg:top-[calc(var(--u)*383)] lg:mt-0">
                  <dl className="grid grid-cols-3 gap-3 lg:flex lg:gap-0">
                    {reach.stats.map((stat, i) => (
                      <m.div
                        key={stat.label}
                        variants={copyItem}
                        custom={1}
                        className={`relative flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-[calc(var(--u)*17)] ${
                          ["lg:w-[calc(var(--u)*174)]", "lg:w-[calc(var(--u)*252)] lg:pl-[calc(var(--u)*38)]", "lg:pl-[calc(var(--u)*28)]"][i]
                        }`}
                      >
                        {i > 0 && (
                          <m.span aria-hidden variants={dividerIn} className="absolute left-0 top-[calc(var(--u)*5)] hidden h-[calc(var(--u)*45)] w-px origin-top bg-white/25 lg:block" />
                        )}
                        <LineIcon
                          name={stat.icon}
                          variants={strokeIn}
                          className="size-9 shrink-0 text-[#ff2a46] lg:size-[calc(var(--u)*41)] [&_path]:[stroke-width:2.4]"
                        />
                        <div className="flex flex-col-reverse">
                          <dt className="text-[0.8125rem] leading-tight text-white/90 lg:mt-[calc(var(--u)*4)] lg:whitespace-nowrap lg:text-[max(0.6875rem,calc(var(--u)*16.3))]">
                            {stat.label}
                          </dt>
                          <dd className="font-heading text-[1.5rem] font-bold leading-none lg:text-[calc(var(--u)*28)]">
                            <CountUp value={stat.value} suffix={stat.suffix} delay={0.3 + i * 0.12} />
                          </dd>
                        </div>
                      </m.div>
                    ))}
                  </dl>
                </Reveal>

                <Reveal at={CUE.buttons} className="mt-9 lg:absolute lg:left-[calc(var(--u)*80)] lg:top-[calc(var(--u)*476)] lg:mt-0">
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-5 lg:flex-nowrap lg:gap-[calc(var(--u)*31)]">
                    <m.div variants={copyItem} custom={1}>
                      <GlassButton label={reach.cta.label} href={reach.cta.href} />
                    </m.div>
                    <m.div variants={copyItem} custom={1}>
                      <GlassPlayButton label={reach.watch.label} href={reach.watch.href} />
                    </m.div>
                  </div>
                </Reveal>

                {/* The map: phones, a box of its own; desktop, where the mockup has it. */}
                <Reveal
                  at={CUE.map}
                  className="relative mt-12 aspect-[810/335] lg:absolute lg:left-[calc(var(--u)*760)] lg:top-[calc(var(--u)*200)] lg:mt-0 lg:aspect-auto lg:h-[calc(var(--u)*335)] lg:w-[calc(var(--u)*810)]"
                >
                  <m.div variants={peninsulaIn} className="absolute inset-y-0 left-0 will-change-transform" style={{ width: pct(MAP[0] + pw, MAP[0], MAP[2]) }}>
                    <Image src={backdrop.peninsula} alt={backdrop.mapAlt} fill sizes="(width >= 64rem) 19vw, 40vw" />
                  </m.div>
                  <m.div variants={borneoIn} className="absolute inset-y-0 right-0 will-change-transform" style={{ width: pct(MAP[0] + MAP[2] - pw, MAP[0], MAP[2]) }}>
                    <Image src={backdrop.borneo} alt="" fill sizes="(width >= 64rem) 30vw, 60vw" />
                  </m.div>
                  {reach.regions.map((region, i) => (
                    <span
                      data-loops
                      key={region.name}
                      aria-hidden
                      className="absolute -ml-3 -mt-3 block size-6 lg:-ml-[calc(var(--u)*14)] lg:-mt-[calc(var(--u)*14)] lg:size-[calc(var(--u)*28)]"
                      style={{ left: pct(region.pin[0], MAP[0], MAP[2]), top: pct(region.pin[1], MAP[1], MAP[3]) }}
                    >
                      <m.span variants={pinIn} custom={i} className="relative block size-full">
                        <span className="absolute inset-0 rounded-full bg-[#ff2348]/60 animate-[pin-pulse_2.6s_ease-out_infinite] motion-reduce:animate-none" style={{ animationDelay: `${i * 0.7}s` }} />
                        {/* A white ring, the red, a white heart. */}
                        <span className="absolute inset-0 rounded-full border-[1.5px] border-white/90 bg-[#ff1f45] shadow-[0_0_16px_4px_rgb(255_30_70/0.7)]" />
                        <span className="absolute inset-[30%] rounded-full bg-white shadow-[0_0_6px_rgb(255_255_255/0.9)]" />
                      </m.span>
                    </span>
                  ))}
                </Reveal>

                {/* Regions */}
                <ul className="mt-8 grid gap-4 sm:grid-cols-3 lg:contents">
                  {reach.regions.map((region, i) => (
                    <li key={region.name} className="lg:contents">
                      <Reveal at={CUE.regions[i]} className="h-full lg:contents">
                        <RegionCard region={region} />
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Phones: the wave between the dark and the paper. */}
              <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="-mt-px block h-10 w-full lg:hidden">
                <defs>
                  <linearGradient id="reach-wave" x1="0" x2="1">
                    <stop offset="0" stopColor="#ff1f4f" stopOpacity="0.2" />
                    <stop offset="0.45" stopColor="#ff1f4f" />
                    <stop offset="1" stopColor="#ff1f4f" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0 0H400V14C330 34 250 38 190 24S70 4 0 18Z" fill="#131416" />
                <path d="M0 18C70 4 130 10 190 24S330 34 400 14" fill="none" stroke="url(#reach-wave)" strokeWidth="1.5" />
              </svg>

              {/* The paper part */}
              <div className="focus-ink px-5 pb-16 pt-6 text-[#0d0d0f] sm:px-8 lg:contents">
                <RecentEngagements cues={CUE.recent} />
              </div>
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
