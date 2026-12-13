import type { InvolvedIcon } from "@/data/involved";
import { contactLinks } from "@/data/navigation";

/**
 * The last screen: "Let's Create More Opportunities for Young People." and the
 * footer under it, from the client's mockup (1671×941). Positions are mockup px
 * on the hero's grid.
 * TODO(content): the email address, the phone number (the mockup's "+60 3-XXXX
 * XXXX" is a placeholder) and the copy are the mockup's; confirm them with DMT.
 * The Facebook and Instagram links are DMT's own pages.
 * TODO(links): X, YouTube, booking, privacy and terms are placeholder anchors
 * until DMT gives the addresses (or the pages exist).
 */
const EMAIL = "info@dmtmalaysia.org";
const MEETING = { label: "Book a Meeting", href: "#book-a-meeting" };

export type ActionIcon = "send" | "calendar" | "whatsapp";
export type Network = "facebook" | "x" | "instagram" | "youtube";

export const contact = {
  id: "contact", // "Get in Touch", "Start a Conversation" and the nav's Contact land here
  eyebrow: "Ready to Make a Difference?",
  headline: { lead: ["Let’s Create More", "Opportunities for"], accent: "Young People." },
  intro: "Get in touch with our team to join a programme,\nexplore a partnership or support our mission.",
  photo: {
    src: "/images/contact/photo.webp",
    alt: "A young athlete in a DMT shirt, grinning, raises a wrapped fist.",
  },
  actions: [
    { icon: "send", label: "Get in Touch", href: `mailto:${EMAIL}`, primary: true },
    { icon: "calendar", ...MEETING },
    { icon: "whatsapp", label: "Chat on WhatsApp", href: contactLinks.whatsapp.href },
  ] satisfies { icon: ActionIcon; label: string; href: string; primary?: boolean }[],
  art: {
    cornerTl: "/images/contact/corner-tl.webp",
    cornerTr: "/images/contact/corner-tr.webp",
    cornerTlExt: "/images/contact/corner-tl-ext.webp",
    cornerTrExt: "/images/contact/corner-tr-ext.webp",
    footer: "/images/contact/footer.webp",
    skyline: "/images/contact/skyline.webp",
  },
};

export const footer = {
  brand: "DMT Malaysia",
  year: 2026, // TODO(content): the copyright year (a fixed page can't read the date; update it each January)
  tagline: "Empowering young people\nthrough Muay Thai, education\nand personal development\nacross Malaysia.",
  social: [
    { network: "facebook", label: "DMT on Facebook", href: "https://www.facebook.com/dmtmalaysia" },
    { network: "x", label: "DMT on X", href: "#x" },
    { network: "instagram", label: "DMT on Instagram", href: "https://www.instagram.com/discovermuaythai" },
    { network: "youtube", label: "DMT on YouTube", href: "#youtube" },
  ] satisfies { network: Network; label: string; href: string }[],
  quickLinks: [
    { label: "Home", href: "/" },
    { label: "About DMT", href: "#about-us" },
    { label: "Programmes", href: "#programme" },
    { label: "Impact", href: "#our-impact" },
    { label: "Our Partners", href: "#partner" },
    { label: "Where We Work", href: "#where-we-work" },
    { label: "News & Updates", href: "#news" },
    { label: "Get Involved", href: "#get-involved" },
  ],
  involved: [
    { icon: "people", title: "Join a Programme", text: "Training for youth, schools\nand communities.", href: "#enquire-training" },
    { icon: "handshake", title: "Partner with DMT", text: "CSR, youth initiatives\nand collaborations.", href: "#partner" },
    { icon: "heart", title: "Support Our Mission", text: "Contribute resources, funding\nor in-kind support.", href: "#support" },
  ] satisfies { icon: InvolvedIcon; title: string; text: string; href: string }[],
  contact: {
    place: "Kuala Lumpur, Malaysia",
    email: EMAIL,
    phone: "+60 3-XXXX XXXX", // TODO(content): the real number, then make it a tel: link
    meeting: MEETING,
  },
  legal: [
    { label: "Privacy Policy", href: "#privacy" },
    { label: "Terms of Use", href: "#terms" },
  ],
};
