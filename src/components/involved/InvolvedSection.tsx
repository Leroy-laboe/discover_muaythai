"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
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
import { involved } from "@/data/involved";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { InvolvedIcon } from "./InvolvedIcon";
import { WayCard } from "./WayCard";

/*
 * "Get Involved", from the client's mockup, drawn on the hero's grid
 * (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup pixels, on a
 * stage of the mockup's size at the top of the section. The high-five photo
 * with its red strokes, the cards' photos (and the red card's body), and the
 * corner strokes are cut from the mockup by scripts/extract-involved-art.py;
 * the rest is live.
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const stripIn: Variants = composited({
  enter: { opacity: 0, y: 36 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1, staggerChildren: 0.06, delayChildren: 0.15 } },
});
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: settle },
});
const groupIn: Variants = composited({
  enter: { opacity: 0, y: 12 },
  center: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeStrike } },
});
const iconIn: Variants = composited({
  enter: { opacity: 0, scale: 0.6 },
  center: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 320, damping: 18 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.3,
  intro: 0.4,
  cards: [0.55, 0.6, 0.65],
  strip: 0.8,
};

/** The three cards' boxes (mockup px): the red one is a little wider and taller. */
const CARD_BOXES = [
  "lg:left-[calc(var(--u)*42)] lg:top-[calc(var(--u)*305)] lg:h-[calc(var(--u)*476)] lg:w-[calc(var(--u)*510)]",
  "lg:left-[calc(var(--u)*570)] lg:top-[calc(var(--u)*303)] lg:h-[calc(var(--u)*481)] lg:w-[calc(var(--u)*532)] lg:z-[1]",
  "lg:left-[calc(var(--u)*1120)] lg:top-[calc(var(--u)*305)] lg:h-[calc(var(--u)*476)] lg:w-[calc(var(--u)*511)]",
];

/** The strip's dividers and the centres of its five groups (mockup px, from the strip's left edge). */
const STRIP_RULES = [484, 675, 851, 1056, 1246];
const STRIP_CENTRES = [579.5, 763, 953.5, 1151, 1348];

export function InvolvedSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The photo slides in under its curved edge; the red strokes in the corners come in from the sides.
  const still = reduceMotion ? 0 : 1;
  const photoX = useTransform(t, [0, 1], [`${8 * still}%`, "0%"]);
  const brushBl = useTransform(t, [0.45, 1], [`${-70 * still}%`, "0%"]);
  const brushBr = useTransform(t, [0.45, 1], [`${70 * still}%`, "0%"]);

  const { headline, photo, ways, who, art } = involved;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id={involved.id}
            aria-labelledby="involved-heading"
            className="focus-ink relative isolate overflow-hidden bg-[#fdfdfe] font-section text-[#141518] lg:stage-fill lg:min-h-[36rem]"
          >
            {/* Desktop: the photo, from its place on the stage's grid to the screen's right edge
                (on wider screens it grows with that width: the mask fades it out behind the cards). */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*1672)] -translate-x-1/2 lg:block">
              <m.div
                className="absolute left-[calc(var(--u)*740)] top-0 aspect-[931/306] w-[calc(50vw+var(--u)*96)] origin-top-right will-change-transform [mask-image:linear-gradient(to_bottom,#000_calc(var(--u)*318),transparent_calc(var(--u)*360))]"
                style={{ x: photoX }}
              >
                <Image src={photo.src} alt="" fill sizes="62vw" quality={85} />
              </m.div>
            </div>

            {/* The red strokes, in the screen's bottom corners. */}
            <m.div aria-hidden className="pointer-events-none absolute bottom-0 left-0 z-[1] aspect-[140/151] w-16 will-change-transform lg:w-[calc(var(--u)*140)]" style={{ x: brushBl }}>
              <Image src={art.brushBl} alt="" fill sizes="(width >= 64rem) 9vw, 4rem" />
            </m.div>
            <m.div aria-hidden className="pointer-events-none absolute bottom-0 right-0 z-[1] aspect-square w-16 will-change-transform lg:w-[calc(var(--u)*151)]" style={{ x: brushBr }}>
              <Image src={art.brushBr} alt="" fill sizes="(width >= 64rem) 9vw, 4rem" />
            </m.div>

            <div className="relative z-[2] px-5 pb-20 pt-14 sm:px-8 lg:absolute lg:left-1/2 lg:top-0 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:p-0">
              <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*78)] lg:top-[calc(var(--u)*41)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="whitespace-nowrap font-heading text-[0.8125rem] font-extrabold uppercase leading-none tracking-[0.16em] sm:text-sm lg:text-[calc(var(--u)*18.5)] lg:tracking-[0.045em]"
                >
                  <span className="relative inline-block">
                    {involved.eyebrow}
                    <ChevronUnderline variants={ruleWipe} />
                  </span>
                </m.p>
                <h2
                  id="involved-heading"
                  className="mt-6 font-heading text-[clamp(2.4rem,11vw,4rem)] font-extrabold italic leading-[1.02] tracking-[-0.035em] lg:-ml-[calc(var(--u)*1)] lg:mt-[calc(var(--u)*18)] lg:text-[calc(var(--u)*76)] lg:leading-none lg:tracking-[-0.05em]"
                >
                  <Line>
                    {headline.lead}{" "}
                    <span className="text-[#ec1b24] lg:relative lg:top-[0.02em] lg:-ml-[0.13em] lg:text-[0.9em] lg:tracking-[-0.1em]">{headline.accent}</span>
                  </Line>
                </h2>
              </Reveal>

              <Reveal at={CUE.intro} className="mt-5 lg:absolute lg:left-[calc(var(--u)*80)] lg:top-[calc(var(--u)*166)] lg:mt-0">
                <m.p
                  variants={copyItem}
                  custom={-1}
                  className="max-w-[34rem] text-[1.0625rem] leading-snug text-[#1a1b1e] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*26.5)] lg:leading-[calc(var(--u)*32.6)] lg:tracking-[-0.012em]"
                >
                  {involved.intro}
                </m.p>
              </Reveal>

              {/* Phones: the photo in a box of its own. */}
              <div className="relative mt-8 aspect-[7/3] overflow-hidden rounded-2xl shadow-[0_14px_30px_-16px_rgb(0_0_0/0.4)] lg:hidden">
                <Image src={photo.mobile} alt={photo.alt} fill sizes="100vw" className="object-cover" />
              </div>

              <ul aria-label="Ways to get involved" className="mt-10 grid gap-7 md:grid-cols-2 lg:contents">
                {ways.map((way, i) => (
                  <li key={way.title} className="last:md:col-span-2 last:md:mx-auto last:md:w-[calc(50%-0.875rem)] lg:contents">
                    <Reveal at={CUE.cards[i]} className={`h-full lg:absolute ${CARD_BOXES[i]}`}>
                      <WayCard way={way} />
                    </Reveal>
                  </li>
                ))}
              </ul>

              {/* Who can get involved */}
              <Reveal at={CUE.strip} className="mt-12 lg:absolute lg:left-[calc(var(--u)*105)] lg:top-[calc(var(--u)*817)] lg:mt-0 lg:h-[calc(var(--u)*95)] lg:w-[calc(var(--u)*1461)]">
                <m.div
                  variants={stripIn}
                  className="relative rounded-3xl bg-[linear-gradient(90deg,#fdf1f3,#feeaec)] p-6 shadow-[0_10px_26px_-18px_rgb(200_0_30/0.35)] lg:size-full lg:rounded-[calc(var(--u)*40)] lg:p-0"
                >
                  <div className="flex items-center gap-4 lg:static">
                    <m.span aria-hidden variants={iconIn} className="block size-12 shrink-0 text-[#e8101f] lg:absolute lg:left-[calc(var(--u)*48)] lg:top-[calc(var(--u)*10)] lg:h-[calc(var(--u)*72)] lg:w-[calc(var(--u)*84)]">
                      <InvolvedIcon name="people" strokeWidth={1.7} className="size-full" />
                    </m.span>
                    <h3 className="font-heading text-[1.35rem] font-extrabold italic leading-tight tracking-[-0.035em] lg:absolute lg:left-[calc(var(--u)*150)] lg:top-[calc(var(--u)*30)] lg:whitespace-nowrap lg:text-[calc(var(--u)*26)] lg:leading-none lg:tracking-[-0.055em]">
                      <Line>{who.heading}</Line>
                    </h3>
                  </div>
                  {STRIP_RULES.map((x) => (
                    <m.span
                      key={x}
                      aria-hidden
                      variants={dividerIn}
                      className="absolute top-[calc(var(--u)*23)] hidden h-[calc(var(--u)*50)] w-px bg-[#d9c9cc] lg:block"
                      style={{ left: `calc(var(--u) * ${x})` }}
                    />
                  ))}
                  <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 lg:contents">
                    {who.groups.map((g, i) => (
                      <m.li
                        key={g.label}
                        variants={groupIn}
                        className="flex flex-col items-center gap-1.5 text-center text-[0.8125rem] font-medium leading-tight lg:absolute lg:left-[var(--x)] lg:top-[calc(var(--u)*17)] lg:w-[calc(var(--u)*170)] lg:-translate-x-1/2 lg:gap-[calc(var(--u)*7)] lg:text-[calc(var(--u)*20.4)] lg:leading-none lg:tracking-[-0.02em]"
                        style={{ "--x": `calc(var(--u) * ${STRIP_CENTRES[i]})` } as CSSProperties}
                      >
                        <m.span aria-hidden variants={iconIn} className="block size-7 text-[#e8101f] lg:size-[calc(var(--u)*33)]">
                          <InvolvedIcon name={g.icon} strokeWidth={1.8} className="size-full" />
                        </m.span>
                        {g.label}
                      </m.li>
                    ))}
                  </ul>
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
function Line({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`-mb-[0.2em] -ml-[0.06em] block overflow-hidden pb-[0.2em] pl-[0.06em] pr-[0.12em] lg:whitespace-nowrap ${className}`}>
      <m.span variants={lineIn} className="block">
        {children}
      </m.span>
    </span>
  );
}
