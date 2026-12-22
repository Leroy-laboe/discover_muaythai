"use client";

import { useRef } from "react";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { impact, type ImpactFigure } from "@/data/impact";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { ImpactFrame } from "./ImpactFrame";
import { LineIcon, type LineIconName } from "@/components/ui/LineIcon";
import { CountUp, Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { GlassButton } from "@/components/ui/GlassButton";

/*
 * "Impact at a Glance", from the client's upgraded mockup
 * (assets/impact/impact-mockup-v2.png, drawn at 1774×887). Desktop
 * sizes are `calc(var(--i)*N)`, N in mockup pixels (--i: see impact-track in
 * globals.css); phones and tablets use fixed sizes.
 */

const settle = { duration: 0.9, ease: easeStrike };

/** Headline lines rise from behind a mask (the extra clears the mask's room for descenders). */
const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
/** The big figure drives in from the right, leaning, and stands up straight. */
const strikeIn: Variants = composited({
  enter: { opacity: 0, x: 90, skewX: -14 },
  center: { opacity: 1, x: 0, skewX: 0, transition: settle },
});
const slideIn: Variants = composited({
  enter: { opacity: 0, x: 36 },
  center: { opacity: 1, x: 0, transition: settle },
});
const tileIn: Variants = composited({
  enter: { opacity: 0, scale: 0.6, rotate: -10 },
  center: { opacity: 1, scale: 1, rotate: 0, transition: { ...settle, duration: 0.8 } },
});
const strokeIn: Variants = {
  enter: { pathLength: 0, opacity: 0 },
  center: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { ...settle, delay: 0.25 },
      opacity: { duration: 0.1, delay: 0.25 },
    },
  },
};
const drawX: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { ...settle, duration: 1.1 } },
});
const cardIn: Variants = composited({
  enter: { opacity: 0, y: 28 },
  center: { opacity: 1, y: 0, transition: { ...settle, staggerChildren: 0.08, delayChildren: 0.1 } },
});
const drawY: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.15 } },
});

/** When each group comes in on desktop (in `t`, see ScrollReveal): all in by the time the section fills the screen. */
const CUE = { copy: 0.35, lead: 0.55, figures: 0.7, last: 0.82 };

export function ImpactSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const trackRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: t } = useScroll({ target: trackRef, offset: ["start end", "start start"] });

  // The photo opens while the section rises (desktop), or as it crosses the screen itself.
  const { scrollYProgress: pass } = useScroll({ target: frameRef, offset: ["start end", "end end"] });
  const opening = useTransform(() => {
    const [rising, passing] = [(t.get() - 0.25) / 0.6, pass.get()];
    if (reduceMotion) return 1;
    return wide ? rising : passing;
  });
  const open = useSpring(opening, { stiffness: 140, damping: 28, mass: 0.6, restDelta: 0.0005 });

  // The corner paint drifts in from its corners.
  const drift = useTransform(t, [0.55, 1], reduceMotion ? [0, 0] : [1, 0]);
  const washTop = useTransform(drift, (d) => `translate(${d * 34}%, ${d * -26}%)`);
  const washOpacity = useTransform(drift, [1, 0], [0, 0.25]);
  const washBottom = useTransform(drift, (d) => `translate(${d * -46}%, ${d * 30}%)`);

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={trackRef}
            aria-labelledby="impact-heading"
            className="impact-track focus-ink relative bg-impact-paper font-section text-impact-ink"
          >
            {/* Links land here. */}
            <span id="our-impact" className="absolute top-0" />

            <div className="impact-paper relative overflow-hidden lg:h-svh">
              <m.div
                aria-hidden
                style={{ transform: washTop, opacity: washOpacity }}
                className="impact-wash-top pointer-events-none absolute right-0 top-0 aspect-[454/260] w-[62vw] sm:w-[46vw] lg:w-[max(25.6vw,calc(var(--i)*454))]"
              />
              <m.div
                aria-hidden
                style={{ transform: washBottom, opacity: washOpacity }}
                className="impact-wash-bottom pointer-events-none absolute bottom-0 left-0 aspect-[300/111] w-[52vw] sm:w-[38vw] lg:w-[max(16.9vw,calc(var(--i)*300))]"
              />

              <div className="relative mx-auto flex w-full max-w-[34rem] flex-col px-5 pb-28 pt-[26vw] sm:max-w-[44rem] sm:px-8 sm:pt-44 lg:absolute lg:inset-x-0 lg:top-1/2 lg:h-[calc(var(--i)*887)] lg:max-w-none lg:-translate-y-1/2 lg:p-0">
                {/* Copy */}
                <Reveal
                  at={CUE.copy}
                  className="relative z-10 lg:absolute lg:left-[calc(max(0px,(100%-120rem)/2)+3rem)] lg:top-[calc(var(--i)*169)] xl:left-[calc(max(0px,(100%-120rem)/2)+4rem)]"
                >
                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="whitespace-nowrap text-[0.8125rem] font-semibold uppercase leading-none tracking-[0.19em] sm:text-base lg:text-[calc(var(--i)*23)] lg:font-medium"
                  >
                    <span className="relative inline-block">
                      {impact.eyebrow}
                      <ChevronUnderline variants={ruleWipe} />
                    </span>
                  </m.p>

                  <h2
                    id="impact-heading"
                    className="mt-6 text-[clamp(2.75rem,13.2vw,5.5rem)] font-black italic leading-none tracking-[-0.025em] text-[#0f0e10] lg:mt-[calc(var(--i)*39)] lg:text-[calc(var(--i)*99.5)] lg:leading-[calc(var(--i)*104)]"
                  >
                    {[impact.headline.lead, impact.headline.accent].map((line, n) => (
                      <span
                        key={line}
                        // The mask has room for descenders and the italic's overhang.
                        className={`-mb-[0.24em] -ml-[0.06em] block overflow-hidden whitespace-nowrap pb-[0.24em] pl-[0.06em] pr-[0.1em] ${
                          n === 1 ? "text-[1.2em] text-[#f9020a]" : ""
                        }`}
                      >
                        <m.span variants={lineIn} className="block">
                          {line}{" "}
                        </m.span>
                      </span>
                    ))}
                  </h2>

                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="mt-7 whitespace-pre-line text-lg font-medium leading-[1.4] text-impact-body sm:text-xl lg:ml-[calc(var(--i)*6)] lg:mt-[calc(var(--i)*34)] lg:text-[calc(var(--i)*33)] lg:leading-[calc(var(--i)*41.5)]"
                  >
                    {impact.body}
                  </m.p>

                  <m.div variants={copyItem} custom={1} className="mt-8 lg:mt-[calc(var(--i)*57)]">
                    <GlassButton
                      label={impact.cta.label}
                      href={impact.cta.href}
                      variant="special"
                      surface="light"
                      className="ml-2 lg:ml-[calc(var(--i)*8)]"
                    />
                  </m.div>
                </Reveal>

                {/* Photo */}
                <div
                  ref={frameRef}
                  className="relative mx-auto mt-12 w-full max-w-[30rem] lg:absolute lg:left-[calc((100%-var(--i)*1774)/2+var(--i)*440)] lg:top-[calc(var(--i)*20)] lg:mt-0 lg:w-[calc(var(--i)*720)] lg:max-w-none"
                >
                  <ImpactFrame open={open} />
                </div>

                {/* Figures */}
                <div className="relative z-10 mt-12 lg:absolute lg:right-[calc((100%-var(--i)*1774)/2*0.6+var(--i)*36)] lg:top-[calc(var(--i)*131)] lg:mt-0 lg:w-[calc(var(--i)*643)]">
                  <Reveal at={CUE.lead} className="lg:h-[calc(var(--i)*245)] lg:pl-[calc(var(--i)*85)]">
                    <m.p
                      variants={strikeIn}
                      className="w-fit origin-bottom-left text-[clamp(6.5rem,32vw,11rem)] font-black italic leading-[0.8] tracking-[-0.04em] text-impact-red lg:text-[calc(var(--i)*190)] lg:leading-[calc(var(--i)*171)]"
                    >
                      {/* Drawn a little taller than the font in the mockup. */}
                      <span className="relative inline-block origin-bottom lg:-top-[calc(var(--i)*5)] lg:scale-y-[1.05]">
                        <CountUp value={impact.lead.value} suffix={impact.lead.suffix} delay={0.25} />
                      </span>
                    </m.p>
                    <p className="mt-3 overflow-hidden pb-[0.1em] text-[2.125rem] font-extrabold italic leading-tight lg:ml-[calc(var(--i)*6)] lg:mt-[calc(var(--i)*-25)] lg:text-[calc(var(--i)*60)] lg:leading-[calc(var(--i)*62)]">
                      <m.span variants={lineIn} className="block">
                        {impact.lead.label}
                      </m.span>
                    </p>
                  </Reveal>

                  {/* Desktop: positions in mockup px from this column's corner (x 1095, y 131). */}
                  <Reveal at={CUE.figures} className="lg:absolute lg:inset-x-0 lg:top-0">
                    <GlowRule className="mt-8 lg:absolute lg:left-[calc(var(--i)*-25)] lg:top-[calc(var(--i)*235.5)] lg:mt-0 lg:w-[calc(var(--i)*660)]" />
                    <m.div
                      variants={cardIn}
                      className="impact-card relative mt-8 flex flex-col gap-7 p-5 sm:flex-row sm:gap-4 lg:absolute lg:left-[calc(var(--i)*-44)] lg:top-[calc(var(--i)*275)] lg:mt-0 lg:block lg:h-[calc(var(--i)*175)] lg:w-[calc(var(--i)*685)] lg:p-0"
                    >
                      <Figure
                        {...impact.figures[0]}
                        className="[--drop:14.5] [--gap:25] [--label:28] sm:flex-1 lg:absolute lg:left-[calc(var(--i)*31.5)] lg:top-[calc(var(--i)*16.5)]"
                      />
                      <m.span
                        aria-hidden
                        variants={drawY}
                        className="absolute left-[calc(var(--i)*347)] top-[calc(var(--i)*21)] hidden h-[calc(var(--i)*135)] w-[calc(var(--i)*1.5)] origin-top bg-[rgb(220_150_158/0.75)] lg:block"
                      />
                      <Figure
                        {...impact.figures[1]}
                        className="[--drop:4.5] [--gap:17] [--label:26] sm:flex-1 lg:absolute lg:left-[calc(var(--i)*383)] lg:top-[calc(var(--i)*16.5)]"
                      />
                    </m.div>
                  </Reveal>

                  <Reveal at={CUE.last} className="lg:absolute lg:inset-x-0 lg:top-0">
                    <m.div
                      variants={cardIn}
                      className="impact-card relative mt-5 p-5 lg:absolute lg:left-[calc(var(--i)*-44)] lg:top-[calc(var(--i)*467)] lg:mt-0 lg:h-[calc(var(--i)*149)] lg:w-[calc(var(--i)*685)] lg:p-0"
                    >
                      <Figure
                        {...impact.figures[2]}
                        className="[--drop:5.5] [--gap:40] [--label:30] lg:absolute lg:left-[calc(var(--i)*25)] lg:top-[calc(var(--i)*19.5)]"
                      />
                    </m.div>
                    {/* Kept clear of the floating contact buttons. */}
                    <m.p
                      variants={copyItem}
                      custom={-1}
                      className="mt-8 text-[0.9375rem] italic text-impact-body lg:absolute lg:right-[calc(var(--i)*25)] lg:top-[calc(var(--i)*655)] lg:mt-0 lg:whitespace-nowrap lg:text-[max(0.75rem,calc(var(--i)*21))]"
                    >
                      {impact.note}
                    </m.p>
                  </Reveal>
                </div>
              </div>
            </div>
          </section>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

/** The line under "Youth Reached": red, brightening to white at its middle, with a soft glow; draws out from the middle. */
function GlowRule({ className }: { className: string }) {
  return (
    <m.span
      aria-hidden
      variants={drawX}
      className={`block h-px w-full origin-center bg-[linear-gradient(90deg,transparent,rgb(255_170_180/0.45)_18%,rgb(255_70_90)_38%,#fff_46%,#fff_51%,rgb(255_50_72)_59%,rgb(255_160_170/0.45)_82%,transparent)] shadow-[0_0_8px_1px_rgb(255_40_64/0.55)] lg:h-[max(1.5px,calc(var(--i)*2))] ${className}`}
    />
  );
}

type FigureProps = ImpactFigure & {
  icon: LineIconName;
  className: string;
};

/**
 * Icon tile, number, label. Desktop, in mockup px: --drop, how far the number
 * starts below the tile's top; --gap, from the tile to the number; --label, the label's size.
 */
function Figure({ value, suffix, label, icon, className }: FigureProps) {
  return (
    <div className={`flex items-center gap-5 lg:items-start lg:gap-[calc(var(--i)*var(--gap))] ${className}`}>
      <m.span
        variants={tileIn}
        className="flex size-[4.75rem] shrink-0 items-center justify-center rounded-[1.25rem] bg-[linear-gradient(180deg,#fff,#fff5f5_40%,#fde5e7)] text-impact-red shadow-[0_12px_22px_-10px_rgb(225_30_55/0.42),0_2px_6px_rgb(90_40_40/0.06),inset_0_-3px_8px_rgb(255_110_125/0.25)] lg:size-[calc(var(--i)*104)] lg:rounded-[calc(var(--i)*26)] lg:shadow-[0_calc(var(--i)*12)_calc(var(--i)*22)_calc(var(--i)*-10)_rgb(225_30_55/0.42),0_calc(var(--i)*2)_calc(var(--i)*6)_rgb(90_40_40/0.06),inset_0_calc(var(--i)*-3)_calc(var(--i)*8)_rgb(255_110_125/0.25)]"
      >
        <LineIcon name={icon} variants={strokeIn} className="w-11 lg:w-[calc(var(--i)*65)]" />
      </m.span>
      <m.dl variants={slideIn} className="flex flex-col-reverse lg:pt-[calc(var(--i)*var(--drop))]">
        <dt className="mt-1.5 text-lg font-medium leading-[1.2] text-[#141518] lg:mt-[calc(var(--i)*9)] lg:whitespace-pre-line lg:text-[calc(var(--i)*var(--label))] lg:leading-[calc(var(--i)*33)]">
          {label}
        </dt>
        <dd className="text-[2.75rem] font-black leading-[0.75] tracking-[-0.02em] text-[#111214] lg:text-[calc(var(--i)*70)] lg:leading-[calc(var(--i)*53)]">
          <CountUp value={value} suffix={suffix} />
        </dd>
      </m.dl>
    </div>
  );
}
