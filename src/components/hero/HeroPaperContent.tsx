"use client";

import { m } from "framer-motion";
import { BriefcaseBusiness, GraduationCap, School } from "lucide-react";
import { NeonButton, NeonPlayLink } from "@/components/ui/NeonButton";
import { PeopleIcon } from "@/components/ui/PeopleIcon";
import type { HeroSlide, HeroStat } from "@/types/hero";
import type { Direction } from "@/lib/animations";
import { ChevronUnderline } from "./ChevronUnderline";
import type { ContentVariants } from "./HeroContent";

interface HeroPaperContentProps {
  slide: HeroSlide;
  variants: ContentVariants;
  direction: Direction;
}

/*
 * Chapter 02's paper design, sized from the client's mockup (drawn at
 * 1672×941). As in the neon design, desktop sizes are `calc(var(--u)*N)` with N
 * in mockup pixels; phones and tablets use fixed sizes. Dark type on the paper.
 */

export function HeroPaperContent({
  slide,
  variants,
  direction,
}: HeroPaperContentProps) {
  const primary = slide.ctas.find((c) => c.variant === "primary");
  const secondary = slide.ctas.find((c) => c.variant === "secondary");

  return (
    // Centred between the navigation and the slide controls, as in the mockup.
    <div className="focus-ink relative z-10 -mt-2 sm:-mt-3 lg:mt-0 lg:flex lg:h-full lg:items-center lg:pt-[max(5.5rem,calc(var(--u)*96))] lg:pb-[max(6rem,calc(var(--u)*126))]">
      <m.div variants={variants.container} className="flex flex-col">
        {slide.eyebrow && (
          <m.p
            variants={variants.item}
            custom={direction}
            className="whitespace-nowrap pb-[0.5em] font-heading text-[0.8125rem] font-semibold uppercase leading-none tracking-[0.2em] text-paper-ink sm:text-sm lg:text-[calc(var(--u)*22)] lg:tracking-[0.17em]"
          >
            <span className="relative inline-block">
              {slide.eyebrow}
              <ChevronUnderline variants={variants.wipe} />
            </span>
          </m.p>
        )}

        {/* Montserrat ExtraBold italic, the lead line set tighter (as in the mockup).
            The accent line is white on a red brush stroke, painted on before its
            words rise. */}
        <h2 className="mt-4 font-heading font-extrabold italic lg:mt-[calc(var(--u)*27)]">
          <span className="sr-only">{slide.headlineLabel}</span>
          {slide.headline.map((line, i) =>
            line.tone === "accent" ? (
              <span
                key={i}
                aria-hidden
                className="relative mt-1 block w-fit text-[clamp(2.5rem,11.6vw,4.25rem)] leading-[1.02] tracking-[-0.035em] text-white lg:mt-0 lg:text-[calc(var(--u)*88)] lg:leading-[calc(var(--u)*89)]"
              >
                {/* The stroke overhangs the words (mockup: x 28 → 748, y 283 → 387). */}
                <m.span
                  variants={variants.brush}
                  className="brush-red absolute -bottom-[0.243em] -left-[0.43em] -right-[0.56em] -top-[0.086em]"
                />
                <span className="relative -mb-[0.16em] block overflow-hidden pb-[0.16em] pr-[0.12em]">
                  <m.span variants={variants.line} className="block">
                    {line.text}
                  </m.span>
                </span>
              </span>
            ) : (
              <span
                key={i}
                aria-hidden
                className="-mb-[0.16em] block overflow-hidden pb-[0.16em] pr-[0.12em] text-[clamp(2.5rem,11.6vw,4.25rem)] leading-[1.02] tracking-[-0.05em] text-ink lg:text-[calc(var(--u)*88)] lg:leading-[calc(var(--u)*89)] lg:tracking-[-0.065em]"
              >
                <m.span variants={variants.line} className="block">
                  {line.text}
                </m.span>
              </span>
            ),
          )}
        </h2>

        {/* Desktop keeps the mockup's line breaks ("\n" in the copy); phones wrap freely. */}
        <m.p
          variants={variants.item}
          custom={direction}
          className="mt-5 max-w-[34rem] font-heading text-base font-medium leading-snug text-paper-ink max-lg:[@media(max-height:700px)]:mt-3 max-lg:[@media(max-height:700px)]:text-[0.9375rem] sm:text-lg lg:mt-[calc(var(--u)*25)] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*24.5)] lg:leading-[calc(var(--u)*34)]"
        >
          {slide.subheadline}
        </m.p>

        {slide.stats && (
          // Phones up to 800px tall drop the cards so the slide fits. Phones: right
          // padding keeps the last card clear of the floating contact buttons.
          <m.ul
            variants={variants.item}
            custom={direction}
            className="mt-5 grid grid-cols-3 gap-2 pr-12 max-lg:[@media(max-height:800px)]:hidden sm:max-w-[34rem] sm:gap-3 sm:pr-0 lg:mt-[calc(var(--u)*18.5)] lg:flex lg:max-w-none lg:gap-[calc(var(--u)*14)]"
          >
            {slide.stats.map((stat) => (
              <li
                key={stat.label}
                className="flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl bg-white px-1 py-2.5 text-center shadow-[0_6px_18px_rgb(24_20_28/0.13),0_1px_3px_rgb(24_20_28/0.07)] sm:py-4 lg:h-[calc(var(--u)*142)] lg:w-[calc(var(--u)*192)] lg:gap-[calc(var(--u)*6)] lg:rounded-[calc(var(--u)*18)] lg:p-0 lg:shadow-[0_calc(var(--u)*8)_calc(var(--u)*28)_rgb(24_20_28/0.15),0_calc(var(--u)*1)_calc(var(--u)*4)_rgb(24_20_28/0.08)]"
              >
                <CardIcon
                  icon={stat.icon}
                  className="size-7 shrink-0 text-fight sm:size-9 lg:size-[calc(var(--u)*54)]"
                />
                <p className="whitespace-pre-line font-heading text-[0.65625rem] font-bold leading-tight tracking-[-0.01em] text-paper-ink sm:text-sm sm:tracking-normal lg:text-[max(0.75rem,calc(var(--u)*17.5))] lg:leading-[calc(var(--u)*23)]">
                  {stat.label}
                </p>
              </li>
            ))}
          </m.ul>
        )}

        {(primary || secondary) && (
          <m.div
            variants={variants.item}
            custom={direction}
            className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 max-lg:[@media(max-height:700px)]:mt-5 max-lg:[@media(max-height:700px)]:gap-y-3 lg:mt-[calc(var(--u)*34)] lg:flex-nowrap lg:gap-[calc(var(--u)*29)]"
          >
            {primary && (
              // The mockup sets the button (like the slide controls) a little left of the copy.
              <NeonButton
                label={primary.label}
                href={primary.href}
                size="xl"
                tone="solid"
                lead={primary.icon === "calendar" ? "calendar" : undefined}
                className="lg:-ml-[calc(var(--u)*12)]"
              />
            )}
            {secondary && (
              <NeonPlayLink label={secondary.label} href={secondary.href} tone="ink" />
            )}
          </m.div>
        )}
      </m.div>
    </div>
  );
}

function CardIcon({ icon, className }: { icon: HeroStat["icon"]; className: string }) {
  const props = { "aria-hidden": true, strokeWidth: 1.75, className };
  if (icon === "school") return <School {...props} />;
  if (icon === "work") return <BriefcaseBusiness {...props} />;
  if (icon === "education") return <GraduationCap {...props} />;
  return <PeopleIcon strokeWidth={1.75} className={className} />;
}
