import { useId } from "react";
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

/**
 * The social networks' own marks, in their own colours (Facebook's blue disc,
 * X's mark in white as on dark grounds, Instagram's gradient tile, YouTube's
 * red play button). Shapes after the networks' brand files.
 */
export function SocialIcon({ network, className = "" }: { network: Network; className?: string }) {
  const id = useId();
  switch (network) {
    case "facebook":
      return (
        <svg aria-hidden viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="11.4" fill="#fff" />
          <path
            fill="#0866ff"
            d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
          />
        </svg>
      );
    case "x":
      return (
        <svg aria-hidden viewBox="0 0 24 24" fill="#fff" className={className}>
          <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg aria-hidden viewBox="0 0 24 24" className={className}>
          <defs>
            <radialGradient id={id} cx="0.3" cy="1.07" r="1.5">
              <stop offset="0" stopColor="#fdf497" />
              <stop offset="0.05" stopColor="#fdf497" />
              <stop offset="0.45" stopColor="#fd5949" />
              <stop offset="0.6" stopColor="#d6249f" />
              <stop offset="0.9" stopColor="#285aeb" />
            </radialGradient>
          </defs>
          <rect width="24" height="24" rx="6.6" fill={`url(#${id})`} />
          <g fill="none" stroke="#fff" strokeWidth="1.75">
            <rect x="5.1" y="5.1" width="13.8" height="13.8" rx="4" />
            <circle cx="12" cy="12" r="3.35" />
          </g>
          <circle cx="15.85" cy="8.15" r="0.95" fill="#fff" />
        </svg>
      );
    case "youtube":
      return (
        <svg aria-hidden viewBox="0 0 24 24" className={className}>
          <path
            fill="#ff0000"
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814Z"
          />
          <path fill="#fff" d="M9.545 15.568V8.432L15.818 12Z" />
        </svg>
      );
  }
}
