"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { programmes } from "@/data/programmes";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { ProgrammeCard } from "./ProgrammeCard";
import { GlassButton } from "@/components/ui/GlassButton";

/*
 * "Our Programmes & Services", from the client's mockup, drawn on the hero's
 * grid (1672×941): desktop sizes are `calc(var(--u)*N)`, N in mockup pixels,
 * on a stage of the mockup's size centred on the screen. The paper and the
 * brush strokes are cut from the mockup by scripts/extract-programmes-art.py.
 *
 * One card is highlighted (wider, red): the arrows and dashes move it, as do
 * hovering and focusing a card. On phones the cards are a swiped row and the
 * highlighted card is the one in the middle.
 */

const settle = { duration: 0.9, ease: easeStrike };

/** Lines rise from behind a mask. */
const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const dividerIn: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, duration: 1.1 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = { headline: 0.4, intro: 0.5, cards: [0.54, 0.61, 0.68, 0.75], controls: 0.82 };
/** Hovering a card highlights it after this long (passing over it on the way does not). */
const HOVER_INTENT = 140;

export function ProgrammesSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const pending = useRef(-1);
  const [active, setActive] = useState(0);
  const count = programmes.cards.length;

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The brush strokes sweep in from the left as the section rises.
  const brushTop = useTransform(t, [0.12, 0.85], reduceMotion ? ["0%", "0%"] : ["-42%", "0%"]);
  const brushBottom = useTransform(t, [0.4, 1], reduceMotion ? ["0%", "0%"] : ["-55%", "0%"]);

  /** Phones: bring card `i` to the middle of the row. */
  const scrollToCard = useCallback(
    (i: number) => {
      const track = trackRef.current;
      const card = track?.children[i] as HTMLElement | undefined;
      if (!track || !card) return;
      track.scrollTo({
        left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    },
    [reduceMotion],
  );

  const go = (i: number) => {
    const next = (i + count) % count;
    setActive(next);
    if (!wide) scrollToCard(next);
  };

  // Phones: the card nearest the middle of the row is the highlighted one.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || wide) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const middle = track.scrollLeft + track.clientWidth / 2;
        let nearest = 0;
        let best = Infinity;
        [...track.children].forEach((el, i) => {
          const card = el as HTMLElement;
          const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
          if (d < best) [best, nearest] = [d, i];
        });
        setActive(nearest);
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [wide]);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  // Only a mouse that moves: scrolling the page under a still mouse is no hover,
  // and changing the highlight mid-scroll would redraw every card on each frame.
  const hover = (i: number, e: React.PointerEvent) => {
    if (!wide || i === active || pending.current === i || (!e.movementX && !e.movementY)) return;
    window.clearTimeout(hoverTimer.current);
    pending.current = i;
    hoverTimer.current = window.setTimeout(() => {
      pending.current = -1;
      setActive(i);
    }, HOVER_INTENT);
  };
  const unhover = () => {
    window.clearTimeout(hoverTimer.current);
    pending.current = -1;
  };

  const { headline } = programmes;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <section
            ref={ref}
            id="programme"
            aria-labelledby="programmes-heading"
            className="relative isolate overflow-hidden bg-[#faf6f5] pb-16 font-section text-[#0d0d0f] lg:stage-fill lg:min-h-[36rem] lg:pb-0"
          >
            {/* The paper (desktop), continued off both sides for wide screens. */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[calc(var(--u)*941)] w-[calc(var(--u)*2312)] -translate-x-1/2 -translate-y-1/2 lg:block">
              <Image src={programmes.backdrop.src} alt="" fill sizes="calc(100vw * 1.4)" />
              {/* Screens taller than the mockup: the paper fades out above and below. */}
              <div className="absolute inset-x-0 -top-px hidden h-[12%] bg-[linear-gradient(#faf6f5,transparent)] [@media(max-aspect-ratio:1672/941)]:block" />
              <div className="absolute inset-x-0 -bottom-px hidden h-[12%] bg-[linear-gradient(transparent,#faf6f5)] [@media(max-aspect-ratio:1672/941)]:block" />
            </div>
            {/* The brush strokes keep to the screen's corners. */}
            <m.div
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-[1] aspect-[720/150] w-[min(100vw,34rem)] will-change-transform lg:w-[calc(var(--u)*720)]"
              style={{ x: brushTop }}
            >
              <Image src={programmes.backdrop.brushTop} alt="" fill sizes="(width >= 64rem) 43vw, 100vw" />
            </m.div>
            <m.div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 z-[1] aspect-[440/126] w-[min(70vw,20rem)] will-change-transform lg:w-[calc(var(--u)*440)]"
              style={{ x: brushBottom }}
            >
              <Image src={programmes.backdrop.brushBottom} alt="" fill sizes="(width >= 64rem) 27vw, 70vw" />
            </m.div>

            <div className="relative z-[2] flex flex-col px-5 pt-28 sm:px-8 sm:pt-32 lg:absolute lg:left-1/2 lg:top-1/2 lg:block lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:p-0">
              {/* Intro */}
              <Reveal at={CUE.headline} className="lg:absolute lg:left-[calc(var(--u)*140)] lg:top-[calc(var(--u)*110)]">
                <m.p
                  variants={copyItem}
                  custom={1}
                  className="whitespace-nowrap font-heading text-[0.8125rem] font-medium uppercase leading-none tracking-[0.2em] sm:text-sm lg:text-[calc(var(--u)*19)] lg:tracking-[0.155em]"
                >
                  <span className="relative inline-block">
                    {programmes.eyebrow}
                    <ChevronUnderline variants={ruleWipe} />
                  </span>
                </m.p>
                <h2
                  id="programmes-heading"
                  className="mt-6 font-heading text-[clamp(2.25rem,9.6vw,3.75rem)] font-extrabold italic leading-[1.02] tracking-[-0.025em] lg:mt-[calc(var(--u)*8)] lg:text-[calc(var(--u)*63)] lg:leading-[calc(var(--u)*66)] lg:tracking-[-0.042em]"
                >
                  <Line>
                    {headline.lead} <span className="text-[#e3051b]">{headline.accent}</span>
                  </Line>
                </h2>
              </Reveal>

              <Reveal at={CUE.intro} className="mt-5 lg:absolute lg:left-[calc(var(--u)*1080)] lg:top-[calc(var(--u)*130)] lg:mt-0 lg:flex lg:gap-[calc(var(--u)*35)]">
                <m.span
                  aria-hidden
                  variants={dividerIn}
                  className="hidden w-[1.5px] origin-top bg-[#111] lg:block lg:h-[calc(var(--u)*68)]"
                />
                <m.p
                  variants={copyItem}
                  custom={-1}
                  className="max-w-[30rem] text-[1.0625rem] leading-snug text-[#141414] lg:-mt-[calc(var(--u)*4)] lg:max-w-none lg:whitespace-pre-line lg:text-[max(0.75rem,calc(var(--u)*19.1))] lg:leading-[calc(var(--u)*25.5)]"
                >
                  {programmes.intro}
                </m.p>
              </Reveal>

              {/* The cards */}
              <ul
                ref={trackRef}
                aria-label="Programmes"
                className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-10 py-8 [scrollbar-width:none] sm:-mx-8 sm:px-12 lg:absolute lg:left-[calc(var(--u)*42)] lg:top-[calc(var(--u)*287)] lg:m-0 lg:h-[calc(var(--u)*492)] lg:w-[calc(var(--u)*1591)] lg:snap-none lg:gap-[calc(var(--u)*12.5)] lg:overflow-visible lg:p-0"
              >
                {programmes.cards.map((card, i) => (
                  <li
                    key={card.href}
                    className={`w-[min(78vw,20rem)] shrink-0 snap-center transition-[width] duration-700 ease-strike motion-reduce:transition-none ${
                      active === i ? "lg:w-[calc(var(--u)*446)]" : "lg:w-[calc(var(--u)*369)]"
                    }`}
                  >
                    <Reveal at={CUE.cards[i]} className="h-full">
                      <ProgrammeCard
                        programme={card}
                        active={active === i}
                        onPointerMove={(e) => hover(i, e)}
                        onPointerLeave={unhover}
                        onFocus={() => setActive(i)}
                      />
                    </Reveal>
                  </li>
                ))}
              </ul>

              {/* Controls */}
              <Reveal
                at={CUE.controls}
                className="mt-2 flex flex-col items-center gap-9 lg:contents"
              >
                <m.div
                  variants={copyItem}
                  custom={1}
                  className="flex items-center gap-6 lg:absolute lg:left-[calc(var(--u)*627)] lg:top-[calc(var(--u)*838)] lg:gap-[calc(var(--u)*41)]"
                >
                  <ArrowButton label="Previous programme" onClick={() => go(active - 1)}>
                    <ChevronLeft strokeWidth={2.75} className="size-5 -translate-x-px lg:size-[calc(var(--u)*24)]" />
                  </ArrowButton>
                  <div className="flex items-center gap-2 lg:gap-[calc(var(--u)*8)]">
                    {programmes.cards.map((card, i) => (
                      <button
                        key={card.href}
                        type="button"
                        onClick={() => go(i)}
                        aria-label={`Show ${card.title.replace("\n", " ")}`}
                        aria-current={active === i ? "true" : undefined}
                        className="group/dash py-3 lg:py-[calc(var(--u)*10)]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-strike motion-reduce:transition-none lg:h-[calc(var(--u)*6)] ${
                            active === i
                              ? "w-12 bg-[#e8132b] lg:w-[calc(var(--u)*70)]"
                              : "w-7 bg-[#c4bfc0] group-hover/dash:bg-[#9d9798] lg:w-[calc(var(--u)*44)]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <ArrowButton label="Next programme" onClick={() => go(active + 1)}>
                    <ChevronRight strokeWidth={2.75} className="size-5 translate-x-px lg:size-[calc(var(--u)*24)]" />
                  </ArrowButton>
                </m.div>

                <m.div variants={copyItem} custom={-1} className="lg:absolute lg:left-[calc(var(--u)*1335)] lg:top-[calc(var(--u)*835)]">
                  <GlassButton label={programmes.explore.label} href={programmes.explore.href} variant="liquid" surface="light" />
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

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="btn btn-icon size-11 lg:size-[calc(var(--u)*46)]"
    >
      {children}
    </button>
  );
}
