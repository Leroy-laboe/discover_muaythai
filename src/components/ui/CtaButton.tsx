import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import type { HeroCta } from "@/types/hero";

interface CtaButtonProps extends Omit<HeroCta, "variant"> {
  variant?: HeroCta["variant"];
  size?: "md" | "lg";
  className?: string;
  onClick?: () => void;
}

/**
 * Brand CTA. The forward lean (skew) is the brand's "strike" angle; the label is
 * counter-skewed so text stays upright and crisp.
 */
export function CtaButton({
  label,
  href,
  icon,
  variant = "primary",
  size = "lg",
  className = "",
  onClick,
}: CtaButtonProps) {
  const base =
    "group/cta relative inline-flex -skew-x-[14deg] items-center justify-center whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-300 ease-strike focus-visible:outline-offset-4";
  const sizes = size === "lg" ? "h-[3.25rem] px-8 sm:h-[3.75rem] sm:px-10" : "h-11 px-6";
  const variants =
    variant === "primary"
      ? "bg-brand text-white shadow-[0_18px_40px_-18px_rgb(215_25_45/0.9)] hover:bg-brand-hot"
      : "border border-white/55 bg-ink/20 text-white backdrop-blur-[2px] hover:border-white hover:bg-white hover:text-ink";

  return (
    <Link href={href} onClick={onClick} className={`${base} ${sizes} ${variants} ${className}`}>
      <span
        className={`flex skew-x-[14deg] items-center gap-3 font-condensed font-semibold uppercase tracking-[0.06em] ${
          size === "lg" ? "text-[1.0625rem] sm:text-lg" : "text-[0.9375rem]"
        }`}
      >
        {icon === "play" && (
          <Play
            aria-hidden
            className="size-4 fill-current transition-transform duration-300 ease-strike group-hover/cta:scale-110"
            strokeWidth={0}
          />
        )}
        {label}
        {icon === "arrow" && (
          <ArrowRight
            aria-hidden
            className="size-[1.15em] transition-transform duration-300 ease-strike group-hover/cta:translate-x-1"
            strokeWidth={2.25}
          />
        )}
      </span>
    </Link>
  );
}
