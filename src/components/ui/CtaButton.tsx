import type { HeroCta } from "@/types/hero";
import { GlassButton, GlassPlayButton } from "./GlassButton";

interface CtaButtonProps extends Omit<HeroCta, "variant"> {
  variant?: HeroCta["variant"];
  size?: "md" | "lg";
  className?: string;
  onClick?: () => void;
}

/** A hero call to action from the button library: primary, or the play button for "watch" links. */
export function CtaButton({ label, href, icon, variant = "primary", size = "lg", className = "", onClick }: CtaButtonProps) {
  if (icon === "play" || variant !== "primary")
    return icon === "play" ? (
      <GlassPlayButton label={label} href={href} size={size} className={className} onClick={onClick} />
    ) : (
      <GlassButton label={label} href={href} variant="liquid" size={size} className={className} onClick={onClick} />
    );
  return <GlassButton label={label} href={href} size={size} className={className} onClick={onClick} />;
}
