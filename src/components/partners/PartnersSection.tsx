"use client";

import { useRef, type ReactNode } from "react";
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
import { ArrowRight, ChevronLeft, ChevronRight, Handshake } from "lucide-react";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { partners } from "@/data/partners";
import { copyItem, easeStrike, ruleDraw, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { CollaborationCard } from "./CollaborationCard";
import { LogoMarquee } from "./LogoMarquee";
import { useRowScroll } from "./useRowScroll";
import { GlassButton } from "@/components/ui/GlassButton";

/*
 * "Our Partners & Collaborators", from the client's mockup, drawn on the
 * hero's grid (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup
 * pixels, on a stage of the mockup's size at the top of the section (the
 * photo runs off its top). The photo, the red strokes and the band's paint are
 * cut from the mockup by scripts/extract-partners-art.py; the rest is live.
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const stripIn: Variants = composited({
  enter: { opacity: 0, y: 36 },
  center: { opacity: 1, y: 0, transition: { ...settle, staggerChildren: 0.08, delayChildren: 0.2 } },
});
const logosIn: Variants = composited({
  enter: { opacity: 0, x: 60 },
  center: { opacity: 1, x: 0, transition: { duration: 0.9, ease: easeStrike } },
});
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, delay: 0.1 } },
});
const bandIn: Variants = composited({
  enter: { opacity: 0, y: 40, scale: 0.98 },
  center: { opacity: 1, y: 0, scale: 1, transition: { ...settle, duration: 1, staggerChildren: 0.08, delayChildren: 0.2 } },
});
const tileIn: Variants = composited({
  enter: { opacity: 0, scale: 0.55, rotate: -12 },
  center: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 16 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.34,
  intro: 0.42,
  strip: 0.5,
  featured: 0.58,
  cards: [0.62, 0.67, 0.72],
  band: 0.8,
};

export function PartnersSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);
  const { ref: rowRef, prev, next, step } = useRowScroll<HTMLUListElement>();

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The photo slides in under its brushed edge; the red strokes in the corners come in from the sides.
  const still = reduceMotion ? 0 : 1;
  const photoX = useTransform(t, [0, 1], [`${7 * still}%`, "0%"]);
  const brushBl = useTransform(t, [0.35, 1], [`${-65 * still}%`, "0%"]);
  const brushBr = useTransform(t, [0.35, 1], [`${65 * still}%`, "0%"]);

  const { headline, strip, featured, collaborations, cta, art, photo } = partners;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id={partners.id}
            aria-labelledby="partners-heading"
            className="focus-ink relative isolate overflow-hidden bg-[#fdfcfd] font-section text-[#16171a] lg:stage-fill lg:min-h-[36rem]"
          >
            {/* Desktop: the photo, from its place on the stage's grid to the screen's right edge
                (on screens wider than the mockup it is scaled up to reach it; its foot fades out
                where it shows past the end of the logo strip: the mask fades it from the strip's
                top line down, so nothing above the strip changes). */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 z-[1] hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*1672)] -translate-x-1/2 lg:block">
              <m.div className="absolute left-[calc(var(--u)*600)] top-0 aspect-[1071/346] w-[calc(50vw+var(--u)*236)] will-change-transform [mask-image:linear-gradient(to_bottom,#000_calc(var(--u)*335),transparent)]" style={{ x: photoX }}>
                <Image src={photo.src} alt="" fill sizes="70vw" quality={85} />
              </m.div>
            </div>

            {/* The red strokes in the bottom corners, at the screen's corners. */}
            <m.div aria-hidden className="pointer-events-none absolute bottom-0 left-0 z-[1] aspect-[125/151] w-16 will-change-transform lg:w-[calc(var(--u)*125)]" style={{ x: brushBl }}>
              <Image src={art.brushBl} alt="" fill sizes="(width >= 64rem) 8vw, 16vw" />
            </m.div>
            <m.div aria-hidden className="pointer-events-none absolute bottom-0 right-0 z-[1] aspect-square w-20 will-change-transform lg:w-[calc(var(--u)*141)]" style={{ x: brushBr }}>
              <Image src={art.brushBr} alt="" fill sizes="(width >= 64rem) 9vw, 20vw" />
            </m.div>

            <div className="relative z-[2] px-5 pb-28 pt-24 sm:px-8 sm:pt-28 lg:absolute lg:left-1/2 lg:top-0 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:p-0">
              <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*86)] lg:top-[calc(var(--u)*31)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="whitespace-nowrap font-heading text-[0.75rem] font-bold uppercase leading-none tracking-[0.16em] text-[#121316] sm:text-sm lg:text-[calc(var(--u)*17.5)] lg:tracking-[0.06em]"
                >
                  <span className="relative inline-block">
                    {partners.eyebrow}
                    <ChevronUnderline variants={ruleWipe} />
                  </span>
                </m.p>
                <h2
                  id="partners-heading"
                  className="mt-6 font-heading text-[clamp(2.1rem,9vw,3.75rem)] font-black italic leading-[1.04] tracking-[-0.03em] text-[#0b0c0f] lg:-ml-[calc(var(--u)*4)] lg:mt-[calc(var(--u)*17.6)] lg:text-[calc(var(--u)*64)] lg:leading-[calc(var(--u)*66)] lg:tracking-[-0.06em]"
                >
                  <Line>{headline.lead}</Line>{" "}
                  <Line className="text-[#e90014] lg:text-[1.04em] lg:tracking-[-0.05em]">{headline.accent}</Line>
                </h2>
              </Reveal>

              <Reveal at={CUE.intro} className="mt-5 lg:absolute lg:left-[calc(var(--u)*84)] lg:top-[calc(var(--u)*217.8)] lg:mt-0">
                <m.p
                  variants={copyItem}
                  custom={-1}
                  className="max-w-[34rem] text-[1.0625rem] leading-snug lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*24)] lg:leading-[calc(var(--u)*26.5)] lg:tracking-[-0.012em]"
                >
                  {partners.intro}
                </m.p>
              </Reveal>

              {/* Phones: the photo in a box of its own. */}
              <Reveal at={CUE.intro} className="mt-8 lg:hidden">
                <m.div variants={copyItem} custom={1} className="relative aspect-[660/335] overflow-hidden rounded-2xl">
                  <Image src={photo.mobile} alt={photo.alt} fill sizes="100vw" className="object-cover" />
                </m.div>
              </Reveal>

              {/* The organisations */}
              <Reveal at={CUE.strip} className="mt-6 lg:absolute lg:left-[calc(var(--u)*56)] lg:top-[calc(var(--u)*335)] lg:mt-0 lg:h-[calc(var(--u)*114)] lg:w-[calc(var(--u)*1563)]">
                <m.div
                  variants={stripIn}
                  className="relative rounded-2xl bg-white p-5 shadow-[0_12px_32px_-14px_rgb(30_16_20/0.2)] lg:size-full lg:rounded-[calc(var(--u)*30)] lg:p-0 lg:shadow-[0_calc(var(--u)*10)_calc(var(--u)*30)_calc(var(--u)*-8)_rgb(30_16_20/0.16)]"
                >
                  <m.h3
                    variants={copyItem}
                    custom={1}
                    className="relative w-fit whitespace-pre-line pb-3 text-lg font-bold leading-tight text-[#111214] lg:absolute lg:left-[calc(var(--u)*44)] lg:top-[calc(var(--u)*24.25)] lg:pb-0 lg:text-[calc(var(--u)*25)] lg:leading-[calc(var(--u)*27)] lg:tracking-[-0.012em]"
                  >
                    {strip.heading}
                  </m.h3>
                  <m.span
                    aria-hidden
                    variants={ruleDraw}
                    className="block h-1 w-12 origin-left rounded-full bg-[#f2091a] lg:absolute lg:left-[calc(var(--u)*43)] lg:top-[calc(var(--u)*87)] lg:h-[calc(var(--u)*5)] lg:w-[calc(var(--u)*60)]"
                  />
                  {/* The rule after the heading stays; the logos glide past it. */}
                  <m.span
                    aria-hidden
                    variants={dividerIn}
                    className="hidden w-[calc(var(--u)*1.5)] bg-[#dcdcdf] lg:absolute lg:left-[calc(var(--u)*313.5)] lg:top-[calc(var(--u)*27)] lg:block lg:h-[calc(var(--u)*60)]"
                  />
                  <m.div
                    variants={logosIn}
                    className="mt-5 h-16 sm:h-20 lg:absolute lg:inset-y-0 lg:left-[calc(var(--u)*322)] lg:right-[calc(var(--u)*24)] lg:mt-0 lg:h-auto"
                  >
                    <LogoMarquee organisations={strip.organisations} className="h-full" />
                  </m.div>
                </m.div>
              </Reveal>

              {/* Featured collaborations */}
              <Reveal at={CUE.featured} className="mt-12 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 lg:contents">
                <h3 className="font-heading text-[1.625rem] font-extrabold italic leading-tight tracking-[-0.03em] text-[#111214] lg:absolute lg:left-[calc(var(--u)*58)] lg:top-[calc(var(--u)*481.2)] lg:text-[calc(var(--u)*35.2)] lg:leading-none lg:tracking-[-0.045em]">
                  <Line>{featured.heading}</Line>
                </h3>
                <m.div variants={copyItem} custom={-1} className="lg:absolute lg:right-[calc(var(--u)*53)] lg:top-[calc(var(--u)*478.45)] lg:flex lg:items-center">
                  {/* Desktop: three cards are in view; the arrows bring on the rest. */}
                  <div role="group" aria-label="Scroll the collaborations" className="mr-[calc(var(--u)*34)] hidden gap-[calc(var(--u)*12)] lg:flex">
                    <ArrowButton label="Previous collaborations" disabled={!prev} onClick={() => step(-1)}>
                      <ChevronLeft strokeWidth={2.2} className="size-[50%]" />
                    </ArrowButton>
                    <ArrowButton label="More collaborations" disabled={!next} onClick={() => step(1)}>
                      <ChevronRight strokeWidth={2.2} className="size-[50%]" />
                    </ArrowButton>
                  </div>
                  <Link
                    href={featured.viewAll.href}
                    className="group/all inline-flex items-center gap-2 whitespace-nowrap rounded-md text-[0.9375rem] font-semibold text-[#ee0b19] transition-colors hover:text-[#b8000c] lg:gap-[calc(var(--u)*12)] lg:text-[max(0.75rem,calc(var(--u)*21.4))] lg:leading-none lg:tracking-[-0.015em]"
                  >
                    {featured.viewAll.label}
                    <ArrowRight aria-hidden strokeWidth={2.2} className="size-[1.1em] transition-transform duration-300 ease-strike group-hover/all:translate-x-1" />
                  </Link>
                </m.div>
              </Reveal>

              {/* Desktop: a row the width of the stage, the cards on the mockup's grid (46 in from
                  the left, 516.67 wide, 16.67 apart), scrolled a card at a time. It reaches 26 above
                  and below the cards, for their lift and shadow; its edges fade out, so a card going
                  by never shows outside the mockup's margins. */}
              <ul
                ref={rowRef}
                aria-label={featured.heading}
                className="mt-5 grid gap-4 lg:absolute lg:inset-x-0 lg:top-[calc(var(--u)*511)] lg:mt-0 lg:flex lg:h-[calc(var(--u)*270)] lg:snap-x lg:snap-mandatory lg:gap-[calc(var(--u)*16.67)] lg:overflow-x-auto lg:overscroll-x-contain lg:py-[calc(var(--u)*26)] lg:pl-[calc(var(--u)*46)] lg:pr-[calc(var(--u)*42.67)] lg:scroll-pl-[calc(var(--u)*46)] lg:[mask-image:linear-gradient(90deg,transparent_calc(var(--u)*26),#000_calc(var(--u)*46),#000_calc(100%-var(--u)*42.67),transparent_calc(100%-var(--u)*26))] lg:[scrollbar-width:none]"
              >
                {collaborations.map((item, i) => (
                  <li key={item.href} className="lg:h-full lg:w-[calc(var(--u)*516.67)] lg:shrink-0 lg:snap-start">
                    <Reveal at={CUE.cards[Math.min(i, CUE.cards.length - 1)]} className="h-full">
                      <CollaborationCard item={item} />
                    </Reveal>
                  </li>
                ))}
              </ul>

              {/* Become a partner */}
              <Reveal at={CUE.band} className="mt-12 lg:absolute lg:left-[calc(var(--u)*118)] lg:top-[calc(var(--u)*785)] lg:mt-0 lg:h-[calc(var(--u)*124)] lg:w-[calc(var(--u)*1439)]">
                <m.div
                  variants={bandIn}
                  className="relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl bg-[#d8101f] p-6 text-white shadow-[0_18px_36px_-18px_rgb(200_0_20/0.55)] lg:block lg:size-full lg:rounded-[calc(var(--u)*25)] lg:p-0 lg:shadow-none"
                >
                  <Image src={art.band} alt="" fill sizes="(width >= 64rem) 86vw, 100vw" className="object-cover object-left" />
                  <m.span
                    aria-hidden
                    variants={tileIn}
                    className="relative flex size-14 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#fd4a4c,#e8202f)] shadow-[0_8px_18px_-8px_rgb(90_0_10/0.6)] lg:absolute lg:left-[calc(var(--u)*109)] lg:top-[calc(var(--u)*17)] lg:size-[calc(var(--u)*90)] lg:rounded-[calc(var(--u)*17)]"
                  >
                    <Handshake strokeWidth={1.6} className="size-[60%]" />
                  </m.span>
                  <m.span
                    aria-hidden
                    variants={dividerIn}
                    className="hidden w-[calc(var(--u)*1.5)] bg-white/55 lg:absolute lg:left-[calc(var(--u)*232)] lg:top-[calc(var(--u)*27)] lg:block lg:h-[calc(var(--u)*67)]"
                  />
                  <div className="relative lg:static">
                    <p className="font-heading text-[1.75rem] font-extrabold italic leading-tight tracking-[-0.03em] lg:absolute lg:left-[calc(var(--u)*265)] lg:top-[calc(var(--u)*19.6)] lg:text-[calc(var(--u)*43.8)] lg:leading-none lg:tracking-[-0.045em]">
                      <Line>{cta.title}</Line>
                    </p>
                    <m.p
                      variants={copyItem}
                      custom={1}
                      className="mt-1 text-base leading-snug text-white/95 lg:absolute lg:left-[calc(var(--u)*268)] lg:top-[calc(var(--u)*68.65)] lg:mt-0 lg:whitespace-nowrap lg:text-[calc(var(--u)*23.3)] lg:leading-[calc(var(--u)*27)] lg:tracking-[-0.012em]"
                    >
                      {cta.text}
                    </m.p>
                  </div>
                  <m.div variants={copyItem} custom={-1} className="relative lg:absolute lg:left-[calc(var(--u)*1066)] lg:top-[calc(var(--u)*34)]">
                    <GlassButton label={cta.button.label} href={cta.button.href} variant="liquid" />
                  </m.div>
                </m.div>
              </Reveal>
            </div>
          </section>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

/** One of the row's arrows; at the row's end it fades and does nothing. */
function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="btn btn-icon size-[calc(var(--u)*40)] transition-opacity disabled:bg-[#141519] disabled:text-white disabled:opacity-25"
    >
      {children}
    </button>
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
