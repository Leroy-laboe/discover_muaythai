"use client";

import { m, type Variants } from "framer-motion";
import { CtaButton } from "@/components/ui/CtaButton";
import { HeroHeadline } from "./HeroHeadline";
import { HeroNeonContent } from "./HeroNeonContent";
import { HeroPaperContent } from "./HeroPaperContent";
import type { HeroLayout, HeroSlide } from "@/types/hero";
import type { Direction } from "@/lib/animations";

export interface ContentVariants {
  container: Variants;
  line: Variants;
  rise: Variants;
  brush: Variants;
  item: Variants;
  rule: Variants;
  wipe: Variants;
}

interface HeroContentProps {
  slide: HeroSlide;
  variants: ContentVariants;
  direction: Direction;
  /** Plays the slide's video full-screen (HeroCta.action "watch"). */
  onWatch?: () => void;
}

/** Per-layout composition of the copy block. */
const layoutClass: Record<HeroLayout, { wrap: string; block: string }> = {
  "split-left": {
    wrap: "lg:flex lg:h-full lg:items-center lg:pt-[clamp(5rem,11svh,6rem)] lg:pb-[clamp(6rem,13svh,7rem)]",
    block: "lg:max-w-[min(46rem,48vw)]",
  },
  "split-right": {
    wrap: "lg:flex lg:h-full lg:items-center lg:justify-end lg:pt-[clamp(5rem,11svh,6rem)] lg:pb-[clamp(6rem,13svh,7rem)]",
    block: "lg:max-w-[min(40rem,44vw)]",
  },
  "lower-third": {
    wrap: "lg:flex lg:h-full lg:items-end",
    block: "lg:max-w-[min(40rem,44vw)] lg:pb-40",
  },
  centered: {
    wrap: "lg:flex lg:h-full lg:items-center lg:justify-center",
    block: "lg:max-w-[56rem] lg:items-center lg:text-center lg:pt-10",
  },
};

export function HeroContent({ slide, variants, direction, onWatch }: HeroContentProps) {
  if (slide.design === "neon")
    return <HeroNeonContent slide={slide} variants={variants} direction={direction} onWatch={onWatch} />;
  if (slide.design === "paper")
    return <HeroPaperContent slide={slide} variants={variants} direction={direction} />;
  return <BrushContent slide={slide} variants={variants} direction={direction} />;
}

/** The original chapter design: lettering artwork and skewed "strike" buttons. */
function BrushContent({ slide, variants, direction }: HeroContentProps) {
  const { layout } = slide;
  // Phones/tablets: the copy tucks into the photo band's faded lower edge.
  const mobileWrap = "-mt-16 sm:-mt-20 lg:mt-0";
  const centered = layout === "centered";

  return (
    <div className={`relative z-10 ${mobileWrap} ${layoutClass[layout].wrap}`}>
      <m.div
        variants={variants.container}
        className={`flex flex-col ${layoutClass[layout].block}`}
      >
        <HeroHeadline
          lines={slide.headline}
          label={slide.headlineLabel}
          layout={layout}
          art={slide.headlineArt}
          variants={{
            line: variants.line,
            rise: variants.rise,
            brush: variants.brush,
          }}
        />

        <m.p
          variants={variants.item}
          custom={direction}
          className="mt-4 max-w-[34rem] text-[min(1.3125rem,5.3vw)] font-semibold leading-tight text-white sm:mt-6 sm:text-2xl lg:mt-[clamp(1.5rem,4svh,2.5rem)] lg:text-[clamp(1.5rem,1.75vw,2rem)]"
        >
          {slide.subheadline}
        </m.p>
        <m.span
          aria-hidden
          variants={variants.rule}
          className={`mt-3 block h-0.5 w-full max-w-[26rem] sm:mt-4 origin-left bg-gradient-to-r from-brand via-brand/70 to-transparent ${
            centered
              ? "lg:mx-auto lg:origin-center lg:via-brand lg:from-transparent"
              : ""
          }`}
        />

        {/* Short screens (≤700px tall, phones and laptops) drop the body so the slide fits. */}
        {slide.body && (
          <m.p
            variants={variants.item}
            custom={direction}
            className="mt-4 max-w-[33rem] text-[0.9375rem] leading-[1.6] text-white/80 [@media(max-height:700px)]:hidden sm:mt-5 sm:text-[1.0625rem] lg:mt-6 lg:max-w-[22rem] xl:max-w-[clamp(26rem,calc(34vw-3rem),33rem)] lg:text-[clamp(1.0625rem,1.1vw,1.25rem)] lg:leading-[1.6]"
          >
            {slide.body}
          </m.p>
        )}

        {slide.pillars && (
          <m.ul
            variants={variants.item}
            custom={direction}
            // Short phones (≤700px tall) drop the list so the slide fits; the CTA leads to it.
            className="mt-5 flex max-w-[40rem] flex-wrap gap-x-5 gap-y-1.5 max-lg:[@media(max-height:700px)]:hidden sm:mt-6"
          >
            {slide.pillars.map((pillar, i) => (
              <li
                key={pillar.label}
                className="flex items-baseline gap-2 font-condensed text-[0.9375rem] font-semibold uppercase tracking-[0.05em] text-white/85 lg:text-base"
              >
                <span className="text-xs tracking-[0.18em] text-brand">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {pillar.label}
              </li>
            ))}
          </m.ul>
        )}

        {slide.ctas.length > 0 && (
          <m.div
            variants={variants.item}
            custom={direction}
            className={`mt-5 flex flex-col gap-3 px-2 sm:mt-8 sm:flex-row sm:gap-5 sm:px-0 lg:mt-[clamp(1.75rem,4svh,2.75rem)] lg:max-xl:w-[19rem] lg:max-xl:flex-col lg:max-xl:gap-3.5 ${
              centered ? "lg:justify-center" : ""
            }`}
          >
            {slide.ctas.map((cta) => (
              <CtaButton
                key={cta.label}
                {...cta}
                className="w-full sm:w-auto lg:max-xl:w-full"
              />
            ))}
          </m.div>
        )}
      </m.div>
    </div>
  );
}
