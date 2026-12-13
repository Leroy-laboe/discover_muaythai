import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { contactLinks } from "@/data/navigation";

/** Mockup: 74 px circles, 17 px apart, 33 px from the right and 73 px from the bottom at 1672×941.
 * Kept as drawn, outside the button library (the client's call). */
const circle =
  "relative inline-flex size-11 items-center justify-center rounded-full text-white transition-transform duration-300 ease-strike hover:scale-105 focus-visible:outline-offset-4 lg:size-[max(3.25rem,calc(var(--u)*74))]";

/**
 * Floating WhatsApp and chat buttons, bottom-right on every screen (from the
 * chapter-01 mockup). Phones keep them above the slide controls.
 */
export function FloatingContact() {
  return (
    <div className="fixed bottom-[5.25rem] right-4 z-40 flex flex-col gap-2.5 sm:bottom-28 sm:right-6 lg:bottom-[max(1.25rem,calc(var(--u)*73))] lg:right-[max(1.25rem,calc(var(--u)*33))] lg:gap-[max(0.75rem,calc(var(--u)*17))]">
      <Link
        href={contactLinks.whatsapp.href}
        // WhatsApp opens in a new tab (or the app), leaving the site where it was.
        target="_blank"
        rel="noopener noreferrer"
        className={`${circle} bg-whatsapp shadow-[0_10px_30px_-8px_rgb(18_207_58/0.6)]`}
      >
        <span className="sr-only">{contactLinks.whatsapp.label}</span>
        {/* Speech bubble with a handset, in the style of the WhatsApp mark. */}
        <MessageCircle aria-hidden className="absolute size-[54%]" strokeWidth={2.1} />
        <Phone aria-hidden className="absolute size-[22%] fill-white" strokeWidth={0} />
      </Link>

      <Link
        href={contactLinks.chat.href}
        className={`${circle} bg-[linear-gradient(140deg,#ff2a5c_0%,#e2479c_38%,#8d68ef_68%,#4cb6ff_100%)] shadow-[0_10px_30px_-8px_rgb(226_71_156/0.65)]`}
      >
        <span className="sr-only">{contactLinks.chat.label}</span>
        <svg aria-hidden viewBox="0 0 24 24" className="size-[56%]">
          <path
            d="M12 3.6c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-1.1 0-2.1-.15-3-.45L4.6 19.8l1.3-3.7C4.1 14.8 3 13 3 11c0-4.1 4-7.4 9-7.4Z"
            fill="#fff"
          />
          <circle cx="8.2" cy="11" r="1.15" fill="#5a3ea6" />
          <circle cx="12" cy="11" r="1.15" fill="#5a3ea6" />
          <circle cx="15.8" cy="11" r="1.15" fill="#5a3ea6" />
        </svg>
      </Link>
    </div>
  );
}
