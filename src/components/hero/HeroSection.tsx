"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  useInView,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { surfaceOf, type HeroSlide as HeroSlideData } from "@/types/hero";
import { HERO_AUTOPLAY_MS } from "@/data/heroSlides";
import { useCarousel } from "@/hooks/useCarousel";
import {
  copyContainer,
  copyContainerReduced,
  copyItem,
  headlineLine,
  mediaVariants,
  mediaVariantsReduced,
  slideIntroVariants,
  slideVariants,
  slideVariantsReduced,
  ruleDraw,
  ruleWipe,
  staticItem,
  brushPaint,
  artRise,
  arcDraw,
  arcFlare,
} from "@/lib/animations";
import { HeroNavigation } from "./HeroNavigation";
import { MobileNavigation } from "./MobileNavigation";
import { HeroSlide } from "./HeroSlide";
import { HeroControls } from "./HeroControls";
import { HeroPrefetch } from "./HeroPrefetch";
import {
  HeroLifeContext,
  onPageReady,
  useLaterReady,
  useMediaQuery,
  type HeroLife,
} from "./HeroLife";
import { HeroStrike } from "./HeroStrike";

interface HeroSectionProps {
  slides: HeroSlideData[];
}

const SWIPE_THRESHOLD = 60;

export function HeroSection({ slides }: HeroSectionProps) {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  // On screen (scrolled mostly out of view, it pauses).
  const inView = useInView(sectionRef, { amount: 0.25 });

  // `null` = no explicit choice yet. Reduced-motion users never get autoplay by default.
  const [playChoice, setPlayChoice] = useState<boolean | null>(null);
  const playing = playChoice ?? !reduceMotion;
  const setPlaying = setPlayChoice;
  // Set once the visitor changes slide by hand, which stops autoplay: the current
  // progress bar is then shown full instead of stuck empty.
  const [steered, setSteered] = useState(false);
  const [held, setHeld] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Ambient motion (camera moves, particles, breathing light) keeps running while
  // people browse manually; the pause button freezes it along with the slideshow.
  const [userPaused, setUserPaused] = useState(false);
  const frozen = userPaused || menuOpen || !inView;
  const still = Boolean(reduceMotion);

  // A gallery slide (chapter 03) plays through its photos before the slideshow moves
  // on. Reached by hand, with autoplay stopped, it plays through them once and stays.
  const galleryRuns = (i: number) =>
    steered && !playing && !userPaused && !still && Boolean(slides[i]?.gallery);
  // Ambient CSS effects (breathing glow, textures) switch on once the page
  // has loaded. Set on the DOM directly so the switch doesn't re-render the hero
  // (the JSX value below never changes, so React leaves the attribute alone).
  useEffect(
    () => onPageReady(() => sectionRef.current?.setAttribute("data-ready", "true")),
    [],
  );
  // Next-slide prefetch waits for a further idle moment.
  const prefetchReady = useLaterReady();

  // Pointer parallax: desktop mice only, never with reduced motion.
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const parallax = finePointer && !still;
  const px = useSpring(0, { stiffness: 40, damping: 16, mass: 0.9 });
  const py = useSpring(0, { stiffness: 40, damping: 16, mass: 0.9 });
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!parallax || frozen || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const life = useMemo<HeroLife>(
    () => ({ frozen, still, px, py }),
    [frozen, still, px, py],
  );

  const { index, direction, step, progress, running, duration, goTo, next, prev } = useCarousel({
    count: slides.length,
    durationFor: (i) => slides[i]?.durationMs ?? HERO_AUTOPLAY_MS,
    modeFor: (i) => {
      if (menuOpen || !inView) return "paused";
      if (playing) return held ? "paused" : "advance";
      return galleryRuns(i) ? "once" : "paused";
    },
  });
  const galleryRunning = galleryRuns(index);
  const progressFull = !playing && !galleryRunning && (steered || playChoice === null);

  /** Any deliberate interaction stops autoplay; the play button resumes it. */
  const interact = useCallback(
    (action: () => void) => {
      setPlaying(false);
      setSteered(true);
      action();
    },
    [setPlaying],
  );

  const stopAutoplay = useCallback(() => setPlaying(false), [setPlaying]);

  /** A gallery photo chosen by hand: it stays; pressing play goes on from it. */
  const pickPhoto = useCallback(
    (at: number) => {
      setPlaying(false);
      setSteered(false);
      progress.set(at);
    },
    [setPlaying, progress],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") interact(next);
    if (e.key === "ArrowLeft") interact(prev);
  };

  // Touch swipe (plain pointer events: no gesture library needed).
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const onSwipeStart = (e: React.PointerEvent) => {
    swipeStart.current =
      e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  };
  const onSwipeEnd = (e: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const x = e.clientX - start.x;
    const y = e.clientY - start.y;
    if (Math.abs(x) < SWIPE_THRESHOLD || Math.abs(x) < Math.abs(y) * 1.5)
      return;
    interact(x < 0 ? next : prev);
  };

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const variants = useMemo(
    () =>
      reduceMotion
        ? {
            slide: slideVariantsReduced,
            media: mediaVariantsReduced,
            content: {
              container: copyContainerReduced,
              line: staticItem,
              rise: staticItem,
              brush: staticItem,
              item: staticItem,
              rule: staticItem,
              wipe: staticItem,
            },
            arcs: { draw: staticItem, flare: staticItem },
          }
        : {
            slide: slideVariants,
            media: mediaVariants,
            content: {
              container: copyContainer,
              line: headlineLine,
              rise: artRise,
              brush: brushPaint,
              item: copyItem,
              rule: ruleDraw,
              wipe: ruleWipe,
            },
            arcs: { draw: arcDraw, flare: arcFlare },
          },
    [reduceMotion],
  );

  const slide = slides[index];
  // The menu and controls turn dark over a paper chapter.
  const surface = surfaceOf(slide.design);

  return (
    // Slim animation runtime: only the features the hero uses (no drag/layout).
    <LazyMotion features={domAnimation} strict>
      <HeroLifeContext.Provider value={life}>
        {/* The top bar is fixed to the window for the whole page, so it sits outside the
            hero's own stacking context (isolate), above every later section. */}
        <HeroNavigation
          surface={surface}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <MobileNavigation open={menuOpen} onClose={closeMenu} />
        <section
          ref={sectionRef}
          aria-roledescription="carousel"
          aria-label="Discover Muaythai — our story in four chapters"
          onKeyDown={onKeyDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          data-frozen={frozen}
          data-ready="false"
          className="relative isolate overflow-hidden bg-ink"
        >
          <h1 className="sr-only">Discover Muaythai — Birth of a Hero</h1>

          <div
            onPointerDown={onSwipeStart}
            onPointerUp={onSwipeEnd}
            onPointerCancel={() => (swipeStart.current = null)}
            style={{ touchAction: "pan-y" }}
            aria-live={playing || galleryRunning ? "off" : "polite"}
            className="grid"
          >
            {/* The next chapter wipes in over the current one (no dip to black). */}
            <AnimatePresence initial custom={direction}>
              <HeroSlide
                key={slide.id}
                slide={slide}
                position={index + 1}
                total={slides.length}
                isFirst={index === 0}
                direction={direction}
                slideVariants={step === 0 ? slideIntroVariants : variants.slide}
                mediaVariants={variants.media}
                contentVariants={variants.content}
                arcVariants={variants.arcs}
                progress={progress}
                onInteract={stopAutoplay}
                onPickPhoto={pickPhoto}
              />
            </AnimatePresence>
          </div>

          {step > 0 && !still && (
            <HeroStrike key={step} direction={direction} />
          )}

          {prefetchReady && (
            <HeroPrefetch slide={slides[(index + 1) % slides.length]} />
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
            <HeroControls
              surface={surface}
              slides={slides}
              index={index}
              playing={playing}
              timer={{ progress, running, duration, full: progressFull }}
              onPrev={() => interact(prev)}
              onNext={() => interact(next)}
              onSelect={(i) => interact(() => goTo(i))}
              onTogglePlay={() => {
                setPlaying(!playing);
                setUserPaused(playing);
                setSteered(false);
              }}
              onHold={setHeld}
            />
          </div>
        </section>
      </HeroLifeContext.Provider>
    </LazyMotion>
  );
}
