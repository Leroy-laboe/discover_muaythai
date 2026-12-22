"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { m, type Variants } from "framer-motion";
import type { Way } from "@/data/involved";
import { copyItem, easeStrike } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { InvolvedIcon } from "./InvolvedIcon";
import { ButtonArrow, buttonClass } from "@/components/ui/GlassButton";

const settle = { duration: 0.9, ease: easeStrike };

const cardIn: Variants = composited({
  enter: { opacity: 0, y: 56 },
  center: { opacity: 1, y: 0, transition: { ...settle, duration: 1, staggerChildren: 0.06, delayChildren: 0.2 } },
});
const photoIn: Variants = composited({
  enter: { scale: 1.16 },
  center: { scale: 1, transition: { ...settle, duration: 1.4 } },
});
const tileIn: Variants = composited({
  enter: { opacity: 0, scale: 0.55, rotate: -12 },
  center: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 16 } },
});
const featuresIn: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.07 } },
};
const featureIn: Variants = composited({
  enter: { opacity: 0, y: 10 },
  center: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeStrike } },
});
const buttonIn: Variants = composited({
  enter: { opacity: 0, scale: 0.9, y: 14 },
  center: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 22 } },
});

/**
 * One way to get involved: its photo with a wave under it, an icon tile, the
 * title and a line or two, three features between rules, and its button.
 * The featured one is the red card, drawn from the mockup's own (its photo and
 * red body are one image, `photo.src`); the others are white.
 */
export function WayCard({ way }: { way: Way }) {
  const red = !!way.featured;

  return (
    <m.article
      variants={cardIn}
      className={`group/way relative flex h-full flex-col rounded-[1.6rem] lg:block lg:rounded-[calc(var(--u)*26)] ${
        red
          ? "bg-[#d6000f] text-white shadow-[0_0_0_5px_#fff,0_22px_44px_-16px_rgb(220_0_20/0.55)] lg:rounded-[calc(var(--u)*22)] lg:shadow-[0_0_0_calc(var(--u)*5)_#fff,0_calc(var(--u)*18)_calc(var(--u)*40)_calc(var(--u)*-10)_rgb(225_0_20/0.5)]"
          : "bg-white text-[#141518] shadow-[0_14px_34px_-14px_rgb(140_20_40/0.22)] lg:shadow-[0_calc(var(--u)*10)_calc(var(--u)*32)_calc(var(--u)*-8)_rgb(140_20_40/0.2)]"
      }`}
    >
      {red ? (
        // The red card's photo and body, one image (its copy painted out).
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]">
          <m.span variants={photoIn} className="absolute inset-0 block origin-top will-change-transform">
            <Image src={way.photo.src} alt="" fill sizes="(width >= 64rem) 33vw, 100vw" className="object-cover object-top" />
          </m.span>
        </span>
      ) : (
        <span aria-hidden className="relative mx-1.5 mt-2 block aspect-[500/200] overflow-hidden rounded-t-[1.1rem] lg:absolute lg:inset-x-[calc(var(--u)*5)] lg:top-[calc(var(--u)*8)] lg:m-0 lg:aspect-auto lg:h-[calc(var(--u)*186)] lg:rounded-t-[calc(var(--u)*18)]">
          <m.span variants={photoIn} className="absolute inset-0 block origin-top will-change-transform">
            <Image src={way.photo.src} alt="" fill sizes="(width >= 64rem) 31vw, 100vw" className="object-cover object-bottom transition-transform duration-700 ease-strike group-hover/way:scale-105" />
          </m.span>
        </span>
      )}

      {/* (the red card's photo takes the top of its image: its copy starts below it) */}
      <div className={`relative flex gap-4 px-5 lg:static lg:block lg:p-0 ${red ? "pt-[min(44vw,15rem)]" : "pt-3"}`}>
        <m.span
          aria-hidden
          variants={tileIn}
          className={`flex size-16 shrink-0 items-center justify-center rounded-2xl lg:absolute lg:rounded-[calc(var(--u)*20)] ${
            red
              ? "bg-white text-[#e8101f] shadow-[0_10px_22px_-10px_rgb(90_0_10/0.6)] lg:left-[calc(var(--u)*31)] lg:top-[calc(var(--u)*195)] lg:size-[calc(var(--u)*102)]"
              : "bg-[linear-gradient(135deg,#fff0f1,#fde0e3)] text-[#e8101f] lg:left-[calc(var(--u)*30)] lg:top-[calc(var(--u)*196)] lg:h-[calc(var(--u)*94)] lg:w-[calc(var(--u)*95)]"
          }`}
        >
          <InvolvedIcon name={way.icon} strokeWidth={1.6} className="size-[62%]" />
        </m.span>
        <div className={`min-w-0 lg:absolute ${red ? "lg:left-[calc(var(--u)*162)] lg:top-[calc(var(--u)*197)] lg:[--title:calc(var(--u)*34.6)] lg:[--desc:calc(var(--u)*22.2)]" : "lg:left-[calc(var(--u)*148)] lg:top-[calc(var(--u)*204)] lg:[--title:calc(var(--u)*33)] lg:[--desc:calc(var(--u)*21.6)]"}`}>
          <m.h3
            variants={copyItem}
            custom={1}
            className="font-heading text-[1.4rem] font-extrabold italic leading-tight tracking-[-0.035em] lg:whitespace-nowrap lg:text-[length:var(--title)] lg:leading-none lg:tracking-[-0.045em]"
          >
            {way.title}
          </m.h3>
          <m.p
            variants={copyItem}
            custom={-1}
            className={`mt-1.5 text-[0.9375rem] leading-snug lg:mt-[calc(var(--u)*14)] lg:whitespace-pre lg:text-[length:var(--desc)] lg:tracking-[-0.012em] ${red ? "text-white/95 lg:leading-[calc(var(--u)*25)]" : "text-[#1a1b1e] lg:leading-[calc(var(--u)*25.6)]"}`}
          >
            {way.text}
          </m.p>
        </div>
      </div>

      <m.ul
        variants={featuresIn}
        aria-label={`${way.title}: what it includes`}
        className={`relative mx-5 mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.8125rem] font-medium lg:absolute lg:inset-x-0 lg:top-[calc(var(--u)*343)] lg:m-0 lg:h-[calc(var(--u)*25)] lg:flex-nowrap lg:justify-center lg:gap-0 ${
          red ? "lg:text-[calc(var(--u)*15.2)] lg:tracking-[-0.04em]" : "lg:text-[calc(var(--u)*17)] lg:tracking-[-0.02em]"
        }`}
        style={{ "--gap": `calc(var(--u) * ${way.featureGap})` } as CSSProperties}
      >
        {way.features.map((f, i) => (
          <m.li
            key={f.label}
            variants={featureIn}
            className={`flex items-center gap-1.5 whitespace-nowrap lg:h-full lg:gap-[calc(var(--u)*7.5)] ${
              i > 0 ? `lg:ml-[var(--gap)] lg:border-l lg:pl-[var(--gap)] ${red ? "lg:border-white/45" : "lg:border-[#dcdcdf]"}` : ""
            }`}
          >
            <InvolvedIcon
              name={f.icon}
              strokeWidth={1.8}
              className={
                f.icon === "check"
                  ? "size-4 lg:size-[calc(var(--u)*22)]"
                  : `size-4 lg:size-[calc(var(--u)*27)] ${red ? "text-white" : "text-[#e8101f]"}`
              }
            />
            {f.label}
          </m.li>
        ))}
      </m.ul>

      <m.div
        variants={buttonIn}
        // The button's box (its width the mockup's); the call to action's label fits it (btn-fit).
        className={`relative mx-5 mb-6 mt-auto pt-6 [container-type:inline-size] lg:absolute lg:m-0 lg:w-[calc(var(--u)*400)] lg:p-0 ${red ? "lg:left-[calc(var(--u)*66)] lg:top-[calc(var(--u)*400)]" : "lg:left-[calc(var(--u)*56)] lg:top-[calc(var(--u)*399)]"}`}
      >
        <Link
          href={way.button.href}
          // The red card's is glass over the red; the white cards' the call to action.
          className={`${buttonClass(red ? { variant: "liquid" } : { surface: "light" })} btn-fit w-full`}
        >
          {way.button.label}
          <ButtonArrow variant={red ? "liquid" : "primary"} />
        </Link>
      </m.div>
    </m.article>
  );
}
