import type { CSSProperties } from "react";
import Image from "next/image";
import type { Partner } from "@/data/partners";

/**
 * A partner's logo, its height the font size `className` gives (so the strip
 * and the cards size it alike). A logo that is only an emblem has the
 * partner's name set beside it: the first line large, the rest smaller under
 * it (never under 8px, to stay legible on phones).
 */
export function PartnerLogo({
  partner,
  sizes,
  decorative = false,
  className = "",
  style,
}: {
  partner: Partner;
  sizes: string;
  /** A repeat (the strip's copies): hidden from screen readers. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { logo, lockup } = partner;
  const image = (
    <Image
      src={logo.src}
      alt={decorative || lockup ? "" : partner.name}
      width={logo.width * 2}
      height={logo.height * 2}
      sizes={sizes}
      className="h-[1em] w-auto"
    />
  );

  if (!lockup) {
    return (
      <span className={`flex leading-none ${className}`} style={style}>
        {image}
      </span>
    );
  }

  const [first, ...rest] = lockup.split("\n");
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : partner.name}
      aria-hidden={decorative || undefined}
      className={`flex items-center gap-[0.2em] leading-none ${className}`}
      style={style}
    >
      {image}
      <span className="whitespace-nowrap font-heading font-extrabold text-[#141518]">
        <span className={`block tracking-[-0.03em] ${rest.length ? "text-[0.4em]" : "text-[0.5em]"}`}>{first}</span>
        {rest.length > 0 && (
          <span className="mt-[0.35em] block text-[length:max(0.2em,8px)] tracking-[-0.005em]">
            {rest.join(" ")}
          </span>
        )}
      </span>
    </span>
  );
}
