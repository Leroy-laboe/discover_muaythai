import Image from "next/image";
import Link from "next/link";
import { brand } from "@/data/navigation";

/**
 * Discover Muaythai brand mark.
 *
 * Renders the official logo; if `brand.logoSrc` is unset it falls back to a
 * plain text wordmark (deliberately simple — not a replacement logo).
 */
export function BrandMark({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label={`${brand.name} — home`}
      className="group/brand inline-flex shrink-0 items-center"
    >
      {brand.logoSrc ? (
        <Image
          src={brand.logoSrc}
          alt={brand.name}
          width={brand.logoWidth}
          height={brand.logoHeight}
          preload
          quality={90}
          sizes="(min-width: 1024px) 200px, (min-width: 640px) 170px, 140px"
          // Desktop: sized to the mockup's logo slot (1672×941), scaled with --u.
          className="h-11 w-auto sm:h-[3.25rem] lg:h-[max(2.75rem,calc(var(--u)*62))]"
        />
      ) : (
        <span className="flex flex-col leading-none" aria-hidden>
          <span className="type-display text-[1.375rem] text-white sm:text-[1.625rem]">Discover</span>
          <span className="type-display -mt-px text-[1.375rem] text-brand transition-colors duration-300 group-hover/brand:text-brand-hot sm:text-[1.625rem]">
            Muaythai
          </span>
        </span>
      )}
    </Link>
  );
}
