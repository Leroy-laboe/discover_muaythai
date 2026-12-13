import { useId } from "react";
import type { HeroPillar } from "@/types/hero";

/** The mockup's icon red (chapter 03): a touch pinker than the headline red. */
const RED = "#ec2450";

/**
 * Two-tone line icons for the programme pillars (chapter 03 mockup): white
 * fading into red, with solid red accents (the tassel, the middle head, the
 * bulb, the bars). Drawn on a 48 × 40 grid, 2 px lines at mockup size.
 */
export function PillarIcon({
  icon,
  className,
}: {
  icon: HeroPillar["icon"];
  className?: string;
}) {
  const fade = `pillar-${useId().replace(/[^\w-]/g, "")}`;
  const ink = `url(#${fade})`;

  return (
    <svg
      aria-hidden
      viewBox="0 0 48 40"
      fill="none"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <defs>
        <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="8" y1="6" x2="42" y2="36">
          <stop offset="0.3" stopColor="#fff" />
          <stop offset="1" stopColor={RED} />
        </linearGradient>
      </defs>
      {icon === "leadership" && (
        <>
          <path d="M3 13 24 4l21 9-21 9Z" stroke={ink} />
          <path d="M10.5 17v10.5c0 4 6.5 7 13.5 7s13.5-3 13.5-7V17" stroke={ink} />
          <path d="M42 14.5V25" stroke={RED} />
          <path d="m40.3 24.6 1.7 4.4 1.7-4.4Z" fill={RED} stroke={RED} strokeWidth={1} />
        </>
      )}
      {icon === "teamwork" && (
        <>
          <circle cx="11.5" cy="13.5" r="4.4" stroke="#fff" />
          <path d="M3.5 32.5v-2.2c0-4.2 3-7.2 7.4-7.6" stroke="#fff" />
          <circle cx="36.5" cy="13.5" r="4.4" stroke={ink} />
          <path d="M44.5 32.5v-2.2c0-4.2-3-7.2-7.4-7.6" stroke={ink} />
          <path d="M12.5 35.5v-3.3c0-6.4 5.1-10.6 11.5-10.6s11.5 4.2 11.5 10.6v3.3Z" stroke="#fff" />
          <circle cx="24" cy="10.5" r="6.6" stroke={RED} />
        </>
      )}
      {icon === "idea" && (
        <>
          <path d="M24 1.8v4M13.6 6.2l2.8 2.8M34.4 6.2l-2.8 2.8M9.2 17h4M34.8 17h4" stroke="#fff" />
          <path
            d="M19.6 29.6c0-3.4-4.1-5.6-4.1-11.2a8.5 8.5 0 0 1 17 0c0 5.6-4.1 7.8-4.1 11.2Z"
            stroke={RED}
          />
          <path d="M24 21.5v5" stroke={RED} strokeWidth={1.2} />
          <path d="M19.8 32.6h8.4M20.8 35.6h6.4M22.3 38.4h3.4" stroke="#fff" />
        </>
      )}
      {icon === "growth" && (
        <>
          <path d="M5 21 38.5 4.5" stroke={ink} />
          <path d="m32.4 3.4 6.4 1-2.6 6" stroke={RED} />
          <rect x="7.5" y="28" width="5" height="9" rx="0.6" stroke={RED} />
          <rect x="15.5" y="23.5" width="5" height="13.5" rx="0.6" stroke={RED} />
          <rect x="23.5" y="18.5" width="5" height="18.5" rx="0.6" stroke={RED} />
          <rect x="31.5" y="12.5" width="5" height="24.5" rx="0.6" stroke={RED} />
        </>
      )}
    </svg>
  );
}
