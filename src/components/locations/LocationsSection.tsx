"use client";

import { useRef, type ReactNode } from "react";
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
import { Dumbbell, Handshake, MapPin, Users } from "lucide-react";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { CountUp, Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { locations, type Stat } from "@/data/locations";
import { copyItem, easeStrike, ruleDraw, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { LocationCard } from "./LocationCard";
import { MalaysiaMap } from "./MalaysiaMap";
import { GlassButton } from "@/components/ui/GlassButton";

/*
 * "Where We Work", from the client's mockup, drawn on the hero's grid
 * (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup pixels, on a
 * stage of the mockup's size in the middle of the section. The paper with its
 * misty mountains, the dark gym panel with the athlete, the map's landmasses,
 * the red strokes and the band's paint are cut from the mockup by
 * scripts/extract-locations-art.py; the rest is live.
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const bandIn: Variants = composited({
  enter: { opacity: 0, y: 40, scale: 0.98 },
  center: { opacity: 1, y: 0, scale: 1, transition: { ...settle, duration: 1, staggerChildren: 0.08, delayChildren: 0.2 } },
});
const tileIn: Variants = composited({
  enter: { opacity: 0, scale: 0.55, rotate: -12 },
  center: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 16 } },
});
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.1 } },
});
const iconIn: Variants = composited({
  enter: { opacity: 0, scale: 0.6 },
  center: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 320, damping: 18 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.3,
  intro: 0.4,
  stats: 0.48,
  map: 0.38,
  cards: [0.6, 0.65, 0.7, 0.75],
  band: 0.82,
};

/** The four cards (mockup px: one width, evenly spaced). */
const CARD_SLOTS = [
  "lg:left-[calc(var(--u)*375)]",
  "lg:left-[calc(var(--u)*693.75)]",
  "lg:left-[calc(var(--u)*1012.5)]",
  "lg:left-[calc(var(--u)*1331.25)]",
];

export function LocationsSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The gym panel slides in under its slanted edge; the paper settles; the red strokes come in from the sides.
  const still = reduceMotion ? 0 : 1;
  const panelX = useTransform(t, [0, 1], [`${-9 * still}%`, "0%"]);
  const paperScale = useTransform(t, [0, 1], [1 + 0.06 * still, 1]);
  const brushBl = useTransform(t, [0.35, 1], [`${-65 * still}%`, "0%"]);
  const brushTr = useTransform(t, [0.2, 1], [`${60 * still}%`, "0%"]);

  const { headline, stats, places, cta, art } = locations;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id={locations.id}
            aria-labelledby="locations-heading"
            className="focus-ink relative isolate overflow-hidden bg-[#eef1fa] font-section text-[#141518] lg:stage-fill lg:min-h-[36rem]"
          >
            {/* Desktop: the scene, on the stage and running on past it (see the script). */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*1672)] -translate-x-1/2 -translate-y-1/2 lg:block">
              <m.div
                className="absolute -left-[calc(var(--u)*360)] -top-[calc(var(--u)*200)] h-[calc(var(--u)*1341)] w-[calc(var(--u)*2392)] origin-[70%_60%] will-change-transform"
                style={{ scale: paperScale }}
              >
                <Image src={art.backdrop} alt="" fill sizes="calc(100vw * 1.45)" quality={84} />
              </m.div>
              <m.div
                className="absolute -left-[calc(var(--u)*360)] -top-[calc(var(--u)*200)] z-[1] h-[calc(var(--u)*1341)] w-[calc(var(--u)*1150)] will-change-transform"
                style={{ x: panelX }}
              >
                <Image src={art.panel} alt="" fill sizes="70vw" quality={84} />
              </m.div>
            </div>

            {/* The red strokes, in the screen's corners. */}
            <m.div aria-hidden className="pointer-events-none absolute right-0 top-0 z-[1] aspect-[232/90] w-36 will-change-transform lg:w-[calc(var(--u)*232)]" style={{ x: brushTr }}>
              <Image src={art.brushTr} alt="" fill sizes="(width >= 64rem) 14vw, 36vw" />
            </m.div>
            <m.div aria-hidden className="pointer-events-none absolute bottom-0 left-0 z-[1] hidden aspect-[330/201] w-[calc(var(--u)*330)] will-change-transform lg:block" style={{ x: brushBl }}>
              <Image src={art.brushBl} alt="" fill sizes="20vw" />
            </m.div>

            <div className="relative z-[2] lg:absolute lg:left-1/2 lg:top-1/2 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:-translate-y-1/2">
              {/* The dark part: on phones a block of its own, under the athlete. */}
              <div className="relative isolate overflow-hidden bg-[#141416] px-5 pb-14 pt-[min(72vw,26rem)] text-white sm:px-8 lg:contents">
                <div aria-hidden className="absolute inset-x-0 top-0 -z-10 aspect-[490/470] max-h-[34rem] w-full lg:hidden">
                  <Image src={art.panelPhone} alt="" fill sizes="100vw" className="object-cover object-[62%_18%]" />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(20_20_22/0.1)_22%,rgb(20_20_22/0.88)_64%,#141416_86%)]" />
                </div>

                <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*54)] lg:top-[calc(var(--u)*59.6)]">
                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="whitespace-nowrap font-heading text-[0.8125rem] font-bold uppercase leading-none tracking-[0.16em] sm:text-sm lg:text-[calc(var(--u)*17.4)] lg:tracking-[0.035em]"
                  >
                    <span className="relative inline-block">
                      {locations.eyebrow}
                      <ChevronUnderline variants={ruleWipe} />
                    </span>
                  </m.p>
                  <h2
                    id="locations-heading"
                    className="mt-6 font-heading text-[clamp(2.4rem,11vw,4rem)] font-extrabold italic leading-[1.02] tracking-[-0.03em] lg:-ml-[calc(var(--u)*3)] lg:mt-[calc(var(--u)*9)] lg:text-[calc(var(--u)*67)] lg:leading-[calc(var(--u)*60)] lg:tracking-[-0.055em]"
                  >
                    {headline.lead.map((line) => (
                      <Line key={line}>{line}</Line>
                    ))}
                    {headline.accent.map((line) => (
                      <Line key={line} className="text-[#ec1b24] lg:relative lg:top-[calc(var(--u)*3)] lg:text-[0.92em] lg:tracking-[-0.07em]">
                        {line}
                      </Line>
                    ))}
                  </h2>
                </Reveal>

                <Reveal at={CUE.intro} className="mt-5 lg:absolute lg:left-[calc(var(--u)*56)] lg:top-[calc(var(--u)*352)] lg:mt-0">
                  <m.p
                    variants={copyItem}
                    custom={-1}
                    className="max-w-[34rem] text-[1.0625rem] leading-snug text-white/95 lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*22.2)] lg:leading-[calc(var(--u)*26.8)] lg:tracking-[-0.012em]"
                  >
                    {locations.intro}
                  </m.p>
                  <m.span
                    aria-hidden
                    variants={ruleDraw}
                    className="mt-6 block h-1.5 w-16 origin-left rounded-full bg-[#f0040a] lg:mt-[calc(var(--u)*17)] lg:h-[calc(var(--u)*9)] lg:w-[calc(var(--u)*89)]"
                  />
                </Reveal>

                <Reveal at={CUE.stats} className="mt-7 lg:absolute lg:left-[calc(var(--u)*54)] lg:top-[calc(var(--u)*550)] lg:mt-0">
                  <ul className="grid gap-4 sm:grid-cols-3 lg:block">
                    {stats.map((stat) => (
                      <StatRow key={stat.icon} stat={stat} />
                    ))}
                  </ul>
                </Reveal>
              </div>

              {/* The paper part */}
              <div className="px-5 pb-28 pt-12 sm:px-8 lg:contents">
                <Reveal at={CUE.map}>
                  <MalaysiaMap />
                </Reveal>

                <ul aria-label="Our locations" className="mt-10 grid gap-6 sm:grid-cols-2 lg:contents">
                  {places.map((place, i) => (
                    <li key={place.href} className="lg:contents">
                      <Reveal
                        at={CUE.cards[i]}
                        className={`h-full lg:absolute lg:top-[calc(var(--u)*470)] lg:h-[calc(var(--u)*272)] lg:w-[calc(var(--u)*300)] ${CARD_SLOTS[i]}`}
                      >
                        <LocationCard place={place} />
                      </Reveal>
                    </li>
                  ))}
                </ul>

                {/* Bring DMT to your community */}
                <Reveal at={CUE.band} className="mt-14 lg:absolute lg:left-[calc(var(--u)*465)] lg:top-[calc(var(--u)*785)] lg:mt-0 lg:h-[calc(var(--u)*112)] lg:w-[calc(var(--u)*1067)]">
                  <m.div
                    variants={bandIn}
                    className="relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl bg-[#d8101f] p-6 text-white shadow-[0_18px_36px_-18px_rgb(200_0_20/0.55)] lg:block lg:size-full lg:rounded-[calc(var(--u)*30)] lg:p-0 lg:shadow-[0_calc(var(--u)*14)_calc(var(--u)*30)_calc(var(--u)*-12)_rgb(200_0_20/0.5)]"
                  >
                    <Image src={art.band} alt="" fill sizes="(width >= 64rem) 64vw, 100vw" className="object-cover object-left" />
                    <m.span
                      aria-hidden
                      variants={tileIn}
                      className="relative flex size-14 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#ff4a52,#e81a2c)] shadow-[0_8px_18px_-8px_rgb(90_0_10/0.6)] lg:absolute lg:left-[calc(var(--u)*35)] lg:top-[calc(var(--u)*16)] lg:h-[calc(var(--u)*80)] lg:w-[calc(var(--u)*88)] lg:rounded-[calc(var(--u)*16)]"
                    >
                      <Handshake strokeWidth={1.6} className="size-[60%] lg:size-[calc(var(--u)*54)]" />
                    </m.span>
                    <m.span
                      aria-hidden
                      variants={dividerIn}
                      className="hidden w-[calc(var(--u)*1.5)] bg-white/55 lg:absolute lg:left-[calc(var(--u)*152)] lg:top-[calc(var(--u)*24)] lg:block lg:h-[calc(var(--u)*62)]"
                    />
                    <div className="relative lg:static">
                      <p className="font-heading text-[1.6rem] font-extrabold italic leading-tight tracking-[-0.03em] lg:absolute lg:left-[calc(var(--u)*181)] lg:top-[calc(var(--u)*20.6)] lg:text-[calc(var(--u)*32.6)] lg:leading-none lg:tracking-[-0.04em]">
                        <Line>{cta.title}</Line>
                      </p>
                      <m.p
                        variants={copyItem}
                        custom={1}
                        className="mt-1 text-base leading-snug text-white/95 lg:absolute lg:left-[calc(var(--u)*183)] lg:top-[calc(var(--u)*61.5)] lg:mt-0 lg:whitespace-nowrap lg:text-[calc(var(--u)*22.4)] lg:leading-[calc(var(--u)*27)] lg:tracking-[-0.012em]"
                      >
                        {cta.text}
                      </m.p>
                    </div>
                    <m.div variants={copyItem} custom={-1} className="relative lg:absolute lg:left-[calc(var(--u)*785)] lg:top-[calc(var(--u)*28)]">
                      <GlassButton label={cta.button.label} href={cta.button.href} variant="liquid" />
                    </m.div>
                  </m.div>
                </Reveal>
              </div>
            </div>
          </section>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

const STAT_ICONS = { pin: MapPin, people: Users, dumbbell: Dumbbell };

/** A key figure: its red outline icon, and a line or two beside it. */
function StatRow({ stat }: { stat: Stat }) {
  const Icon = STAT_ICONS[stat.icon];
  return (
    <m.li variants={copyItem} custom={1} className="flex items-center gap-4 lg:h-[calc(var(--u)*73.5)] lg:gap-0">
      <m.span variants={iconIn} className="flex size-11 shrink-0 items-center justify-center text-[#ee1c25] lg:size-[calc(var(--u)*58)]">
        <Icon
          aria-hidden
          strokeWidth={1.55}
          className={stat.icon === "dumbbell" ? "size-[112%] rotate-45" : stat.icon === "pin" ? "size-full" : "size-[92%]"}
        />
      </m.span>
      <p className="text-base leading-tight lg:ml-[calc(var(--u)*19)] lg:text-[calc(var(--u)*21.2)] lg:leading-[calc(var(--u)*24.6)] lg:tracking-[-0.012em]">
        {stat.lines.map((line) => (
          <span
            key={line.text}
            className={`block ${line.figure ? "font-heading text-2xl font-black italic leading-none lg:mb-[calc(var(--u)*5)] lg:text-[calc(var(--u)*27)]" : line.strong ? "font-bold" : ""}`}
          >
            {line.figure ? <CountUp value={Number(line.text)} /> : line.text}
          </span>
        ))}
      </p>
    </m.li>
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
