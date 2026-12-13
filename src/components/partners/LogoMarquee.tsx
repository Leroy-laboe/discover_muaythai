import type { CSSProperties } from "react";
import type { Partner } from "@/data/partners";
import { PartnerLogo } from "./PartnerLogo";

/** Copies of the logos in each half of the track: enough for a half to be wider than the window on every screen. */
const COPIES = 2;

/**
 * The partners' logos gliding left without end, each followed by a rule. The
 * track holds two identical halves and slides one half's width, then starts
 * again, so the join never shows. A CSS animation of the transform alone, so
 * it costs the main thread nothing. Hovering pauses it; with reduced motion
 * it stands still and only the first set shows, centred. Each logo takes the
 * same time to go by, however many there are.
 */
export function LogoMarquee({ organisations, className = "" }: { organisations: Partner[]; className?: string }) {
  const half = Array.from({ length: COPIES }, () => organisations).flat();

  return (
    <div
      className={`group overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] motion-reduce:[mask-image:none] ${className}`}
    >
      <div className="flex h-full w-max animate-[logo-marquee_var(--marquee-time)_linear_infinite] [--marquee-time:calc(var(--logos)*3s)] group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center lg:[--marquee-time:calc(var(--logos)*6.33s)]"
        style={{ "--logos": half.length } as CSSProperties}
      >
        {[0, 1].map((h) => (
          <ul key={h} aria-hidden={h === 1 || undefined} className="contents">
            {half.map((org, i) => {
              const copy = h > 0 || i >= organisations.length;
              return (
                <li
                  key={`${org.id}-${i}`}
                  aria-hidden={(h === 0 && copy) || undefined}
                  className={`relative flex h-full w-40 shrink-0 items-center justify-center sm:w-48 lg:w-[calc(var(--u)*308)] ${copy ? "motion-reduce:hidden" : ""}`}
                >
                  <PartnerLogo
                    partner={org}
                    decorative={copy}
                    sizes="(width >= 64rem) 15vw, 30vw"
                    className="text-[length:calc(var(--lh)*0.5px)] sm:text-[length:calc(var(--lh)*0.6px)] lg:text-[length:calc(var(--u)*var(--lh))]"
                    style={{ "--lh": org.logo.height } as CSSProperties}
                  />
                  {/* The rule after each logo (desktop, as in the mockup). */}
                  <span
                    aria-hidden
                    className={`absolute right-0 top-1/2 hidden w-[calc(var(--u)*1.5)] -translate-y-1/2 bg-[#dcdcdf] lg:block lg:h-[calc(var(--u)*60)] ${i === organisations.length - 1 ? "motion-reduce:lg:hidden" : ""}`}
                  />
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </div>
  );
}
