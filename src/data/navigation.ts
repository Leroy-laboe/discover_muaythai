export interface NavItem {
  label: string;
  href: string;
}

/**
 * Primary navigation.
 * TODO(links): placeholder anchors — point these at real routes as pages are built.
 */
export const primaryNav: NavItem[] = [
  { label: "Our Mission", href: "#our-mission" },
  { label: "Programme", href: "#programme" },
  { label: "Our Impact", href: "#our-impact" },
  { label: "Stories", href: "#stories" },
  { label: "Get Involved", href: "#get-involved" },
  { label: "About Us", href: "#about-us" },
];

export const supportCta: NavItem = { label: "Support Our Cause", href: "#support" }; // TODO(links): /support

/**
 * Brand mark. The official logo (black badge, white lettering) with its white
 * page removed by scripts/prepare-logo.py. Set `logoSrc` to null to fall back
 * to a plain text wordmark.
 */
export const brand = {
  name: "Discover Muaythai",
  tagline: "Birth of a Hero",
  logoSrc: "/images/discover-muaythai-logo.png" as string | null,
  /** Intrinsic size of the logo file (820 × 263). */
  logoWidth: 820,
  logoHeight: 263,
};
