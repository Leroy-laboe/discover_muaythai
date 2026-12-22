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
import { ChevronRight, Mail, MapPin, Phone, CalendarDays } from "lucide-react";
import { ChevronUnderline } from "@/components/hero/ChevronUnderline";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { InvolvedIcon } from "@/components/involved/InvolvedIcon";
import { Reveal, RevealScroll } from "@/components/ui/ScrollReveal";
import { contact, footer } from "@/data/contact";
import { brand } from "@/data/navigation";
import { copyItem, easeStrike, ruleWipe } from "@/lib/animations";
import { composited } from "@/lib/composited";
import { ActionGlyph, SocialIcon } from "./ContactIcons";
import { ButtonArrow, buttonClass } from "@/components/ui/GlassButton";

/*
 * The last screen: "Let's Create More Opportunities for Young People." over
 * the footer, from the client's mockup, drawn on the hero's grid (1672×941):
 * desktop sizes are `calc(var(--u)*N)`, N in mockup pixels, on a stage of the
 * mockup's size at the top of the section. The red-stroked corners, the
 * athlete, the footer's dark ground with its red wave and the skyline are cut
 * from the mockup by scripts/extract-contact-art.py (the logo is DMT's own);
 * the rest is live. The white panel, the corners and the footer's ground run
 * on to the screen's edges.
 */

const settle = { duration: 0.9, ease: easeStrike };

const lineIn: Variants = composited({
  enter: { y: "135%" },
  center: { y: "0%", transition: settle },
});
const photoIn: Variants = composited({
  enter: { opacity: 0, y: 40, scale: 0.96 },
  center: { opacity: 1, y: 0, scale: 1, transition: { ...settle, duration: 1.2 } },
});
const actionsIn: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.09 } },
};
const actionIn: Variants = composited({
  enter: { opacity: 0, x: 40 },
  center: { opacity: 1, x: 0, transition: settle },
});
const ruleDown: Variants = composited({
  enter: { scaleY: 0 },
  center: { scaleY: 1, transition: { ...settle, duration: 1.1 } },
});
const columnIn: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
};
const itemIn: Variants = composited({
  enter: { opacity: 0, y: 14 },
  center: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeStrike } },
});
const popIn: Variants = composited({
  enter: { opacity: 0, scale: 0.6 },
  center: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 18 } },
});

/** When each group comes in on desktop: `t` 1 = the section's foot has reached the foot of the screen (its top the top, if it is one screen tall). */
const CUE = {
  headline: 0.25,
  intro: 0.33,
  photo: 0.28,
  actions: 0.4,
  brand: 0.55,
  social: 0.6,
  columns: [0.62, 0.67, 0.72],
  base: 0.8,
};

const CIRCLE_TOPS = [37.5, 115.5, 192.5, 270.5];
const RULES_X = [525, 836, 1266];

export function ContactSection() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The red-stroked corners come in from the sides; the wave settles.
  const still = reduceMotion ? 0 : 1;
  const cornerTl = useTransform(t, [0.1, 1], [`${-45 * still}%`, "0%"]);
  const cornerTr = useTransform(t, [0.1, 1], [`${45 * still}%`, "0%"]);
  const groundY = useTransform(t, [0.3, 1], [`${8 * still}%`, "0%"]);

  const { headline, photo, actions, art } = contact;

  return (
    <LazyMotion features={domAnimation} strict>
      {/* Reduced motion: nothing moves, groups only fade in. */}
      <MotionConfig reducedMotion="user">
        <RevealScroll.Provider value={{ t, wide }}>
          <div
            ref={ref}
            id={contact.id}
            className="relative isolate overflow-hidden bg-[#121519] font-section text-white lg:stage-fill lg:min-h-[36rem]"
          >
            {/* Desktop: the footer's dark ground and its wave (stretched to the screen's width), the white panel above
                it (its rounded corner at the screen's edge), the skyline, and the red-stroked corners on the stage,
                their strokes running on past its sides on wider screens. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
              {/* (on screens taller than the mockup, its foot melts into the section's ground below the stage) */}
              <m.div
                className="absolute inset-x-0 top-[calc(var(--u)*352)] h-[calc(var(--u)*589)] will-change-transform [@media(max-aspect-ratio:1672/941)]:[mask-image:linear-gradient(#000_calc(100%-var(--u)*40),transparent)]"
                style={{ y: groundY }}
              >
                <Image src={art.footer} alt="" fill sizes="100vw" quality={82} className="object-fill" />
              </m.div>
              <div className="absolute inset-x-0 top-0 h-[calc(var(--u)*352)] rounded-br-[calc(var(--u)*70)] bg-[#fefefe]" />
              <div className="absolute right-0 top-[calc(var(--u)*640)] aspect-[585/150] w-[calc(var(--u)*585)]">
                <Image src={art.skyline} alt="" fill sizes="36vw" />
              </div>
              <div className="absolute left-1/2 top-0 h-[calc(var(--u)*941)] w-[calc(var(--u)*1672)] -translate-x-1/2">
                <m.div className="absolute left-0 top-0 aspect-[470/420] w-[calc(var(--u)*470)] will-change-transform" style={{ x: cornerTl }}>
                  <Image src={art.cornerTl} alt="" fill sizes="28vw" />
                  <div className="absolute right-full top-0 h-full w-[calc(var(--u)*420)]">
                    <Image src={art.cornerTlExt} alt="" fill sizes="25vw" />
                  </div>
                </m.div>
                <m.div className="absolute right-0 top-0 aspect-[291/420] w-[calc(var(--u)*291)] will-change-transform" style={{ x: cornerTr }}>
                  <Image src={art.cornerTr} alt="" fill sizes="18vw" />
                  <div className="absolute left-full top-0 h-full w-[calc(var(--u)*420)]">
                    <Image src={art.cornerTrExt} alt="" fill sizes="25vw" />
                  </div>
                </m.div>
              </div>
            </div>

            <div className="relative lg:absolute lg:left-1/2 lg:top-0 lg:h-[calc(var(--u)*941)] lg:w-[calc(var(--u)*1672)] lg:-translate-x-1/2">
              {/* --- The call to action ------------------------------------------------ */}
              <section
                aria-labelledby="contact-heading"
                className="focus-ink relative bg-[#fefefe] px-5 pb-12 pt-14 text-[#121316] sm:px-8 lg:static lg:bg-transparent lg:p-0"
              >
                <div aria-hidden className="hidden lg:absolute lg:left-[calc(var(--u)*79)] lg:top-[calc(var(--u)*22)] lg:block lg:h-[calc(var(--u)*285)] lg:w-[calc(var(--u)*1512)] lg:rounded-[calc(var(--u)*44)] lg:bg-white lg:shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_calc(var(--u)*4)_calc(var(--u)*22)_rgb(0_0_0/0.13)]" />

                <Reveal at={CUE.headline} className="relative lg:absolute lg:left-[calc(var(--u)*147)] lg:top-[calc(var(--u)*45)]">
                  <m.p
                    variants={copyItem}
                    custom={1}
                    className="whitespace-nowrap font-heading text-[0.75rem] font-extrabold uppercase leading-none tracking-[0.12em] sm:text-[0.8125rem] lg:text-[calc(var(--u)*14.4)] lg:tracking-[0.005em]"
                  >
                    <span className="relative inline-block">
                      {contact.eyebrow}
                      <ChevronUnderline variants={ruleWipe} />
                    </span>
                  </m.p>
                  <h2
                    id="contact-heading"
                    className="mt-6 font-heading text-[clamp(2.1rem,9.5vw,3.4rem)] font-extrabold italic leading-[1.02] tracking-[-0.035em] lg:-ml-[calc(var(--u)*2)] lg:mt-[calc(var(--u)*9)] lg:text-[calc(var(--u)*56)] lg:leading-[calc(var(--u)*47.5)] lg:tracking-[-0.045em]"
                  >
                    {headline.lead.map((line, i) => (
                      // (the mockup's first line is set a little tighter than the second)
                      <Line key={line} className={i === 0 ? "lg:tracking-[-0.068em]" : "lg:tracking-[-0.052em]"}>
                        {line}
                      </Line>
                    ))}
                    <Line className="text-[#ee1c25]">{headline.accent}</Line>
                  </h2>
                </Reveal>

                <Reveal at={CUE.intro} className="relative mt-4 lg:absolute lg:left-[calc(var(--u)*148)] lg:top-[calc(var(--u)*224)] lg:mt-0">
                  <m.p
                    variants={copyItem}
                    custom={-1}
                    className="max-w-[30rem] text-[1.0625rem] leading-snug text-[#1b1c1f] lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*22)] lg:leading-[calc(var(--u)*27)] lg:tracking-[-0.01em]"
                  >
                    {contact.intro}
                  </m.p>
                </Reveal>

                <Reveal
                  at={CUE.photo}
                  className="relative mx-auto mt-6 aspect-[468/307] w-full max-w-[26rem] lg:absolute lg:left-[calc(var(--u)*628)] lg:top-0 lg:mt-0 lg:w-[calc(var(--u)*468)] lg:max-w-none"
                >
                  <m.div variants={photoIn} className="absolute inset-0 origin-bottom">
                    <Image src={photo.src} alt={photo.alt} fill sizes="(width >= 64rem) 30vw, 26rem" quality={86} />
                  </m.div>
                </Reveal>

                <Reveal at={CUE.actions} className="relative lg:static">
                  <m.span
                    aria-hidden
                    variants={ruleDown}
                    className="hidden w-[calc(var(--u)*2)] origin-top bg-[linear-gradient(180deg,transparent,#e8101f_12%,#e8101f_88%,transparent)] lg:absolute lg:left-[calc(var(--u)*1099)] lg:top-[calc(var(--u)*55)] lg:block lg:h-[calc(var(--u)*219)]"
                  />
                  <m.ul variants={actionsIn} className="mx-auto mt-2 grid max-w-md gap-3 lg:contents">
                    {actions.map((a, i) => (
                      <m.li
                        key={a.label}
                        variants={actionIn}
                        className={`lg:absolute lg:left-[calc(var(--u)*1148)] lg:w-[calc(var(--u)*399)] ${
                          ["lg:top-[calc(var(--u)*58)] lg:h-[calc(var(--u)*56)]", "lg:top-[calc(var(--u)*136)] lg:h-[calc(var(--u)*56)]", "lg:top-[calc(var(--u)*215)] lg:h-[calc(var(--u)*56)]"][i]
                        }`}
                      >
                        <Link
                          href={a.href}
                          // WhatsApp (and any other site) opens in a new tab.
                          {...(a.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                          // The first is the call to action; the others liquid glass, a step down.
                          className={`${buttonClass({ variant: a.primary ? "primary" : "liquid", surface: "light" })} flex w-full justify-start gap-3 px-5 lg:size-full lg:gap-0 lg:px-0`}
                        >
                          <ActionGlyph
                            icon={a.icon}
                            className="size-6 shrink-0 text-[#ff3b3b] lg:absolute lg:left-[calc(var(--u)*36)] lg:size-[calc(var(--u)*30)]"
                          />
                          <span className="lg:absolute lg:left-[calc(var(--u)*96)]">{a.label}</span>
                          <ButtonArrow
                            variant={a.primary ? "primary" : "liquid"}
                            className="ml-auto lg:absolute lg:right-[calc(var(--u)*30)]"
                          />
                        </Link>
                      </m.li>
                    ))}
                  </m.ul>
                </Reveal>
              </section>

              {/* --- The footer --------------------------------------------------------- */}
              <footer className="relative px-5 pb-36 pt-14 sm:px-8 lg:static lg:p-0">
                {/* Phones: the ground's wave along the foot (room under the copyright for the floating buttons). */}
                <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-80 [mask-image:linear-gradient(transparent,#000_45%)] lg:hidden">
                  <Image src={art.footer} alt="" fill sizes="100vw" className="object-cover object-bottom opacity-80" />
                </div>

                <div className="grid gap-10 sm:grid-cols-2 lg:contents">
                  <Reveal at={CUE.brand} className="lg:contents">
                    {/* The official logo, where the mockup draws a "DMT" wordmark. */}
                    <m.div variants={copyItem} custom={1} className="relative w-56 lg:absolute lg:left-[calc(var(--u)*64)] lg:top-[calc(var(--u)*421)] lg:w-[calc(var(--u)*268)]">
                      <Image
                        src={brand.logoSrc ?? "/images/discover-muaythai-logo.png"}
                        alt={brand.name}
                        width={brand.logoWidth}
                        height={brand.logoHeight}
                        sizes="(width >= 64rem) 17vw, 14rem"
                        quality={90}
                        className="h-auto w-full"
                      />
                    </m.div>
                    <m.p
                      variants={copyItem}
                      custom={-1}
                      className="mt-4 max-w-[19rem] text-[1.0625rem] leading-snug text-white/95 lg:absolute lg:left-[calc(var(--u)*64)] lg:top-[calc(var(--u)*542)] lg:mt-0 lg:max-w-none lg:whitespace-pre-line lg:text-[calc(var(--u)*20.8)] lg:leading-[calc(var(--u)*27)] lg:tracking-[-0.01em]"
                    >
                      {footer.tagline}
                    </m.p>

                    {/* The social links, in their glowing capsule. */}
                    <Reveal at={CUE.social} className="mt-6 lg:absolute lg:left-[calc(var(--u)*368)] lg:top-[calc(var(--u)*385)] lg:mt-0 lg:h-[calc(var(--u)*373)] lg:w-[calc(var(--u)*114)]">
                      <m.ul
                        variants={columnIn}
                        aria-label="DMT on social media"
                        className="inline-flex gap-3 rounded-full bg-[linear-gradient(180deg,#1d1416,#0d0d0f_55%,#1a1012)] p-2.5 shadow-[0_0_0_1px_rgb(255_40_50/0.55),0_0_22px_rgb(255_0_20/0.35),inset_0_0_18px_rgb(255_0_20/0.18)] lg:block lg:size-full lg:p-0 lg:shadow-[0_0_0_calc(var(--u)*1.5)_rgb(255_45_55/0.6),0_0_calc(var(--u)*26)_rgb(255_0_20/0.4),inset_0_0_calc(var(--u)*22)_rgb(255_0_20/0.2)]"
                      >
                        {footer.social.map((s, i) => (
                          <m.li key={s.network} variants={popIn} className="lg:absolute lg:left-[calc(var(--u)*22.5)]" style={{ top: `calc(var(--u) * ${CIRCLE_TOPS[i]})` }}>
                            <Link
                              href={s.href}
                              // The profiles open in a new tab; the placeholders stay on the page.
                              {...(s.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                              aria-label={s.href.startsWith("http") ? `${s.label} (opens in a new tab)` : s.label}
                              className={`flex size-12 items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_30%,#3a3a3f,#141416_70%)] text-white shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_6px_14px_rgb(0_0_0/0.6)] transition-[box-shadow,scale] duration-300 ease-strike hover:scale-105 hover:shadow-[0_0_0_2px_#ff2a35,0_0_18px_rgb(255_20_40/0.6)] lg:size-[calc(var(--u)*69)] ${
                                i === 0 ? "shadow-[0_0_0_2px_#ff2a35,0_0_18px_rgb(255_20_40/0.55)] lg:shadow-[0_0_0_calc(var(--u)*2.5)_#ff2a35,0_0_calc(var(--u)*20)_rgb(255_20_40/0.55)]" : "lg:shadow-[0_0_0_calc(var(--u)*1.2)_rgb(255_255_255/0.16),0_calc(var(--u)*6)_calc(var(--u)*14)_rgb(0_0_0/0.6)]"
                              }`}
                            >
                              <SocialIcon network={s.network} className={s.network === "x" ? "size-[38%]" : "size-[48%]"} />
                            </Link>
                          </m.li>
                        ))}
                      </m.ul>
                    </Reveal>
                  </Reveal>

                  {RULES_X.map((x) => (
                    <Reveal key={x} at={CUE.columns[0]} className="hidden lg:contents">
                      <m.span
                        aria-hidden
                        variants={ruleDown}
                        className="absolute top-[calc(var(--u)*410)] h-[calc(var(--u)*308)] w-px origin-top bg-[linear-gradient(180deg,transparent,rgb(255_255_255/0.22)_15%,rgb(255_255_255/0.22)_85%,transparent)]"
                        style={{ left: `calc(var(--u) * ${x})` }}
                      />
                    </Reveal>
                  ))}

                  {/* Quick links */}
                  <Reveal at={CUE.columns[0]} className="lg:absolute lg:left-[calc(var(--u)*565)] lg:top-[calc(var(--u)*386)]">
                    <nav aria-labelledby="footer-quick-links">
                      <ColumnHeading id="footer-quick-links">Quick Links</ColumnHeading>
                      <m.ul variants={columnIn} className="mt-4 grid grid-cols-2 gap-x-6 lg:absolute lg:left-[calc(var(--u)*18)] lg:top-[calc(var(--u)*53.4)] lg:mt-0 lg:block lg:w-[calc(var(--u)*209)]">
                        {footer.quickLinks.map((l) => (
                          <m.li key={l.label} variants={itemIn}>
                            <Link
                              href={l.href}
                              className="group/ql flex h-10 items-center justify-between gap-2 text-[0.9375rem] text-white/95 transition-colors hover:text-white lg:h-[calc(var(--u)*35.6)] lg:text-[calc(var(--u)*21)] lg:tracking-[-0.01em]"
                            >
                              {l.label}
                              <ChevronRight aria-hidden strokeWidth={2.2} className="size-4 text-white/80 transition-[translate,color] duration-300 ease-strike group-hover/ql:translate-x-1 group-hover/ql:text-[#ff2a35] lg:size-[calc(var(--u)*20)]" />
                            </Link>
                          </m.li>
                        ))}
                      </m.ul>
                    </nav>
                  </Reveal>

                  {/* Get involved */}
                  <Reveal at={CUE.columns[1]} className="lg:absolute lg:left-[calc(var(--u)*884.5)] lg:top-[calc(var(--u)*386)]">
                    <ColumnHeading id="footer-involved">Get Involved</ColumnHeading>
                    <m.ul variants={columnIn} aria-labelledby="footer-involved" className="mt-4 lg:absolute lg:-left-[calc(var(--u)*2.5)] lg:top-[calc(var(--u)*58)] lg:mt-0 lg:w-[calc(var(--u)*347)]">
                      {footer.involved.map((it, i) => (
                        <m.li key={it.title} variants={itemIn} className="relative lg:h-[calc(var(--u)*96)]">
                          {i > 0 && (
                            <span aria-hidden className="absolute -top-px left-0 right-3 h-px bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.28)_30%,rgb(255_255_255/0.28)_70%,transparent)] lg:-top-[calc(var(--u)*13)] lg:left-[calc(var(--u)*3)] lg:right-[calc(var(--u)*14)]" />
                          )}
                          <Link href={it.href} className="group/gi flex items-center gap-4 py-3 lg:block lg:h-full lg:p-0">
                            <m.span
                              aria-hidden
                              variants={popIn}
                              className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(160deg,#3a1418,#24090c)] text-[#ff1f2c] shadow-[inset_0_0_0_1px_rgb(255_60_70/0.18),0_0_18px_rgb(255_0_20/0.18)] transition-shadow duration-300 group-hover/gi:shadow-[inset_0_0_0_1px_rgb(255_60_70/0.5),0_0_22px_rgb(255_0_20/0.4)] lg:absolute lg:left-0 lg:top-0 lg:h-[calc(var(--u)*69)] lg:w-[calc(var(--u)*70)] lg:rounded-[calc(var(--u)*14)]"
                            >
                              <InvolvedIcon name={it.icon} strokeWidth={1.7} className="size-[62%]" />
                            </m.span>
                            <span className="min-w-0 flex-1 lg:absolute lg:left-[calc(var(--u)*99)] lg:top-[calc(var(--u)*-0.5)]">
                              <span className="block text-base font-bold tracking-[-0.01em] lg:text-[calc(var(--u)*21)] lg:leading-none lg:tracking-[-0.025em]">{it.title}</span>
                              <span className="mt-0.5 block whitespace-pre-line text-[0.8125rem] leading-snug text-white/85 lg:mt-[calc(var(--u)*4)] lg:text-[calc(var(--u)*16.4)] lg:leading-[calc(var(--u)*21)] lg:tracking-[-0.01em]">
                                {it.text}
                              </span>
                            </span>
                            <ChevronRight
                              aria-hidden
                              strokeWidth={2.2}
                              className="size-4 shrink-0 text-white/85 transition-[translate,color] duration-300 ease-strike group-hover/gi:translate-x-1 group-hover/gi:text-[#ff2a35] lg:absolute lg:left-[calc(var(--u)*334)] lg:top-[calc(var(--u)*25.5)] lg:size-[calc(var(--u)*20)]"
                            />
                          </Link>
                        </m.li>
                      ))}
                    </m.ul>
                  </Reveal>

                  {/* Contact us */}
                  <Reveal at={CUE.columns[2]} className="lg:absolute lg:left-[calc(var(--u)*1302)] lg:top-[calc(var(--u)*386)]">
                    <ColumnHeading id="footer-contact">Contact Us</ColumnHeading>
                    <m.address variants={columnIn} aria-labelledby="footer-contact" className="mt-4 block not-italic lg:absolute lg:left-[calc(var(--u)*10)] lg:top-[calc(var(--u)*57)] lg:mt-0 lg:w-[calc(var(--u)*270)]">
                      <ContactRow icon={<MapPin strokeWidth={1.6} className="size-full" />}>{footer.contact.place}</ContactRow>
                      <ContactRow icon={<Mail strokeWidth={1.6} className="size-full" />}>
                        <Link href={`mailto:${footer.contact.email}`} className="transition-colors hover:text-[#ff4a52]">
                          {footer.contact.email}
                        </Link>
                      </ContactRow>
                      <ContactRow icon={<Phone strokeWidth={1.6} className="size-full" />}>{footer.contact.phone}</ContactRow>
                      <ContactRow icon={<CalendarDays strokeWidth={1.6} className="size-full" />}>
                        <Link href={footer.contact.meeting.href} className="group/bm flex items-center justify-between gap-3 font-semibold lg:w-[calc(var(--u)*192)] lg:text-[1.04em]">
                          {footer.contact.meeting.label}
                          <ChevronRight aria-hidden strokeWidth={2.2} className="size-4 transition-[translate,color] duration-300 ease-strike group-hover/bm:translate-x-1 group-hover/bm:text-[#ff2a35] lg:size-[calc(var(--u)*20)]" />
                        </Link>
                      </ContactRow>
                    </m.address>
                  </Reveal>
                </div>

                {/* The foot: copyright and legal links. */}
                <Reveal at={CUE.base} className="mt-12 lg:contents">
                  <m.span aria-hidden variants={ruleWipeX} className="block h-px origin-left bg-white/30 lg:absolute lg:left-[calc(var(--u)*93)] lg:top-[calc(var(--u)*849)] lg:w-[calc(var(--u)*1485)]" />
                  <div className="mt-5 flex flex-col gap-3 text-[0.875rem] text-white/90 lg:contents lg:text-[calc(var(--u)*21)]">
                    <m.p variants={copyItem} custom={1} className="lg:absolute lg:left-[calc(var(--u)*93)] lg:top-[calc(var(--u)*869)] lg:text-[calc(var(--u)*19.7)] lg:leading-none lg:tracking-[-0.015em]">
                      © {footer.year} {footer.brand}. All Rights Reserved.
                    </m.p>
                    <m.ul variants={copyItem} custom={-1} className="flex items-center gap-[1.1em] lg:absolute lg:right-[calc(var(--u)*94)] lg:top-[calc(var(--u)*869)] lg:leading-none lg:tracking-[-0.015em]">
                      {footer.legal.map((l, i) => (
                        <li key={l.label} className="flex items-center gap-[1.1em]">
                          {i > 0 && <span aria-hidden className="h-[1em] w-px bg-white/70" />}
                          <Link href={l.href} className="transition-colors hover:text-white">
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </m.ul>
                  </div>
                </Reveal>
              </footer>
            </div>
          </div>
        </RevealScroll.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

const ruleWipeX: Variants = composited({
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { ...settle, duration: 1.2 } },
});

/** A footer column's heading: a red slash and the words in white italics. */
function ColumnHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <m.h3
      id={id}
      variants={copyItem}
      custom={1}
      className="flex items-center gap-3 font-heading text-[1.35rem] font-extrabold italic leading-none tracking-[-0.03em] lg:mt-[calc(var(--u)*3)] lg:gap-[calc(var(--u)*15.5)] lg:text-[calc(var(--u)*26.3)] lg:tracking-[-0.035em]"
    >
      <span aria-hidden className="block h-[0.92em] w-[0.3em] -skew-x-[22deg] rounded-[2px] bg-[linear-gradient(180deg,#ff3a42,#d8000f)]" />
      {children}
    </m.h3>
  );
}

/** One way to reach DMT: its red icon, and the words beside it. */
function ContactRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <m.div variants={itemIn} className="flex h-12 items-center gap-4 whitespace-nowrap text-[0.9375rem] text-white/95 lg:h-[calc(var(--u)*40)] lg:gap-0 lg:text-[calc(var(--u)*19.2)] lg:tracking-[-0.01em] lg:[&:not(:first-child)]:mt-[calc(var(--u)*15)]">
      <span aria-hidden className="block size-7 shrink-0 text-[#ff1f2c] lg:size-[calc(var(--u)*36)]">
        {icon}
      </span>
      <span className="lg:ml-[calc(var(--u)*39)]">{children}</span>
    </m.div>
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
