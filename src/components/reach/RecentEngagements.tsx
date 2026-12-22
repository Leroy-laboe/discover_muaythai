"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMediaQuery } from "@/components/hero/HeroLife";
import { Reveal } from "@/components/ui/ScrollReveal";
import { reach, type Engagement } from "@/data/reach";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";

const settle = { duration: 0.9, ease: easeStrike };

const cardIn: Variants = composited({
  enter: { opacity: 0, y: 46 },
  center: { opacity: 1, y: 0, transition: settle },
});
const photoIn: Variants = composited({
  enter: { scale: 1.16 },
  center: { scale: 1, transition: { ...settle, duration: 1.4 } },
});
const ruleIn: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { ...settle, duration: 1.1, delay: 0.2 } },
});

/** Desktop: one card's step along the row, in mockup px (467 wide, 21 apart). */
const STEP = 488;
const SLIDE_MS = 700;

/*
 * "Recent Engagements": three cards in view on desktop. The arrows move the
 * row by one card and it goes round: the row is drawn twice, and when it has
 * moved a whole set along it jumps back (the same cards, so nothing shows).
 * Phones: a swiped row, one card at a time.
 */
export function RecentEngagements({ cues }: { cues: { heading: number; cards: number[]; controls: number } }) {
  const { recent } = reach;
  const count = recent.cards.length;
  const wide = useMediaQuery("(min-width: 64rem)");
  const trackRef = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState(0);
  const [sliding, setSliding] = useState(true);
  const [current, setCurrent] = useState(0); // phones

  // Back from the copies to the same cards in the first set, without a slide.
  useEffect(() => {
    if (pos < count) return;
    const timer = window.setTimeout(() => {
      setSliding(false);
      setPos((p) => p - count);
    }, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [pos, count]);
  useEffect(() => {
    if (sliding) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setSliding(true)));
    return () => cancelAnimationFrame(frame);
  }, [sliding]);

  const scrollToCard = useCallback((i: number) => {
    const track = trackRef.current;
    const card = track?.children[i] as HTMLElement | undefined;
    if (!track || !card) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, []);

  const slideTo = (target: number) => {
    setSliding(true);
    setPos(target);
  };
  const go = (step: 1 | -1) => {
    if (!wide) return scrollToCard((current + step + count) % count);
    if (pos + step < 0 || pos + step > count) {
      // Past either end: hop to the same cards in the other set, then slide.
      const from = pos < count ? pos + count : pos - count;
      setSliding(false);
      setPos(from);
      requestAnimationFrame(() => requestAnimationFrame(() => slideTo(from + step)));
      return;
    }
    slideTo(pos + step);
  };
  const goTo = (i: number) => (wide ? slideTo(i) : scrollToCard(i));

  // Phones: the card nearest the middle.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const middle = track.scrollLeft + track.clientWidth / 2;
        let nearest = 0;
        let best = Infinity;
        [...track.children].slice(0, count).forEach((el, i) => {
          const card = el as HTMLElement;
          const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
          if (d < best) [best, nearest] = [d, i];
        });
        setCurrent(nearest);
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [count]);

  const dash = pos % count;

  return (
    <>
      <Reveal
        at={cues.heading}
        className="flex items-end justify-between gap-4 lg:absolute lg:items-center lg:left-[calc(var(--u)*78)] lg:right-[calc(var(--u)*80)] lg:top-[calc(var(--u)*620)]"
      >
        <div className="flex items-center gap-[calc(var(--u)*29)]">
          <h3 className="overflow-hidden pr-[0.12em] font-heading text-[1.625rem] font-extrabold italic leading-tight tracking-[-0.02em] text-[#0d0d0f] lg:text-[calc(var(--u)*27.2)] lg:leading-[calc(var(--u)*36)]">
            <m.span variants={copyItem} custom={1} className="block">
              {recent.heading}
            </m.span>
          </h3>
          <m.span aria-hidden variants={ruleIn} className="hidden h-[calc(var(--u)*6)] w-[calc(var(--u)*96)] origin-left rounded-full bg-[#e8132b] sm:block" />
        </div>
        <m.div variants={copyItem} custom={-1} className="lg:-mt-[calc(var(--u)*6)]">
          <Link
            href={recent.viewAll.href}
            className="group/all inline-flex items-center gap-2 whitespace-nowrap text-[0.9375rem] font-semibold text-[#111] transition-colors hover:text-[#e3051b] lg:gap-[calc(var(--u)*8)] lg:text-[max(0.75rem,calc(var(--u)*18.6))]"
          >
            {recent.viewAll.label}
            <ArrowRight aria-hidden strokeWidth={2} className="size-[1.1em] transition-transform duration-300 ease-strike group-hover/all:translate-x-1" />
          </Link>
        </m.div>
      </Reveal>

      {/* The row: phones scroll it; desktop slides it inside a window three cards wide. */}
      <div className="-mx-5 mt-6 sm:-mx-8 lg:absolute lg:left-[calc(var(--u)*105)] lg:top-[calc(var(--u)*666)] lg:m-0 lg:h-[calc(var(--u)*220)] lg:w-[calc(var(--u)*1463)] lg:overflow-hidden">
        <ul
          ref={trackRef}
          aria-label={recent.heading}
          className={`flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 pt-2 [scrollbar-width:none] sm:px-8 lg:snap-none lg:gap-[calc(var(--u)*21)] lg:overflow-visible lg:px-[calc(var(--u)*10)] lg:pb-0 lg:pt-[calc(var(--u)*10)] lg:will-change-transform lg:[translate:calc(var(--u)*var(--shift))_0] ${
            sliding ? "lg:transition-[translate] lg:duration-700 lg:ease-strike motion-reduce:transition-none" : ""
          }`}
          style={{ "--shift": -pos * STEP } as React.CSSProperties}
        >
          {[...recent.cards, ...recent.cards].map((card, i) => {
            const copy = i >= count;
            return (
              <li
                key={`${card.href}-${copy ? "copy" : "card"}`}
                aria-hidden={copy || undefined}
                inert={copy || undefined}
                className={`w-[min(84vw,24rem)] shrink-0 snap-center lg:w-[calc(var(--u)*467)] ${copy ? "max-lg:hidden" : ""}`}
              >
                <Reveal at={cues.cards[i % count]}>
                  <EngagementCard card={card} />
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>

      <Reveal at={cues.controls} className="mt-2 flex items-center justify-center gap-5 lg:contents">
        <m.div variants={copyItem} custom={1} className="lg:absolute lg:left-[calc(var(--u)*51)] lg:top-[calc(var(--u)*750)]">
          <ArrowButton label="Previous engagement" onClick={() => go(-1)}>
            <ChevronLeft strokeWidth={2.75} className="size-5 -translate-x-px lg:size-[calc(var(--u)*21)]" />
          </ArrowButton>
        </m.div>
        <m.div variants={copyItem} custom={1} className="flex items-center gap-2 lg:absolute lg:left-[calc(var(--u)*836)] lg:top-[calc(var(--u)*887)] lg:-translate-x-1/2 lg:gap-[calc(var(--u)*9)]">
          {recent.cards.map((card, i) => {
            const on = (wide ? dash : current) === i;
            return (
              <button
                key={card.href}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show ${card.title.replace("\n", " ")}`}
                aria-current={on ? "true" : undefined}
                className="group/dash rounded-full py-3 lg:py-[calc(var(--u)*10)]"
              >
                <span
                  className={`block h-1.5 w-10 rounded-full transition-colors duration-500 lg:h-[calc(var(--u)*7)] lg:w-[calc(var(--u)*54)] ${
                    on ? "bg-[#e8132b]" : "bg-[#c4bfc0] group-hover/dash:bg-[#9d9798]"
                  }`}
                />
              </button>
            );
          })}
        </m.div>
        <m.div variants={copyItem} custom={-1} className="lg:absolute lg:left-[calc(var(--u)*1582)] lg:top-[calc(var(--u)*750)]">
          <ArrowButton label="Next engagement" onClick={() => go(1)}>
            <ChevronRight strokeWidth={2.75} className="size-5 translate-x-px lg:size-[calc(var(--u)*21)]" />
          </ArrowButton>
        </m.div>
      </Reveal>
    </>
  );
}

function EngagementCard({ card }: { card: Engagement }) {
  const [lead, rest] = card.title.split("\n");
  return (
    <m.div variants={cardIn}>
      <Link
        href={card.href}
        className="group/eng relative block h-48 overflow-hidden rounded-2xl bg-[#16171a] text-white shadow-[0_14px_28px_-14px_rgb(20_10_12/0.55)] transition-[translate,box-shadow] duration-300 ease-strike hover:-translate-y-1 hover:shadow-[0_20px_34px_-14px_rgb(20_10_12/0.6)] lg:h-[calc(var(--u)*186)] lg:rounded-[calc(var(--u)*16)]"
      >
        <span aria-hidden className="absolute inset-0 block overflow-hidden">
          <m.span variants={photoIn} className="absolute inset-0 block will-change-transform">
            <Image
              src={card.photo.src}
              alt=""
              fill
              sizes="(width >= 64rem) 29vw, 84vw"
              className="object-cover transition-transform duration-700 ease-strike group-hover/eng:scale-105"
              style={{ objectPosition: card.photo.focus }}
            />
          </m.span>
        </span>
        {/* A shade behind the copy (the stories' photos are lighter than the mockup's). */}
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(8_8_10/0.7),rgb(8_8_10/0.25)_70%,transparent)] lg:bg-[linear-gradient(90deg,rgb(8_8_10/0.74),rgb(8_8_10/0.45)_50%,rgb(8_8_10/0.08)_85%)]" />
        <span className="absolute left-6 top-9 rounded-full bg-[#d10f2a] px-3 py-1 text-[0.8125rem] font-medium leading-tight lg:left-[calc(var(--u)*24)] lg:top-[calc(var(--u)*43)] lg:h-[calc(var(--u)*28)] lg:px-[calc(var(--u)*12)] lg:py-0 lg:text-[max(0.6875rem,calc(var(--u)*15.5))] lg:leading-[calc(var(--u)*28)]">
          {card.tag}
        </span>
        <span className="absolute left-6 right-16 top-[4.75rem] text-[1.1875rem] font-semibold leading-snug lg:left-[calc(var(--u)*26)] lg:right-auto lg:top-[calc(var(--u)*79)] lg:whitespace-nowrap lg:text-[calc(var(--u)*22.5)] lg:leading-[calc(var(--u)*25.5)]">
          {lead} <br className="hidden lg:block" />
          {rest}
        </span>
        <span className="absolute bottom-5 left-6 flex items-center gap-2 text-[0.875rem] text-white/90 lg:bottom-auto lg:left-[calc(var(--u)*24)] lg:top-[calc(var(--u)*144)] lg:gap-[calc(var(--u)*9)] lg:text-[max(0.6875rem,calc(var(--u)*16.5))]">
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-4 lg:size-[calc(var(--u)*19)]" />
          <time dateTime={card.date}>{card.dateLabel}</time>
        </span>
        <span
          aria-hidden
          className="btn btn-icon absolute bottom-5 right-5 size-9 lg:bottom-[calc(var(--u)*22)] lg:right-[calc(var(--u)*22)] lg:size-[calc(var(--u)*38)]"
        >
          <ArrowRight strokeWidth={2.25} className="size-4 lg:size-[calc(var(--u)*18)]" />
        </span>
      </Link>
    </m.div>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="btn btn-icon size-11 lg:size-[calc(var(--u)*40)]"
    >
      {children}
    </button>
  );
}
