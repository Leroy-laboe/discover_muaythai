"use client";

import { useId } from "react";
import { m } from "framer-motion";
import { BriefcaseBusiness, GraduationCap, School } from "lucide-react";
import { NeonButton, NeonPlayButton, NeonPlayLink } from "@/components/ui/NeonButton";
import { PartnerIcon } from "@/components/ui/PartnerIcon";
import { PeopleIcon } from "@/components/ui/PeopleIcon";
import { PillarIcon } from "@/components/ui/PillarIcon";
import type { HeroPillar, HeroSlide, HeroStat } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import { ChevronUnderline } from "./ChevronUnderline";
import type { ContentVariants } from "./HeroContent";

interface HeroNeonContentProps {
  slide: HeroSlide;
  variants: ContentVariants;
  direction: Direction;
  /** Plays the slide's video full-screen (HeroCta.action "watch"). */
  onWatch?: () => void;
}

/*
 * Chapter 01's neon design, sized from the client's mockup (drawn at 1672×941).
 * On desktop every size is `calc(var(--u)*N)`, where N is the size in mockup
 * pixels and --u (globals.css) is one mockup pixel at the current screen size,
 * so the block keeps the mockup's proportions and always fits between the
 * navigation and the slide controls. Phones and tablets use fixed sizes.
 *
 * Chapter 03's mockup sets a three-line headline: the copy is "compact" there
 * (smaller eyebrow, headline and subheadline), with the pillars
 * above the buttons and no key facts. Chapter 04's mockup (over a video) has
 * its own sizes, "film": a long two-line headline, and the key facts, as small
 * icon-and-label pairs, above the buttons.
 */

const styles = {
  roomy: {
    wrap: "lg:pt-[max(5.5rem,calc(var(--u)*72))] lg:pb-[max(6rem,calc(var(--u)*150))]",
    eyebrow: "lg:text-[calc(var(--u)*22)] lg:tracking-[0.205em]",
    // Montserrat italic: Bold for the lead line, Black for the red line, both on a 99 px pitch.
    h2: "lg:mt-[calc(var(--u)*27.5)]",
    line: "lg:leading-[calc(var(--u)*99)]",
    light: "text-[clamp(2.75rem,14vw,4.75rem)] font-bold tracking-[-0.035em] lg:text-[calc(var(--u)*98.5)]",
    accent:
      "text-[clamp(2.875rem,14.5vw,5rem)] font-black tracking-[0.01em] text-fight [word-spacing:-0.08em] lg:mt-[calc(var(--u)*4)] lg:text-[calc(var(--u)*103)]",
    sub: "mt-4 max-w-[24rem] sm:max-w-[30rem] lg:mt-[calc(var(--u)*18.5)] lg:max-w-[calc(var(--u)*524)] lg:text-[calc(var(--u)*31.6)] lg:leading-[1.17]",
    ctas: "mt-7 lg:mt-[calc(var(--u)*42)] lg:gap-[calc(var(--u)*32)]",
  },
  // Chapter 03: ExtraBold throughout, on a 70 px pitch.
  // The mockup's letters are a little narrower than Montserrat's: the lines are
  // condensed 5% (scale-x) rather than tracked tighter, so the spacing stays even.
  compact: {
    wrap: "lg:pt-[max(5.5rem,calc(var(--u)*72))] lg:pb-[max(6rem,calc(var(--u)*150))]",
    eyebrow: "max-sm:text-[0.75rem] max-sm:tracking-[0.16em] lg:text-[calc(var(--u)*18.5)] lg:tracking-[0.215em]",
    h2: "lg:mt-[calc(var(--u)*27.5)]",
    line: "origin-left scale-x-95 lg:leading-[calc(var(--u)*70)]",
    // Phones: 9.4vw keeps each line on one line.
    light: "text-[clamp(1.75rem,9.4vw,3.5rem)] font-extrabold tracking-[-0.04em] lg:text-[calc(var(--u)*68.5)]",
    accent:
      "text-[clamp(1.75rem,9.4vw,3.5rem)] font-extrabold tracking-[-0.02em] text-fight lg:text-[calc(var(--u)*68.5)]",
    sub: "mt-4 max-w-[26rem] sm:max-w-[32rem] lg:mt-[calc(var(--u)*24)] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*28)] lg:leading-[calc(var(--u)*32)]",
    ctas: "mt-6 lg:mt-[calc(var(--u)*50)] lg:gap-[calc(var(--u)*35)]",
  },
  // Chapter 04: Black throughout, the red line larger, on a 78.5 px pitch. (Its
  // mockup was drawn 1703×923: its pixels are ÷ 0.981 here.)
  film: {
    wrap: "lg:pt-[max(5.5rem,calc(var(--u)*97))] lg:pb-[max(6rem,calc(var(--u)*135))]",
    eyebrow: "lg:text-[calc(var(--u)*21.5)] lg:tracking-[0.15em]",
    h2: "lg:mt-[calc(var(--u)*31)]",
    line: "lg:leading-[calc(var(--u)*78.5)]",
    // Phones: 8.2vw keeps each line on one line.
    light: "text-[clamp(1.5rem,8.2vw,3.25rem)] font-black tracking-[-0.03em] lg:text-[calc(var(--u)*64)]",
    accent:
      "text-[clamp(1.75rem,9.6vw,3.75rem)] font-black tracking-[-0.02em] text-fight lg:mt-[calc(var(--u)*-6.6)] lg:tracking-[-0.045em] lg:text-[calc(var(--u)*77)]",
    sub: "mt-4 max-w-[26rem] sm:max-w-[32rem] lg:mt-[calc(var(--u)*22)] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*30.5)] lg:font-normal lg:leading-[calc(var(--u)*38)]",
    ctas: "mt-7 lg:mt-[calc(var(--u)*46)] lg:gap-[calc(var(--u)*31)]",
  },
};

export function HeroNeonContent({
  slide,
  variants,
  direction,
  onWatch,
}: HeroNeonContentProps) {
  const primary = slide.ctas.find((c) => c.variant === "primary");
  const secondary = slide.ctas.find((c) => c.variant === "secondary");
  const compact = slide.headline.length > 2;
  const film = Boolean(slide.image.video);
  const k = film ? styles.film : compact ? styles.compact : styles.roomy;

  const stats = slide.stats && (
    // Short phones (≤700px tall) drop the key facts so the slide fits.
    <m.div
      variants={variants.item}
      custom={direction}
      className="max-lg:[@media(max-height:700px)]:hidden"
    >
      <HeroStats stats={slide.stats} small={film} />
    </m.div>
  );

  return (
    // Centred between the navigation and the slide controls, as in the mockup.
    <div className={`relative z-10 -mt-16 sm:-mt-20 lg:mt-0 lg:flex lg:h-full lg:items-center ${k.wrap}`}>
      <m.div variants={variants.container} className="flex flex-col">
        {slide.eyebrow && (
          <m.p
            variants={variants.item}
            custom={direction}
            className={`whitespace-nowrap pb-[0.5em] font-heading text-[0.8125rem] font-medium uppercase leading-none tracking-[0.24em] text-white sm:text-sm ${k.eyebrow}`}
          >
            <span className="relative inline-block">
              {slide.eyebrow}
              <ChevronUnderline variants={variants.wipe} />
            </span>
          </m.p>
        )}

        <h2 className={`mt-4 font-heading italic leading-[0.95] ${k.h2}`}>
          <span className="sr-only">{slide.headlineLabel}</span>
          {slide.headline.map((line, i) => (
            // Each line rises from behind its own baseline; the padding keeps the
            // italic overhang and descenders inside the mask.
            <span
              key={i}
              aria-hidden
              className={`-mb-[0.16em] block overflow-hidden pb-[0.16em] pr-[0.12em] ${k.line} ${
                line.tone === "accent" ? k.accent : `text-white ${k.light}`
              }`}
            >
              <m.span variants={variants.line} className="block">
                {line.text}
              </m.span>
            </span>
          ))}
        </h2>

        <m.p
          variants={variants.item}
          custom={direction}
          className={`text-[1.0625rem] font-medium leading-snug text-white sm:text-xl ${k.sub}`}
        >
          {slide.subheadline}
        </m.p>

        {slide.pillars && (
          <m.div variants={variants.item} custom={direction}>
            <HeroPillars pillars={slide.pillars} />
          </m.div>
        )}

        {film && stats}

        {(primary || secondary) && (
          <m.div
            variants={variants.item}
            custom={direction}
            className={`flex flex-wrap items-center gap-x-7 gap-y-4 lg:flex-nowrap ${k.ctas}`}
          >
            {primary && (
              <NeonButton
                label={primary.label}
                href={primary.href}
                size={film ? "grand" : compact ? "tall" : "lg"}
                tone={film ? "halo" : "glass"}
              />
            )}
            {secondary?.action === "watch" && onWatch ? (
              <NeonPlayButton label={secondary.label} onClick={onWatch} />
            ) : secondary ? (
              <NeonPlayLink
                label={secondary.label}
                href={secondary.href}
                tone={compact ? "ring" : "neon"}
              />
            ) : null}
          </m.div>
        )}

        {!film && stats}
      </m.div>
    </div>
  );
}

/**
 * The programme's pillars (chapter 03 mockup): an icon over each label,
 * divided by hairlines. Phones: four columns, smaller.
 */
function HeroPillars({ pillars }: { pillars: HeroPillar[] }) {
  return (
    <ul className="mt-5 grid grid-cols-4 lg:mt-[calc(var(--u)*30)] lg:flex lg:items-stretch">
      {pillars.map((pillar, i) => (
        <li
          key={pillar.label}
          className={`flex min-w-0 flex-col items-center gap-1.5 px-1 lg:gap-[calc(var(--u)*11)] lg:px-[calc(var(--u)*27.5)] lg:first:pl-[calc(var(--u)*16)] ${
            i > 0 ? "border-l border-white/40" : ""
          }`}
        >
          <PillarIcon
            icon={pillar.icon}
            className="h-7 w-[2.1rem] shrink-0 lg:h-[calc(var(--u)*40)] lg:w-[calc(var(--u)*48)]"
          />
          <span className="text-center text-[0.75rem] font-medium leading-tight text-white sm:text-sm lg:whitespace-nowrap lg:text-[max(0.75rem,calc(var(--u)*17))] lg:leading-none">
            {pillar.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** small: chapter 04's, tighter icon-and-label pairs. */
function HeroStats({ stats, small = false }: { stats: HeroStat[]; small?: boolean }) {
  // One gradient for every icon stroke (coral red → soft pink, as in the mockup).
  const ink = `stat-ink-${useId().replace(/[^\w-]/g, "")}`;
  const stroke = `url(#${ink})`;

  return (
    <>
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <linearGradient id={ink} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff3f62" />
            <stop offset="1" stopColor="#ff9aad" />
          </linearGradient>
        </defs>
      </svg>
      {/* Phones: right padding keeps the facts clear of the floating contact buttons. */}
      <ul
        className={`grid grid-cols-3 lg:flex lg:items-center lg:pr-0 ${
          small ? "mt-6 lg:mt-[calc(var(--u)*46.5)] lg:-ml-[calc(var(--u)*4)]" : "mt-8 pr-14 sm:pr-20 lg:mt-[calc(var(--u)*58)]"
        }`}
      >
        {stats.map((stat, i) => (
          <li
            key={stat.label}
            className={`flex min-w-0 flex-col gap-2 px-3 first:pl-0 lg:flex-row lg:items-center lg:first:pl-0 ${
              small
                ? "lg:h-[max(2.5rem,calc(var(--u)*44))] lg:gap-[max(0.375rem,calc(var(--u)*7.5))] lg:pl-[max(0.625rem,calc(var(--u)*19))] lg:pr-[max(0.75rem,calc(var(--u)*21))]"
                : "lg:gap-[max(0.625rem,calc(var(--u)*18))] lg:px-[max(0.75rem,calc(var(--u)*22))]"
            } ${
              i > 0 ? "border-l border-white/25" : ""
            }`}
          >
            <StatIcon
              icon={stat.icon}
              stroke={stroke}
              className={
                small
                  ? "-ml-0.5 h-9 w-10 shrink-0 lg:ml-0 lg:h-[max(2.25rem,calc(var(--u)*51))] lg:w-[max(2.5rem,calc(var(--u)*56))]"
                  : "size-8 shrink-0 lg:size-[max(1.75rem,calc(var(--u)*46))]"
              }
              small={small}
            />
            <p
              className={`flex flex-col text-[0.8125rem] font-medium leading-tight text-white sm:text-sm ${
                small
                  ? "lg:text-[max(0.75rem,calc(var(--u)*16.4))] lg:font-normal lg:leading-[1.3]"
                  : "lg:text-[max(0.75rem,calc(var(--u)*15.6))] lg:leading-[1.5]"
              }`}
            >
              {stat.value && (
                <span className="text-lg font-semibold leading-tight sm:text-xl lg:text-[max(1rem,calc(var(--u)*25))] lg:leading-[1.05]">
                  {stat.value}
                </span>
              )}
              <span className="whitespace-pre-line">{stat.label}</span>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function StatIcon({
  icon,
  stroke,
  className,
  small,
}: {
  icon: HeroStat["icon"];
  stroke: string;
  className: string;
  small: boolean;
}) {
  if (icon === "partnership" || icon === "community" || (icon === "people" && small))
    return <PartnerIcon icon={icon} className={className} />;
  if (icon === "education")
    return <GraduationCap aria-hidden color={stroke} strokeWidth={1.5} className={className} />;
  if (icon === "work")
    return <BriefcaseBusiness aria-hidden color={stroke} strokeWidth={1.5} className={className} />;
  if (icon === "school")
    return <School aria-hidden color={stroke} strokeWidth={1.5} className={className} />;
  return <PeopleIcon stroke={stroke} className={className} />;
}
