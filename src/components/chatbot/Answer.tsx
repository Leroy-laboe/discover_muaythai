import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { SocialIcon, WhatsAppIcon } from "@/components/contact/ContactIcons";
import type { ChatLink, ChatNode } from "@/lib/chatbot/types";

export function Bubble({ children }: { children: ReactNode }) {
  return (
    <div className="w-fit max-w-full space-y-2 whitespace-pre-line break-words rounded-2xl bg-[#f0f0f3] px-4 py-3 text-[0.9375rem] leading-relaxed">
      {children}
    </div>
  );
}

/** What the assistant says in one turn, beside its badge. */
export function Said({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 @lg:gap-3.5">
      <span aria-hidden className="mt-0.5 flex size-9 shrink-0 flex-col items-center justify-center gap-[2px] rounded-full bg-ink font-heading text-[0.625rem] font-extrabold italic leading-none text-white @lg:size-11 @lg:text-[0.75rem]">
        <span className="h-px w-[52%] bg-fight" />
        DMT
        <span className="h-px w-[52%] bg-fight" />
      </span>
      <div className="min-w-0 max-w-[34rem] flex-1 space-y-3">{children}</div>
    </div>
  );
}

const TIMING = { planned: "Planned: this hasn’t started yet", historical: "Past activity" };

/** One answer: its text, figures, what isn't confirmed, and where to go from it. */
export function Answer({ node, onFollow }: { node: ChatNode; onFollow: () => void }) {
  return (
    <>
      {(node.text.length > 0 || node.timing || node.figures.length > 0) && (
        <Bubble>
          {node.timing && <p className="text-[0.8125rem] font-bold text-brand">{TIMING[node.timing]}</p>}
          {node.text.map((text, i) => <p key={i}>{text}</p>)}
          {node.figures.length > 0 && (
            <ul className="space-y-2 py-1">
              {node.figures.map((figure) => (
                <li key={figure.label}>
                  <span className="mr-2 text-2xl font-extrabold text-brand">{figure.value}</span>
                  <span className="font-semibold">{figure.label}</span>
                  {figure.note && <span className="block text-[0.8125rem] text-[#5b5d64]">{figure.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </Bubble>
      )}
      {node.unconfirmed.length > 0 && (
        <div className="w-fit max-w-full rounded-xl border-l-[3px] border-brand bg-[#fdf3f4] px-3.5 py-2.5 text-[0.875rem] leading-relaxed">
          <p className="font-bold">Not confirmed yet</p>
          <p>{node.unconfirmed.join(", ")}. Please contact DMT to ask.</p>
        </div>
      )}
      <ContactLinks links={node.links} onFollow={onFollow} />
    </>
  );
}

function LinkIcon({ kind }: { kind: ChatLink["kind"] }) {
  const size = "size-[1.125rem] shrink-0";
  switch (kind) {
    case "whatsapp": return <WhatsAppIcon className={size} />;
    case "phone": return <Phone aria-hidden className={size} />;
    case "email": return <Mail aria-hidden className={size} />;
    case "address": return <MapPin aria-hidden className={size} />;
    case "facebook": case "instagram": case "x": case "youtube": return <SocialIcon network={kind} className={size} />;
    case "page": return <ArrowRight aria-hidden className={size} />;
    case "other": return <ExternalLink aria-hidden className={size} />;
  }
}

/** Ways to reach DMT. Following one within the page closes the chat, so it isn't in the way. */
export function ContactLinks({ links, onFollow }: { links: ChatLink[]; onFollow: () => void }) {
  if (!links.length) return null;
  return (
    <ul className="space-y-2">
      {links.map((link) => {
        const face = (
          <>
            <LinkIcon kind={link.kind} />
            <span className="min-w-0 break-words">
              {link.label}
              {link.detail && <span className="block text-[0.8125rem] font-normal text-white/75">{link.detail}</span>}
            </span>
          </>
        );
        const look = "flex min-h-11 w-fit max-w-full items-center gap-2.5 rounded-xl bg-ink px-4 py-2 text-[0.9375rem] font-semibold leading-snug text-white";
        const active = `${look} transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`;
        return (
          <li key={`${link.kind} ${link.label} ${link.href}`}>
            {!link.href ? <p className={look}>{face}</p>
              : link.href.startsWith("/") ? <Link href={link.href} onClick={onFollow} className={active}>{face}</Link>
              : link.href.startsWith("https:") ? (
                <a href={link.href} target="_blank" rel="noopener noreferrer" className={active}>
                  {face}<span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : <a href={link.href} className={active}>{face}</a>}
          </li>
        );
      })}
    </ul>
  );
}
