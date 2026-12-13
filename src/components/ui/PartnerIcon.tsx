import { useId } from "react";

/** The mockup's icon pink (chapter 04): hotter on the left, softer on the right. */
const HOT = "#ff4d6a";
const SOFT = "#ff8f9d";

/**
 * Line icons for chapter 04's key facts, traced from its mockup on a 55 × 50
 * grid: a handshake, three people (pink fading to white) and a leaf.
 */
export function PartnerIcon({
  icon,
  className,
}: {
  icon: "partnership" | "people" | "community";
  className?: string;
}) {
  const fade = `partner-${useId().replace(/[^\w-]/g, "")}`;
  const ink = `url(#${fade})`;
  const people = icon === "people";

  return (
    <svg
      aria-hidden
      viewBox="0 0 55 50"
      fill="none"
      stroke={ink}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <defs>
        {people ? (
          <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="20" y1="36" x2="31" y2="30">
            <stop offset="0.35" stopColor={HOT} />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
        ) : (
          <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="4" y1="40" x2="50" y2="8">
            <stop offset="0" stopColor={HOT} />
            <stop offset="1" stopColor={SOFT} />
          </linearGradient>
        )}
      </defs>
      {icon === "partnership" && (
        <>
          {/* Cuffs */}
          <path d="M12.6 10.6 3.6 23.7l8 4.2 7.1-13.6Z" />
          <path d="m41.6 9.6 7.8 13.9-8 4.2-5.8-12.5Z" />
          {/* The hand on top, its thumb, and the edge down to the right cuff */}
          <path d="m18.7 14.3 2.8 1" />
          <path d="M35.6 15.2c-3.2-2-6.2-2.9-9-2.6-3.8.4-7.9 5-8.2 8.2-.2 2.6 2.8 3.1 4.2 1.3 1.1-1.4 2.3-2.4 4-2.2 2.1.4 8.6 6 13.4 9.9" />
          {/* Fingers */}
          <path d="M11.8 28.2c.1 2.6.8 4.8 2.8 6.4l4.6 3.6c2.3 1.7 4.6 1.6 6.6.2" />
          <path d="m13.4 30.4 2.2-1.7c1.3-.9 2.9.4 2 1.8l-1.9 3M17.2 33.8l1.7-1.8c1.2-1 2.8.3 2 1.6l-1.7 2.8M20.6 36.6l1.2-1.3c1.2-.9 2.6.2 1.9 1.5l-.8 1.7" />
          <path d="M25.8 38.4c1.4 1.1 3.2 1 4-.6 1.7.9 3.3.2 3.7-1.5 1.7.4 3.2-.6 3.2-2.4 1.8-.1 3-1.2 3.2-3.2l.3-1.2 1.2-2.1" />
          <path d="m27.4 34.6 2.4 3.2M30.2 31.6l3.3 4.7M33.2 28.6l3.5 5.3" />
        </>
      )}
      {people && (
        <>
          <circle cx="12.3" cy="16.6" r="4.9" stroke={HOT} />
          <path d="M16 25.2c-7.6-1-12.8 2.8-12.8 8.6v3.1h9.6" stroke={HOT} />
          <circle cx="41.5" cy="16.6" r="4.9" stroke="#fff" />
          <path d="M37.8 25.6c6.8-2.4 13.1 1.6 13.1 8.2v3.1H40.4" stroke="#fff" />
          <ellipse cx="26.6" cy="15.2" rx="6.5" ry="7.1" stroke="#fff" />
          <path d="M15 40.8v-3.4c0-7 4.9-11.6 11.5-11.6S38 30.4 38 37.4v3.4Z" />
        </>
      )}
      {icon === "community" && (
        <>
          <path d="M43.8 8C37.6 9.6 28.4 9 21.2 11.5 13.6 14.2 9.3 20.4 9.3 27.4c0 7.4 5.9 12.1 13.2 11.8C36 38.5 43.1 26 43.8 8Z" />
          <path d="M5 41.4c4.4-2.9 7.2-6 10.4-9.9C19.9 26 25.9 22 32.6 20" />
          <path d="M16.6 31.4c4.6-.2 8.7-1.4 12-3.9" />
          <path d="m4.2 40.2 2 2.4" />
        </>
      )}
    </svg>
  );
}
