export interface NavItem {
  label: string;
  href: string;
  /** Shown in a dropdown on desktop and as sub-links in the mobile menu. */
  children?: NavItem[];
}

/**
 * Primary navigation (from the client's chapter-01 mockup).
 * TODO(links): placeholder anchors — point these at real routes as pages are built.
 * The anchors start with "/" so they also lead back to the home page from other pages (/shop).
 * TODO(content): the dropdown entries are suggestions; confirm them with the client.
 */
export const primaryNav: NavItem[] = [
  { label: "Our Mission", href: "/#our-mission" },
  {
    label: "Programmes",
    href: "/#programme",
    // Programme strands (from the earlier chapter-02 copy).
    children: [
      { label: "Muaythai Training", href: "/#programme-muaythai" },
      { label: "Education & English Classes", href: "/#programme-education" },
      { label: "Personal Development", href: "/#programme-development" },
      { label: "Teamwork & Leadership", href: "/#programme-leadership" },
      { label: "Life Skills", href: "/#programme-life-skills" },
    ],
  },
  { label: "Impact", href: "/#our-impact" },
  { label: "Stories", href: "/#stories" },
  { label: "Shop", href: "/shop" },
  {
    label: "About Us",
    href: "/#about-us",
    children: [
      { label: "Our Story", href: "/#our-story" },
      { label: "Our Team", href: "/#our-team" },
      { label: "Partners", href: "/#partner" },
      { label: "Contact", href: "/#contact" },
    ],
  },
];

export const supportCta: NavItem = { label: "Get Involved", href: "/#get-involved" }; // TODO(links): /get-involved

/** TODO(links): no site search yet. */
export const searchLink: NavItem = { label: "Search", href: "/#search" };

/**
 * Floating contact buttons (bottom-right on every page).
 * WhatsApp opens a chat (https://wa.me/<number>: country code and number, digits only).
 * TODO(content): the number is a test number for now; put DMT's own in before launch.
 * The chat button opens the guided chatbot (components/chatbot); its answers come from the database.
 */
export const contactLinks = {
  whatsapp: { label: "Chat with us on WhatsApp", href: "https://wa.me/601128740906" },
  chat: { label: "Ask DMT: open the chat" },
};

/**
 * Brand mark. The official logo (black badge, white lettering) with its white
 * page removed by scripts/prepare-logo.py. Set `logoSrc` to null to fall back
 * to a plain text wordmark.
 */
export const brand = {
  name: "Discover Muaythai",
  tagline: "Birth of a Hero",
  /** Shown beside the logo in the desktop navigation (two lines). */
  descriptor: "Social Enterprise\nfor Youth Empowerment",
  logoSrc: "/images/discover-muaythai-logo.png" as string | null,
  /** Intrinsic size of the logo file (820 × 263). */
  logoWidth: 820,
  logoHeight: 263,
};
