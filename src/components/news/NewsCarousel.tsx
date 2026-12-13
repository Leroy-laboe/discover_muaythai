"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  animate,
  m,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight, Megaphone, Pause, Play } from "lucide-react";
import { REDUCED_MOTION, useMediaQuery } from "@/components/hero/HeroLife";
import { news, type NewsStory } from "@/data/news";
import { easeStrike } from "@/lib/animations";
import { NewsTag } from "./NewsTag";

/*
 * The desktop news carousel, after the client's carousel mockup: a cover-flow
 * gallery in real 3D. The stories stand round a curve facing the visitor, one
 * in the centre (the hero: large, leaning back a little, with its summary and
 * the "Featured" tag), two either side, turned inwards and set back, with just
 * their tag, date and title, and the rest out of sight behind. Sizes are
 * mockup px times --k (set by the section).
 *
 * The geometry is fitted to the mockup's card corners (a camera 1190 px away,
 * eye level 107 px below the centre card's middle, which is why the far edges
 * of the side cards close in more at the top than the foot): the cards are
 * placed in depth and turned, and the perspective does the rest, so their
 * shrinking, foreshortening and overlap all follow from one camera.
 *
 * `pos` is where the carousel has turned to, in stories (fractional while it
 * moves): every card's place, size, depth and angle follow from how far it is
 * from `pos`, so dragging turns it continuously and a release settles on a story.
 *
 * It turns by itself every few seconds while in view, and holds while the
 * pointer is over it or the focus is in it, for a while after any use, and
 * for good once paused with its button (WCAG 2.2.2). Never with reduced motion.
 */

/**
 * A card's place by how many stories it is from the centre (0, 1, 2, 3), in mockup px and degrees:
 * size, the middle's place (x, y) and depth (z, away from the visitor when negative), the turn
 * about its upright (r: the inner edge away) and its lean back (rx), opacity, the haze of distance (f),
 * how strongly the red light glows in its glass (g), and how much of the glass slab's edge shows (t, px).
 */
const SLOTS = [
  { w: 624, h: 487, x: 0, y: 0, z: 0, r: 0, rx: 4.7, o: 1, f: 0, g: 1, t: 0 },
  { w: 300, h: 444, x: 455, y: 12, z: -150, r: 46, rx: 0, o: 1, f: 0, g: 0.55, t: 5 },
  { w: 300, h: 444, x: 790, y: 6, z: -330, r: 58, rx: 0, o: 0.94, f: 0.04, g: 0.16, t: 7 },
  { w: 300, h: 444, x: 940, y: 2, z: -520, r: 66, rx: 0, o: 0, f: 0.2, g: 0, t: 7 },
];
const LAST = SLOTS.length - 1;
/** The camera: its distance, and how far below the centre card's middle the eye is (mockup px). */
const CAMERA = { distance: 1190, eyeBelow: 107 };
/** How far the arrows sit from the centre (mockup px). */
const ARROW_X = 823;

/** How long each story stays in the centre (the hero's pace). */
const AUTOPLAY_MS = 4000;
/** After the visitor has used the carousel, it waits this long before turning by itself again. */
const IDLE_MS = 6000;

type Slot = (typeof SLOTS)[number];

/** The place of a card `d` stories from the centre (left of it when negative), between slots when `d` is fractional. */
function slotAt(d: number): Slot {
  const a = Math.min(Math.abs(d), LAST);
  const i = Math.min(Math.floor(a), LAST - 1);
  const t = a - i;
  const [p, q] = [SLOTS[i], SLOTS[i + 1]];
  const mix = (u: number, v: number) => u + (v - u) * t;
  const side = d < 0 ? -1 : 1;
  // Left cards turn their right (inner) edge away, right cards their left edge.
  return {
    w: mix(p.w, q.w),
    h: mix(p.h, q.h),
    x: side * mix(p.x, q.x),
    y: mix(p.y, q.y),
    z: mix(p.z, q.z),
    r: -side * mix(p.r, q.r),
    rx: mix(p.rx, q.rx),
    o: mix(p.o, q.o),
    f: mix(p.f, q.f),
    g: mix(p.g, q.g),
    t: mix(p.t, q.t),
  };
}

/** `v` brought into [-n/2, n/2): how far, round the carousel, one place is from another. */
const wrap = (v: number, n: number) => ((((v + n / 2) % n) + n) % n) - n / 2;
const mod = (v: number, n: number) => ((v % n) + n) % n;
/** The time, for the hold after a use (read in handlers and timers only). */
const clock = () => Date.now();

export function NewsCarousel({ stories }: { stories: NewsStory[] }) {
  const n = stories.length;
  const reduceMotion = useMediaQuery(REDUCED_MOTION);
  const pos = useMotionValue(0);
  /** px per mockup px (from the centre card's box). */
  const k = useMotionValue(1);
  const [active, setActive] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [announce, setAnnounce] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const inView = useInView(rootRef, { amount: 0.4 });
  const run = useRef<AnimationPlaybackControls | null>(null);
  /** Why it is holding: pointer over it, focus in it, a drag; and when it was last used. */
  const hold = useRef({ hover: false, focus: false, drag: false, used: 0 });
  /** Set by the visitor's moves (announced, and the focus follows a keyboard move); not by autoplay. */
  const byVisitor = useRef<"pointer" | "keys" | null>(null);
  const drag = useRef<{ id: number; x0: number; p0: number; moved: boolean; lastX: number; lastT: number; v: number } | null>(null);
  const justDragged = useRef(false);

  useMotionValueEvent(pos, "change", (v) => setActive(mod(Math.round(v), n)));

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    const measure = () => k.set(deck.offsetWidth / SLOTS[0].w);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(deck);
    return () => observer.disconnect();
  }, [k]);

  const turnTo = useCallback(
    (target: number, velocity = 0) => {
      run.current?.stop();
      run.current = animate(
        pos,
        target,
        reduceMotion
          ? { duration: 0 }
          : velocity
            ? { type: "spring", stiffness: 150, damping: 26, velocity }
            : { duration: 0.7, ease: easeStrike },
      );
    },
    [pos, reduceMotion],
  );

  const markUsed = (how: "pointer" | "keys") => {
    hold.current.used = clock();
    byVisitor.current = how;
  };
  /** One story on (1) or back (-1). */
  const step = (dir: number, how: "pointer" | "keys" = "pointer") => {
    markUsed(how);
    turnTo(Math.round(pos.get()) + dir);
  };
  /** Bring story `i` to the centre, the short way round. */
  const show = (i: number, how: "pointer" | "keys" = "pointer") => {
    markUsed(how);
    const c = Math.round(pos.get());
    turnTo(c + wrap(i - c, n));
  };

  // The visitor's moves are announced; a keyboard move takes the focus to the new centre story.
  useEffect(() => {
    if (!byVisitor.current) return;
    setAnnounce(`Story ${active + 1} of ${n}: ${stories[active].title}`);
    if (byVisitor.current === "keys" && rootRef.current?.contains(document.activeElement)) {
      links.current[active]?.focus({ preventScroll: true });
    }
  }, [active, n, stories]);

  useEffect(() => {
    if (stopped || reduceMotion || !inView || n < 2) return;
    const timer = setInterval(() => {
      const h = hold.current;
      if (h.hover || h.focus || h.drag || document.hidden || clock() - h.used < IDLE_MS) return;
      byVisitor.current = null;
      turnTo(Math.round(pos.get()) + 1);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [stopped, reduceMotion, inView, n, pos, turnTo]);

  // Drag to turn: one story per side card's distance from the centre.
  const onPointerDown = (e: React.PointerEvent) => {
    // A new press: whatever the last drag left behind no longer applies to the click this one may make.
    justDragged.current = false;
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    drag.current = { id: e.pointerId, x0: e.clientX, p0: pos.get(), moved: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x0) < 6) return;
      // Only now is it a drag: it takes the carousel from wherever a turn has brought it (a plain click leaves the turn to finish).
      d.moved = true;
      run.current?.stop();
      d.p0 = pos.get();
      d.x0 = e.clientX;
      hold.current.drag = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    pos.set(d.p0 - (e.clientX - d.x0) / (SLOTS[1].x * k.get()));
    const now = e.timeStamp;
    if (now > d.lastT) d.v = (e.clientX - d.lastX) / (now - d.lastT);
    d.lastX = e.clientX;
    d.lastT = now;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    hold.current.drag = false;
    markUsed("pointer");
    justDragged.current = true;
    // A flick carries on: its speed (stories a second) decides where it settles. A pointer that stopped before letting go has none.
    const v = e.timeStamp - d.lastT > 90 ? 0 : d.v;
    const velocity = (-v * 1000) / (SLOTS[1].x * k.get());
    turnTo(Math.round(pos.get() + velocity * 0.16), velocity);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowLeft: () => step(-1, "keys"),
      ArrowRight: () => step(1, "keys"),
      Home: () => show(0, "keys"),
      End: () => show(n - 1, "keys"),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Latest news"
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === "mouse" && (hold.current.hover = true)}
      onPointerLeave={() => (hold.current.hover = false)}
      onFocus={() => (hold.current.focus = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) hold.current.focus = false;
      }}
      className="relative h-full w-full"
    >
      {/* The cards: dragged anywhere across this band. */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (!justDragged.current) return;
          justDragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="absolute inset-x-0 top-0 h-[calc(var(--k)*560)] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        {/* The centre card's box: the others are placed from its middle, and the camera looks from in front of it. */}
        <div
          ref={deckRef}
          className="absolute left-1/2 top-[calc(var(--k)*280)] h-[calc(var(--k)*487)] w-[calc(var(--k)*624)] -translate-x-1/2 -translate-y-1/2"
          style={{
            perspective: `calc(var(--k) * ${CAMERA.distance})`,
            perspectiveOrigin: `50% calc(50% + var(--k) * ${CAMERA.eyeBelow})`,
          }}
        >
          {/* The red light the centre card throws on the floor (restrained: a wash, not a neon pool). */}
          <div aria-hidden className="pointer-events-none absolute -bottom-[calc(var(--k)*50)] left-1/2 h-[calc(var(--k)*92)] w-[calc(var(--k)*720)] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_32_56/0.62),rgb(255_32_56/0.2)_55%,transparent)]" />
          {stories.map((story, i) => (
            <DeckCard
              key={story.href}
              story={story}
              i={i}
              n={n}
              pos={pos}
              k={k}
              centre={i === active}
              onPick={() => show(i)}
              linkRef={(el) => {
                links.current[i] = el;
              }}
            />
          ))}
        </div>
      </div>

      {/* Back and on. */}
      {[-1, 1].map((dir) => {
        const Icon = dir < 0 ? ChevronLeft : ChevronRight;
        return (
          <button
            key={dir}
            type="button"
            onClick={() => step(dir)}
            aria-label={dir < 0 ? "Previous story" : "Next story"}
            className="btn btn-icon absolute top-[calc(var(--k)*303)] size-[calc(var(--k)*66)] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `calc(50% + var(--k) * ${dir * ARROW_X})` }}
          >
            <Icon aria-hidden strokeWidth={2.2} className="size-[45%]" />
          </button>
        );
      })}

      {/* A dot per story, and the pause button. */}
      <div className="absolute left-1/2 top-[calc(var(--k)*579)] flex -translate-x-1/2 -translate-y-1/2 items-center gap-[calc(var(--k)*6)]">
        <div role="group" aria-label="Choose a story" className="flex items-center gap-[calc(var(--k)*6)]">
          {stories.map((story, i) => {
            const on = i === active;
            return (
              <button
                key={story.href}
                type="button"
                onClick={() => show(i)}
                aria-label={`Story ${i + 1}: ${story.title}`}
                aria-current={on ? "true" : undefined}
                className="group/dot grid size-[calc(var(--k)*30)] place-items-center rounded-full"
              >
                <span
                  className={`block size-[calc(var(--k)*17)] rounded-full transition-[background-color,box-shadow] duration-300 ${
                    on
                      ? "bg-[#e5091a] shadow-[0_0_calc(var(--k)*10)_rgb(229_9_26/0.6)]"
                      : "bg-white shadow-[inset_0_0_0_calc(var(--k)*2)_#cbc4c5] group-hover/dot:shadow-[inset_0_0_0_calc(var(--k)*2)_#e5091a]"
                  }`}
                />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            setStopped((s) => !s);
            hold.current.used = clock();
          }}
          aria-label={stopped ? "Play the news carousel" : "Pause the news carousel"}
          aria-pressed={stopped}
          className="ml-[calc(var(--k)*8)] grid size-[calc(var(--k)*30)] place-items-center rounded-full text-[#6d6466] transition-colors hover:text-[#e5091a]"
        >
          {stopped ? (
            <Play aria-hidden strokeWidth={2.2} className="size-[calc(var(--k)*16)] fill-current" />
          ) : (
            <Pause aria-hidden strokeWidth={2.2} className="size-[calc(var(--k)*16)] fill-current" />
          )}
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

/** A card's style value from its distance to the centre (`d`) and the size of a mockup px (`k`). */
function useSlotValue<T extends number | string>(d: MotionValue<number>, k: MotionValue<number>, f: (s: Slot, kk: number, dd: number) => T) {
  return useTransform([d, k], ([dd, kk]: number[]) => f(slotAt(dd), kk, dd));
}

interface DeckCardProps {
  story: NewsStory;
  i: number;
  n: number;
  pos: MotionValue<number>;
  k: MotionValue<number>;
  /** In the centre now (the only card that is a link to its story). */
  centre: boolean;
  onPick: () => void;
  linkRef: (el: HTMLAnchorElement | null) => void;
}

/** One story on the carousel: its place follows `pos`; its copy changes from the side card's to the centre card's as it nears the middle. */
function DeckCard({ story, i, n, pos, k, centre, onPick, linkRef }: DeckCardProps) {
  const d = useTransform(pos, (p) => wrap(i - p, n));

  const width = useSlotValue(d, k, (s, kk) => s.w * kk);
  const height = useSlotValue(d, k, (s, kk) => s.h * kk);
  const x = useSlotValue(d, k, (s, kk) => (s.x - s.w / 2) * kk);
  const y = useSlotValue(d, k, (s, kk) => (s.y - s.h / 2) * kk);
  const z = useSlotValue(d, k, (s, kk) => s.z * kk);
  const rotateY = useSlotValue(d, k, (s) => s.r);
  const rotateX = useSlotValue(d, k, (s) => s.rx);
  const opacity = useSlotValue(d, k, (s) => s.o);
  const haze = useSlotValue(d, k, (s) => s.f);
  const glow = useSlotValue(d, k, (s) => s.g);
  const frost = useSlotValue(d, k, (s) => 1 - s.g);
  // The glass slab's edge, showing on the side turned towards the visitor (the outer one).
  const edge = useSlotValue(d, k, (s, kk, dd) => {
    const t = s.t * kk;
    const out = dd < 0 ? -t : t;
    return t < 0.2 ? "none" : `${out}px ${t * 0.3}px 0 0 rgb(226 219 221), ${out}px ${t * 0.3}px ${t * 1.8}px ${t * 0.2}px rgb(70 0 15 / 0.2)`;
  });
  // The side copy keeps clear of the edge the centre card overlaps (the inner one).
  const padLeft = useSlotValue(d, k, (_, kk, dd) => (dd > 0 ? 76 : 26) * kk);
  const padRight = useSlotValue(d, k, (_, kk, dd) => (dd < 0 ? 76 : 26) * kk);
  const zIndex = useSlotValue(d, k, (_, __, dd) => Math.round(100 - Math.abs(dd) * 10));
  const pointerEvents = useSlotValue(d, k, (s) => (s.o < 0.05 ? "none" : "auto"));
  /** The centre card's copy, glow and brush; and the side card's copy. */
  const hero = useSlotValue(d, k, (_, __, dd) => Math.max(0, 1 - Math.abs(dd) / 0.45));
  const side = useSlotValue(d, k, (_, __, dd) => Math.min(1, Math.max(0, (Math.abs(dd) - 0.4) / 0.45)));

  const titleId = `news-card-${i}`;
  // Upright side cards need the photo's across-focus, the wide centre card its up-down one.
  const focus = `${story.photo.focus.small.split(" ")[0]} ${story.photo.focus.featured.split(" ")[1]}`;
  const looks = { hero, side, haze, glow, frost, padLeft, padRight };

  return (
    <m.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${i + 1} of ${n}`}
      aria-hidden={!centre}
      onClick={(e) => {
        if (centre) return;
        e.preventDefault();
        onPick();
      }}
      className={`group/card absolute left-1/2 top-1/2 will-change-transform ${centre ? "" : "cursor-pointer"}`}
      style={{ width, height, x, y, z, rotateX, rotateY, opacity, zIndex, pointerEvents }}
    >
      {/*
       * The reflection in the glossy floor: the card mirrored below it, from its foot (its lit rim
       * first), in its own plane (so it follows the card's perspective), soft, and fading into the
       * floor. Only a short strip shows. Soft without a blur filter (too dear to repaint while the
       * cards turn): a small copy of the photo, and the copy drawn as a glow.
       */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[calc(100%+var(--k)*1.5)] h-[30%] overflow-hidden [mask-composite:intersect] [mask-image:linear-gradient(rgb(0_0_0/0.62),rgb(0_0_0/0.34)_20%,rgb(0_0_0/0.13)_52%,transparent),linear-gradient(to_right,transparent,#000_5%,#000_95%,transparent)]"
      >
        <div className="absolute inset-x-0 top-0 h-[calc(100%/0.3)] -scale-y-100 overflow-hidden rounded-[calc(var(--k)*22)] bg-[#141518] text-transparent [&_*]:text-transparent! [&_*]:[text-shadow:0_0_calc(var(--k)*3.6)_rgb(255_255_255/0.9)] [&_svg]:opacity-0">
          <CardFace story={story} focus={focus} looks={looks} mirror />
        </div>
      </div>

      {/* The glass slab's edge (on the turned cards). */}
      <m.span aria-hidden className="absolute inset-0 rounded-[calc(var(--k)*22)]" style={{ boxShadow: edge }} />
      {/* A faint shade beneath, and the red light the glass throws round it, kept close to the edges (the lit cards most). */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[calc(var(--k)*22)] shadow-[0_calc(var(--k)*3)_calc(var(--k)*8)_rgb(30_10_14/0.12),0_calc(var(--k)*14)_calc(var(--k)*24)_calc(var(--k)*-12)_rgb(30_10_14/0.16)]"
      />
      <m.span
        aria-hidden
        className="absolute inset-0 rounded-[calc(var(--k)*22)] shadow-[0_0_0_calc(var(--k)*1)_rgb(255_206_214/0.85),0_0_calc(var(--k)*12)_rgb(255_30_60/0.55),0_calc(var(--k)*10)_calc(var(--k)*22)_calc(var(--k)*-4)_rgb(255_20_50/0.42)]"
        style={{ opacity: glow }}
      />

      <div className="absolute inset-0 overflow-hidden rounded-[calc(var(--k)*22)] bg-[#141518] text-white">
        <CardFace story={story} focus={focus} looks={looks} titleId={titleId} />
      </div>

      {/* The link: the whole card, in the centre only (a side card is a way to bring it there). */}
      <Link
        ref={linkRef}
        href={story.href}
        draggable={false}
        tabIndex={centre ? 0 : -1}
        aria-labelledby={titleId}
        onClick={(e) => {
          if (!centre) e.preventDefault();
        }}
        className="absolute inset-0 z-10 rounded-[calc(var(--k)*22)] focus-visible:-outline-offset-4 focus-visible:outline-white!"
      />
    </m.div>
  );
}

type Looks = Record<"hero" | "side" | "haze" | "glow" | "frost" | "padLeft" | "padRight", MotionValue<number>>;

/**
 * A card's face: the photo, its shade, and the centre card's or the side card's copy (whichever the
 * card is nearer). Drawn twice: on the card, and mirrored in its reflection (`mirror`: a small copy
 * of the photo, and no heading, so the story's title is read once).
 */
function CardFace({ story, focus, looks, titleId, mirror = false }: { story: NewsStory; focus: string; looks: Looks; titleId?: string; mirror?: boolean }) {
  const Title = mirror ? "p" : "h3";
  return (
    <>
      <Image
        src={story.photo.src}
        alt=""
        fill
        draggable={false}
        sizes={mirror ? "96px" : "(width >= 64rem) 48vw, 1px"}
        quality={mirror ? 75 : 90}
        className={`object-cover ${mirror ? "" : "transition-transform duration-700 ease-strike group-hover/card:scale-[1.03]"}`}
        style={{ objectPosition: focus }}
      />
      {/* Shade under the copy: charcoal, with a darker left side in the centre (under the summary). */}
      <m.span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_12/0.92),rgb(10_10_12/0.55)_40%,transparent_68%),linear-gradient(to_right,rgb(10_10_12/0.45),transparent_60%)]"
        style={{ opacity: looks.hero }}
      />
      <m.span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_top,rgb(12_10_12/0.95),rgb(20_14_16/0.66)_38%,transparent_66%)]"
        style={{ opacity: looks.side }}
      />
      <m.span aria-hidden className="absolute bottom-0 right-0 aspect-[386/179] w-[calc(var(--k)*360)]" style={{ opacity: looks.hero }}>
        <Image src={news.backdrop.cardBrush} alt="" fill draggable={false} sizes="22vw" />
      </m.span>

      {/* The centre card's copy, laid out at its width (it fades as the card turns away; faint in the reflection, under the dots). */}
      <div className={mirror ? "opacity-25" : undefined}>
        <m.div className="absolute inset-y-0 left-0 w-[calc(var(--k)*624)]" style={{ opacity: looks.hero }}>
          <span className="absolute left-[calc(var(--k)*44)] top-[calc(var(--k)*40)] inline-flex h-[calc(var(--k)*40)] items-center gap-[calc(var(--k)*10)] rounded-full bg-[linear-gradient(90deg,#ec020f,#fc1541)] pl-[calc(var(--k)*15)] pr-[calc(var(--k)*19)] text-[calc(var(--k)*17)] font-bold uppercase tracking-[0.02em] shadow-[0_calc(var(--k)*8)_calc(var(--k)*20)_calc(var(--k)*-6)_rgb(236_2_15/0.65)]">
            <Megaphone aria-hidden strokeWidth={2} className="size-[1.45em]" />
            {news.featuredLabel}
          </span>
          <div className="absolute inset-x-0 bottom-0 pb-[calc(var(--k)*34)] pl-[calc(var(--k)*44)] pr-[calc(var(--k)*110)]">
            <p className="flex items-center gap-[calc(var(--k)*9)] text-[calc(var(--k)*18)] font-medium">
              <CalendarDays aria-hidden strokeWidth={1.75} className="size-[1.3em]" />
              <time dateTime={story.date}>{story.dateLabel}</time>
            </p>
            <Title
              id={titleId}
              className="mt-[calc(var(--k)*10)] max-w-[calc(var(--k)*470)] text-[calc(var(--k)*37)] font-[850] italic leading-[calc(var(--k)*40)] text-pretty"
            >
              {story.title}
            </Title>
            <p className="mt-[calc(var(--k)*12)] text-[calc(var(--k)*17.5)] leading-[calc(var(--k)*22.5)] text-white/90">
              {story.summary.replace("\n", " ")}
            </p>
          </div>
        </m.div>
      </div>

      {/* The side card's copy: tag, date, title. */}
      <m.div aria-hidden className="absolute inset-x-0 bottom-0 pb-[calc(var(--k)*36)]" style={{ opacity: looks.side, paddingLeft: looks.padLeft, paddingRight: looks.padRight }}>
        <NewsTag tag={story.tag} className="h-[calc(var(--k)*30)] px-[calc(var(--k)*13)] text-[calc(var(--k)*13)]" />
        <p className="mt-[calc(var(--k)*13)] flex items-center gap-[calc(var(--k)*8)] text-[calc(var(--k)*16.5)]">
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-[1.25em]" />
          {story.dateLabel}
        </p>
        <p className="mt-[calc(var(--k)*9)] line-clamp-4 text-[calc(var(--k)*23)] font-extrabold italic leading-[calc(var(--k)*26.5)] tracking-[-0.02em]">
          {story.title}
        </p>
      </m.div>

      {/* The haze of distance: cards further back fade towards the floor's colour. */}
      <m.span aria-hidden className="pointer-events-none absolute inset-0 bg-[#fbeff1]" style={{ opacity: looks.haze }} />

      {/* The glass: a faint sheen along the top, and (where no red light is) daylight coming through at the foot. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.08),transparent_6%)]" />
      <m.span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(255_240_243/0.22),rgb(255_240_243/0.06)_5%,transparent_10%)]"
        style={{ opacity: looks.frost }}
      />
      {/* Red light inside the glass along its edges, strongest at the foot. */}
      <m.span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_calc(var(--k)*14)_rgb(255_28_52/0.6),inset_0_calc(var(--k)*-16)_calc(var(--k)*22)_calc(var(--k)*-6)_rgb(255_30_50/0.95),inset_0_calc(var(--k)*-3)_calc(var(--k)*5)_rgb(255_60_80/0.9)]"
        style={{ opacity: looks.glow }}
      />
      {/* The rim: a crisp white edge, brightest along the top and the foot. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_calc(var(--k)*1.5)_rgb(255_255_255/0.62),inset_0_calc(var(--k)*2)_0_rgb(255_255_255/0.6),inset_0_calc(var(--k)*-2.5)_0_rgb(255_240_243/0.9)]"
      />
    </>
  );
}
