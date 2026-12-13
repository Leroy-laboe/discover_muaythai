import { CalendarDays, Send } from "lucide-react";
import type { ActionIcon, Network } from "@/data/contact";

/** The WhatsApp mark, drawn as an outline (a speech bubble with a handset), in `currentColor`. */
export function WhatsAppIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" className={className}>
      <path d="M12 2.9a9.1 9.1 0 0 0-7.85 13.72L3 21l4.5-1.15A9.1 9.1 0 1 0 12 2.9Z" />
      <path
        d="M8.9 7.6c.25-.25.6-.3.86-.06l1.08 1.3c.2.26.2.62-.02.87l-.6.66c.55 1.25 1.6 2.3 2.9 2.9l.66-.6c.25-.22.6-.23.87-.02l1.3 1.08c.25.26.2.62-.06.86l-.68.62c-.5.45-1.24.56-1.86.27a9 9 0 0 1-4.7-4.7c-.3-.62-.18-1.36.27-1.86Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

/** The three calls to action's icons. */
export function ActionGlyph({ icon, className = "" }: { icon: ActionIcon; className?: string }) {
  if (icon === "whatsapp") return <WhatsAppIcon className={className} />;
  const Icon = icon === "send" ? Send : CalendarDays;
  return <Icon aria-hidden strokeWidth={1.7} className={className} />;
}

/** The social networks' marks, simplified, in `currentColor` (lucide has none). */
export function SocialIcon({ network, className = "" }: { network: Network; className?: string }) {
  switch (network) {
    case "facebook":
      return (
        <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M13.6 21v-7.6h2.6l.4-3.1h-3V8.4c0-.9.25-1.5 1.55-1.5h1.6V4.15A21 21 0 0 0 14.4 4c-2.3 0-3.9 1.4-3.9 4v2.3H8v3.1h2.5V21Z" />
        </svg>
      );
    case "x":
      return (
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" className={className}>
          <path d="M4 4h4.6l11.4 16h-4.6Z" />
          <path d="M19.4 4 13.1 11.1M10.9 13.1 4.6 20" strokeLinecap="round" />
        </svg>
      );
    case "instagram":
      return (
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="3.9" />
          <circle cx="17.1" cy="6.9" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "youtube":
      return (
        <svg aria-hidden viewBox="0 0 24 24" className={className}>
          <rect x="2" y="5" width="20" height="14" rx="4.2" fill="currentColor" />
          <path d="M10 9v6l5.2-3Z" fill="#111" />
        </svg>
      );
  }
}
