import {
  ChartNoAxesColumn, GraduationCap, Handshake, House, Image as Picture, Info, Layers, MessageCircle, Newspaper, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { STATUS_NAMES, type Section, type Status } from "@/lib/admin/schema";

export const SECTION_ICONS: Record<Section, LucideIcon> = {
  homepage: House, about: Info, services: Layers, academy: GraduationCap, impact: ChartNoAxesColumn,
  partners: Handshake, news: Newspaper, media: Picture, chatbot: MessageCircle,
};

const button =
  "inline-flex min-h-11 items-center justify-center gap-2.5 rounded-lg px-5 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55";
export const buttonRed = `${button} bg-[#b50d20] text-white shadow-sm hover:bg-[#990a1a]`;
export const buttonPlain = `${button} border border-[#d9dbe0] bg-white text-[#17191d] hover:bg-[#f3f4f6]`;
export const buttonQuiet = `${button} px-3 text-[#a30c1d] hover:bg-[#fdecee]`;

export const card = "rounded-xl border border-[#e8e9ed] bg-white shadow-[0_1px_4px_rgb(16_18_22/0.06)]";
export const input =
  "block w-full rounded-lg border border-[#c9ccd3] bg-white px-3.5 py-2.5 text-[15px] text-[#0e1013] placeholder:text-[#7a7f88] focus:border-[#b50d20] focus:outline-2 focus:outline-[#b50d20]/25 disabled:bg-[#f4f5f7] disabled:text-[#5d626b]";

const BADGES: Record<Status, string> = {
  draft: "bg-[#fdebcf] text-[#8a4b04]",
  in_review: "bg-[#e3ecfd] text-[#1c4aa8]",
  published: "bg-[#d5f5dd] text-[#17692f]",
  archived: "bg-[#e9eaed] text-[#4d525b]",
};

export function StatusBadge({ status, large }: { status: Status; large?: boolean }) {
  return (
    <span className={`inline-flex items-center ${large ? "h-8 min-w-24 justify-center rounded-[7px] px-3 text-[16.5px]" : "h-7 rounded-md px-2.5 text-sm"} font-medium whitespace-nowrap ${BADGES[status]}`}>
      {STATUS_NAMES[status]}
    </span>
  );
}

export function PageTitle({ title, intro, back, children }: { title: ReactNode; intro?: ReactNode; back?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 lg:pr-(--corner,0px) flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] break-words sm:text-[34px]">{title}</h1>
        {intro && <p className="mt-1.5 text-[17px] text-[#4d525b]">{intro}</p>}
      </div>
      {children}
    </header>
  );
}

export function Card({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <h2 className="text-[21px] font-bold tracking-[-0.02em]">{title}</h2>
      {intro && <p className="mt-0.5 text-[15px] text-[#4d525b]">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** The result of an action. Read out by screen readers as it appears. */
export function Message({ state }: { state: { ok?: string; error?: string } | null }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {state?.error && (
        <p className="rounded-lg border border-[#f3c1c7] bg-[#fdf0f1] px-4 py-3 text-[15px] text-[#8c0a19]">{state.error}</p>
      )}
      {state?.ok && !state.error && (
        <p className="rounded-lg border border-[#bfe6ca] bg-[#eefaf1] px-4 py-3 text-[15px] text-[#14592a]">{state.ok}</p>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="motion-safe:animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-72 max-w-full rounded-lg bg-[#ececf0]" />
      <div className="mt-3 h-5 w-96 max-w-full rounded bg-[#f0f1f4]" />
      <div className="mt-8 h-64 rounded-xl bg-[#f0f1f4]" />
      <div className="mt-6 h-64 rounded-xl bg-[#f0f1f4]" />
    </div>
  );
}
