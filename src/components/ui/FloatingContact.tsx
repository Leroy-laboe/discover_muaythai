import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { ChatLauncher } from "@/components/chatbot/ChatLauncher";
import { contactLinks } from "@/data/navigation";

/** Mockup: 74 px circles, 17 px apart, 33 px from the right and 73 px from the bottom at 1672×941.
 * Kept as drawn, outside the button library (the client's call). */
const circle =
  "relative inline-flex size-11 items-center justify-center rounded-full text-white transition-transform duration-300 ease-strike hover:scale-105 focus-visible:outline-offset-4 lg:size-[max(3.25rem,calc(var(--u)*74))]";

/**
 * Floating WhatsApp and chat buttons, bottom-right on every screen (from the
 * chapter-01 mockup). Phones keep them above the slide controls.
 * The chat button opens the guided chatbot beside them.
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

      <ChatLauncher label={contactLinks.chat.label} className={circle} />
    </div>
  );
}
