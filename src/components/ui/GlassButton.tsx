import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";

/**
 * The DMT button library (glass + red glow): one look for every button on the
 * site. The styles are in globals.css (.btn and its variants); these put the
 * same pieces in the same order everywhere.
 *
 * primary: a dark face on a red slab, the call to action ("READ MORE") ·
 * liquid: translucent glass lit red on its right edge · special: angled glass
 * with two red slashes.
 * surface "light": the variant's version for white and paper backgrounds.
 */
export type ButtonSurface = "dark" | "light";

interface GlassButtonProps {
  label: string;
  href: string;
  variant?: "primary" | "liquid" | "special";
  size?: "lg" | "md";
  surface?: ButtonSurface;
  /** An icon before the label (e.g. a calendar for booking). */
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
}

/** The mark after a label: the primary's chevron, the other variants' arrow. */
export function ButtonArrow({
  variant = "primary",
  className = "",
}: Pick<GlassButtonProps, "variant" | "className">) {
  const Icon = variant === "primary" ? ChevronRight : ArrowRight;
  return <Icon aria-hidden className={`btn-arrow ${className}`} />;
}

export function buttonClass({
  variant = "primary",
  size = "lg",
  surface = "dark",
}: Pick<GlassButtonProps, "variant" | "size" | "surface">) {
  return `btn btn-${variant} btn-${size}${surface === "light" ? " btn-light" : ""}`;
}

export function GlassButton({
  label,
  href,
  variant = "primary",
  size = "lg",
  surface = "dark",
  icon,
  className = "",
  onClick,
}: GlassButtonProps) {
  const face = (
    <>
      {icon}
      {label}
      <ButtonArrow variant={variant} />
    </>
  );
  return (
    <Link href={href} onClick={onClick} className={`${buttonClass({ variant, size, surface })} ${className}`}>
      {variant === "special" ? <span className="btn-face">{face}</span> : face}
    </Link>
  );
}

/**
 * Secondary: frosted glass with a red play disc ("Watch in Action"). A link,
 * or a button when it plays something on the page.
 */
export function GlassPlayButton({
  label,
  href,
  onClick,
  size = "lg",
  surface = "dark",
  className = "",
  external = false,
}: {
  label: string;
  href?: string;
  onClick?: () => void;
  size?: "lg" | "md";
  surface?: ButtonSurface;
  className?: string;
  /** Opens the link in a new tab (another site). */
  external?: boolean;
}) {
  const classes = `btn btn-secondary btn-${size}${surface === "light" ? " btn-light" : ""} ${className}`;
  const face = (
    <>
      {/* The glass's speculars, the disc with its play mark, the hairline. */}
      <span aria-hidden className="btn-shine" />
      <span aria-hidden className="btn-disc">
        <span className="btn-play" />
      </span>
      <span aria-hidden className="btn-sep" />
      {label}
    </>
  );
  if (href)
    return (
      <Link
        href={href}
        onClick={onClick}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {face}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={classes}>
      {face}
    </button>
  );
}
