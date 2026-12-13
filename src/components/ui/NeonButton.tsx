import Link from "next/link";
import { ArrowRight, CalendarDays, Play } from "lucide-react";

interface NeonButtonProps {
  label: string;
  href: string;
  /**
   * lg: hero call to action · tall: chapter 03's, a little larger · xl: on
   * paper (chapter 02) · grand: chapter 04's, the largest · broad: the reach
   * section's · md: navigation.
   */
  size?: "md" | "lg" | "tall" | "xl" | "grand" | "broad";
  /**
   * glass: see-through dark fill, over photos · solid: solid black, on paper ·
   * halo: near-black, the tube glowing inwards (chapter 04).
   */
  tone?: "glass" | "solid" | "halo";
  /** A calendar before the label (booking). */
  lead?: "calendar";
  className?: string;
  onClick?: () => void;
}

const sizes = {
  // Chapter 01 mockup at 1672×941: 315 × 61 px, label 23 px (desktop scales with --u).
  lg: "h-14 px-7 text-[1.0625rem] lg:h-[max(3.25rem,calc(var(--u)*61))] lg:px-[max(1.75rem,calc(var(--u)*41))] lg:text-[max(1.0625rem,calc(var(--u)*23))]",
  // Chapter 03 mockup: 351 × 68 px, label 22.5 px.
  tall: "h-14 px-7 text-[1.0625rem] lg:h-[max(3.25rem,calc(var(--u)*68))] lg:px-[max(1.75rem,calc(var(--u)*41))] lg:text-[max(1.0625rem,calc(var(--u)*22.5))]",
  // Chapter 02 mockup: 426 × 71 px with a calendar, label 22.5 px bold. Lower minimums
  // than lg: the row must stay in proportion to fit the paper on small laptops.
  xl: "h-14 px-5 text-base font-bold max-lg:[@media(max-height:700px)]:h-12 lg:h-[max(2.625rem,calc(var(--u)*71))] lg:px-[max(1rem,calc(var(--u)*39))] lg:text-[max(0.8125rem,calc(var(--u)*22.5))]",
  // Chapter 04 mockup: 331 × 77 px, label 26.5 px.
  grand:
    "h-14 px-7 text-[1.0625rem] lg:h-[max(3.25rem,calc(var(--u)*77))] lg:px-[max(1.75rem,calc(var(--u)*56))] lg:text-[max(1.0625rem,calc(var(--u)*26.5))]",
  // "Our Reach" mockup: 302 × 62 px, label 21.5 px.
  broad:
    "h-14 px-7 text-[1.0625rem] lg:h-[max(3.25rem,calc(var(--u)*62))] lg:px-[max(1.5rem,calc(var(--u)*36))] lg:text-[max(1rem,calc(var(--u)*21.5))]",
  // Navigation: 189 × 53 px, label 20 px.
  md: "h-12 px-6 text-base lg:h-[max(2.75rem,calc(var(--u)*53))] lg:px-[max(1.25rem,calc(var(--u)*28))] lg:text-[max(0.9375rem,calc(var(--u)*20))]",
};

const tones = {
  glass: {
    fill: "font-medium bg-[#0b0c10]/80 hover:bg-[#16080c]/90",
    paint: "neon-spectrum",
    aura: "opacity-40",
    // An almost-white hot core (glowing over a dark photo).
    tube: "neon-spectrum-core [--neon-w:2.5px]",
  },
  solid: {
    // Solid black (the client had the mockup's plum removed).
    fill: "bg-[#070608] hover:bg-[#16080c]",
    paint: "neon-spectrum",
    aura: "opacity-75",
    // On paper the tube reads as saturated colour, and thicker.
    tube: "neon-spectrum [--neon-w:max(3px,calc(var(--u)*5))]",
  },
  halo: {
    fill: "font-medium bg-[#070608] hover:bg-[#16080c]",
    paint: "neon-spectrum",
    aura: "opacity-50",
    tube: "neon-spectrum-core [--neon-w:2px]",
  },
};

/**
 * Neon pill (chapter 01 design): a dark pill outlined by a glowing
 * red-to-cyan tube, as in the mockup. The tube is drawn three times: a wide soft
 * aura, a tighter glow and the crisp, almost-white core on top.
 */
export function NeonButton({
  label,
  href,
  size = "lg",
  tone = "glass",
  lead,
  className = "",
  onClick,
}: NeonButtonProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group/neon relative isolate inline-flex items-center justify-center whitespace-nowrap rounded-full text-white transition-[background-color,filter] duration-300 ease-strike focus-visible:outline-offset-4 ${tones[tone].fill} ${sizes[size]} ${className}`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute -inset-1 -z-10 rounded-full blur-[14px] transition-opacity duration-300 group-hover/neon:opacity-70 ${tones[tone].aura}`}
      >
        <span className={`neon-ring absolute inset-0 [--neon-w:7px] ${tones[tone].paint}`} />
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-px -z-10 rounded-full opacity-95 blur-[5px]"
      >
        <span className={`neon-ring absolute inset-0 [--neon-w:4px] ${tones[tone].paint}`} />
      </span>
      {tone === "halo" && (
        // The light spilling inwards, kept inside the pill.
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-full">
          <span className="absolute -inset-1 rounded-full opacity-90 blur-[max(7px,calc(var(--u)*10))]">
            <span className="neon-ring neon-spectrum absolute inset-0 [--neon-w:max(11px,calc(var(--u)*17))]" />
          </span>
        </span>
      )}
      <span
        aria-hidden
        className={`neon-ring pointer-events-none absolute inset-0 rounded-full ${tones[tone].tube}`}
      />
      <span className="relative flex items-center gap-[0.45em]">
        {lead === "calendar" && (
          <CalendarDays aria-hidden className="mr-[0.35em] size-[1.25em]" strokeWidth={1.5} />
        )}
        {label}
        <ArrowRight
          aria-hidden
          className="size-[0.95em] transition-transform duration-300 ease-strike group-hover/neon:translate-x-1"
          strokeWidth={1.75}
        />
      </span>
    </Link>
  );
}

/**
 * "Watch in Action" where it plays the slide's own video (chapter 04): a play
 * mark in a thin white ring (mockup: 58 px), label beside it.
 */
export function NeonPlayButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/play inline-flex items-center gap-4 whitespace-nowrap text-[1.0625rem] font-medium text-white [text-shadow:0_1px_10px_rgb(8_9_11/0.75)] focus-visible:outline-offset-4 lg:gap-[max(0.625rem,calc(var(--u)*12))] lg:text-[max(0.9375rem,calc(var(--u)*18.5))]"
    >
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-white/95 transition-[background-color,color,transform] duration-300 ease-strike group-hover/play:scale-105 group-hover/play:bg-white group-hover/play:text-ink lg:size-[max(2.75rem,calc(var(--u)*58))]">
        <Play aria-hidden className="ml-[8%] size-[46%] fill-current" strokeWidth={0} />
      </span>
      {label}
    </button>
  );
}

/**
 * "Watch our story": a play mark in a ring, label beside it. neon: a glowing
 * cyan ring, white label (over photos) · ink: a black ring, dark label (on
 * paper) · ring: a plain white ring, smaller (chapter 03).
 */
export function NeonPlayLink({
  label,
  href,
  tone = "neon",
  className = "",
}: {
  label: string;
  href: string;
  tone?: "neon" | "ink" | "ring";
  className?: string;
}) {
  if (tone === "ring")
    return (
      <Link
        href={href}
        className={`group/play inline-flex items-center gap-4 whitespace-nowrap text-[1.0625rem] font-medium text-white [text-shadow:0_1px_10px_rgb(8_9_11/0.75)] focus-visible:outline-offset-4 lg:gap-[max(0.75rem,calc(var(--u)*15))] lg:text-[max(0.9375rem,calc(var(--u)*18.5))] ${className}`}
      >
        {/* Mockup: 53 px ring. */}
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-white/90 transition-[background-color,color,transform] duration-300 ease-strike group-hover/play:scale-105 group-hover/play:bg-white group-hover/play:text-ink lg:size-[max(2.75rem,calc(var(--u)*53))]">
          <Play aria-hidden className="ml-[8%] size-[44%] fill-current" strokeWidth={0} />
        </span>
        {label}
      </Link>
    );

  if (tone === "ink")
    return (
      <Link
        href={href}
        className={`group/play inline-flex items-center gap-3 whitespace-nowrap text-[1.0625rem] font-bold text-paper-ink focus-visible:outline-offset-4 lg:gap-[max(0.5rem,calc(var(--u)*17))] lg:text-[max(0.8125rem,calc(var(--u)*21))] ${className}`}
      >
        {/* Mockup: 54 px ring. */}
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-paper-ink max-lg:[@media(max-height:700px)]:size-10 transition-[background-color,color,transform] duration-300 ease-strike group-hover/play:scale-105 group-hover/play:bg-paper-ink group-hover/play:text-white lg:size-[max(2.25rem,calc(var(--u)*54))] lg:border-[max(2px,calc(var(--u)*2.5))]">
          <Play aria-hidden className="ml-[8%] size-[44%] fill-current" strokeWidth={0} />
        </span>
        {label}
      </Link>
    );

  return (
    <Link
      href={href}
      className={`group/play inline-flex items-center gap-4 whitespace-nowrap font-medium text-white focus-visible:outline-offset-4 text-[1.0625rem] lg:gap-[max(0.875rem,calc(var(--u)*16))] lg:text-[max(1.0625rem,calc(var(--u)*21.6))] ${className}`}
    >
      {/* Mockup: 60 px ring. */}
      <span className="relative isolate inline-flex size-12 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-strike group-hover/play:scale-105 lg:size-[max(3rem,calc(var(--u)*60))]">
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-px -z-10 rounded-full opacity-90 blur-[5px]"
        >
          <span className="neon-ring neon-cyan absolute inset-0 [--neon-w:4px]" />
        </span>
        <span
          aria-hidden
          className="neon-ring neon-cyan-core pointer-events-none absolute inset-0 rounded-full [--neon-w:2.5px]"
        />
        <Play
          aria-hidden
          className="ml-[8%] size-[46%] fill-white text-white"
          strokeWidth={0}
        />
      </span>
      {label}
    </Link>
  );
}
