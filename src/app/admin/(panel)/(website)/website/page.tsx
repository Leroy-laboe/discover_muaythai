import { ArrowRight, ArrowUp, ChevronRight, Clock, Image as Picture, Layers, Newspaper, Pencil, Plus, Zap, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ItemTable } from "@/components/admin/ItemTable";
import { SECTION_ICONS, buttonRed, card } from "@/components/admin/ui";
import { isWaiting, loadIndex } from "@/lib/admin/data";
import { isWithinDays } from "@/lib/admin/format";
import { SECTIONS, type Section } from "@/lib/admin/schema";
import { requireAdmin } from "@/lib/admin/session";
import boxer from "../../../_art/boxer.webp";

export const metadata = { title: "Website dashboard" };

function Stat({ icon: Icon, tint, value, label, href, added }: {
  icon: LucideIcon; tint: string; value: number; label: string; href: string; added?: number;
}) {
  return (
    <Link href={href} className={`${card} relative flex h-[104px] items-center gap-5 px-4 transition-shadow hover:shadow-md`}>
      <span className={`flex h-[72px] w-[75px] shrink-0 items-center justify-center rounded-[10px] ${tint}`}>
        <Icon aria-hidden className="size-[46px]" strokeWidth={1.9} />
      </span>
      <span>
        <span className="block text-[36px] leading-none font-extrabold tracking-[-0.02em]">{value}</span>
        <span className="mt-2 block text-[17.5px] leading-tight text-[#3f444c]">{label}</span>
      </span>
      {!!added && (
        <span className="absolute top-[15px] right-[15px] inline-flex h-[27px] items-center gap-1 rounded-md bg-[#d5f5dd] px-2.5 text-[15px] font-semibold text-[#17692f]">
          <ArrowUp aria-hidden className="size-4" strokeWidth={2.4} />+{added}<span className="sr-only"> in the last 30 days</span>
        </span>
      )}
    </Link>
  );
}

/** The section tiles: every part of the menu except the dashboard itself, the library and the settings. */
const TILES = (Object.keys(SECTIONS) as Section[]).filter((section) => section !== "media");

export default async function Dashboard() {
  const staff = await requireAdmin();
  const items = await loadIndex("all");

  const news = items.filter((item) => item.type === "articles" && item.status === "published");
  const added = news.filter((item) => item.publishedAt && isWithinDays(item.publishedAt, 30)).length;
  const waiting = items.filter(isWaiting).length;

  const actions = [
    { icon: Newspaper, title: "Add News Article", text: "Share an update or event", href: "/admin/new/articles" },
    { icon: Picture, title: "Upload Media", text: "Add photos or videos to the library", href: "/admin/media" },
    { icon: Pencil, title: "Edit Content", text: "Update text, images or information", href: "/admin/updates" },
  ];

  return (
    <>
      <header className="mb-[17px] flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.035em] break-words sm:text-[35.5px]">
            Welcome, {staff.name} <span aria-hidden>👋</span>
          </h1>
          <p className="mt-0.5 text-[17px] leading-[1.35] text-[#4d525b] sm:text-[19.5px]">Manage your website content, news and information.</p>
        </div>
        <Link href="/admin/new/articles" className={`${buttonRed} h-[50px] w-full gap-4 text-[16.5px] sm:w-[230px] lg:mt-[5px]`}>
          <Plus aria-hidden className="size-5" /> Add News Article
        </Link>
      </header>

      {waiting > 0 && (
        <Link href="/admin/updates?status=waiting" className="mb-5 flex min-h-12 items-center justify-between gap-4 rounded-xl border border-[#c8d8f8] bg-[#eef4ff] px-5 py-2.5 text-[16px] text-[#1c4aa8] hover:bg-[#e4edff]">
          <span><strong>{waiting}</strong> {waiting === 1 ? "item is" : "items are"} waiting for approval</span>
          <span className="inline-flex shrink-0 items-center gap-2 font-semibold">Review <ArrowRight aria-hidden className="size-4" /></span>
        </Link>
      )}

      <div className="grid gap-[19px] sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Newspaper} tint="bg-[#fbe6e8] text-[#b50d20]" value={news.length} label="Published News" href="/admin/news" added={added} />
        <Stat icon={Pencil} tint="bg-[#fff2de] text-[#b35f06]" value={items.filter((item) => item.status === "draft").length} label="Drafts" href="/admin/updates?status=draft" />
        <Stat icon={Picture} tint="bg-[#e3edfe] text-[#1d55c9]" value={items.filter((item) => item.type === "media_assets").length} label="Media Items" href="/admin/media" />
        <Stat icon={Layers} tint="bg-[#f5eafe] text-[#6b1f9c]" value={TILES.length} label="Content Sections" href="#sections" />
      </div>

      <div className="mt-[23px] grid gap-6 xl:grid-cols-2">
        <section aria-labelledby="banner-title" className="dmt-banner on-dark relative min-h-[318px] overflow-hidden rounded-xl text-white">
          <Image src={boxer} alt="" priority unoptimized className="dmt-banner-photo absolute inset-y-0 right-0 h-full w-auto max-w-none opacity-35 max-sm:translate-x-1/4 sm:opacity-100" />
          <div className="relative px-6 pt-[46px] pb-8 sm:px-[34px]">
            <h2 id="banner-title" className="text-[30px] leading-[1.12] font-extrabold tracking-[-0.03em] sm:text-[34px]">Keep Your<br />Website Updated</h2>
            <p className="mt-3 max-w-[300px] text-[18px] leading-[1.42] text-[#ececee]">Edit content, upload images and share the latest from DMT.</p>
            <div className="mt-[47px] flex flex-wrap gap-[13px] max-sm:mt-8">
              <Link href="/admin/homepage" className="inline-flex h-11 items-center justify-center gap-3 rounded-[7px] bg-white px-[18px] text-[15.5px] font-semibold text-[#111315] hover:bg-[#ececef]">
                <Pencil aria-hidden className="size-5" /> Update Homepage
              </Link>
              <Link href="/admin/media" className="inline-flex h-11 items-center justify-center gap-3.5 rounded-[7px] border-[1.5px] border-white bg-black/25 px-[17px] text-[15.5px] font-semibold hover:bg-white/12">
                <Picture aria-hidden className="size-5" /> Manage Media
              </Link>
            </div>
          </div>
        </section>

        <section id="sections" aria-labelledby="sections-title" className={`${card} p-4 sm:px-5 sm:pt-[14px] sm:pb-6`}>
          <div className="mb-4 flex items-center gap-[18px]">
            <Layers aria-hidden className="size-9 shrink-0" strokeWidth={1.7} />
            <div>
              <h2 id="sections-title" className="text-[21px] leading-tight font-bold tracking-[-0.02em]">Content Sections</h2>
              <p className="text-[15px] text-[#4d525b]">Quick access to manage your website content.</p>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-[13px] sm:grid-cols-4">
            {TILES.map((section) => {
              const Icon = SECTION_ICONS[section];
              return (
                <li key={section}>
                  <Link href={`/admin/${section}`} className="flex h-[101px] flex-col items-center justify-center gap-2 rounded-[10px] border border-[#e6e8ec] bg-white px-2 text-center shadow-[0_1px_3px_rgb(16_18_22/0.05)] transition hover:border-[#dba3aa] hover:bg-[#fffafa]">
                    <Icon aria-hidden className="size-8 shrink-0 text-[#b50d20]" strokeWidth={1.8} />
                    <span className="max-w-[110px] text-[15.5px] leading-[1.28] font-medium">{SECTIONS[section].title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="mt-[22px] grid gap-7 xl:grid-cols-[minmax(0,844fr)_minmax(0,460fr)]">
        <section aria-labelledby="recent-title" className={`${card} px-4 pt-[15px] pb-4`}>
          <div className="mb-[15px] flex items-center justify-between gap-4">
            <h2 id="recent-title" className="flex items-center gap-[13px] text-[21px] font-bold tracking-[-0.02em]">
              <Clock aria-hidden className="size-[29px] text-[#b50d20]" /> Recent Updates
            </h2>
            <Link href="/admin/updates" className="inline-flex min-h-9 items-center gap-2 rounded px-1 text-[16px] font-medium text-[#b50d20] hover:underline">
              View All <ArrowRight aria-hidden className="size-[18px]" />
            </Link>
          </div>
          {items.length ? <ItemTable items={items.slice(0, 4)} isApprover={staff.isApprover} showSection /> : <p className="py-6 text-[#4d525b]">Nothing yet.</p>}
        </section>

        <section aria-labelledby="actions-title" className={`${card} px-[19px] pt-[15px] pb-6`}>
          <h2 id="actions-title" className="mb-[18px] flex items-center gap-[13px] text-[21px] font-bold tracking-[-0.02em]">
            <Zap aria-hidden className="size-[29px] text-[#b50d20]" strokeWidth={1.8} /> Quick Actions
          </h2>
          <ul className="space-y-3">
            {actions.map(({ icon: Icon, title, text, href }) => (
              <li key={title}>
                <Link href={href} className="flex min-h-[67px] items-center gap-[19px] rounded-[10px] border border-[#e6e8ec] px-[15px] py-2 transition hover:border-[#dba3aa] hover:bg-[#fffafa]">
                  <span className="flex size-[51px] shrink-0 items-center justify-center rounded-lg bg-[#fbe9eb] text-[#b50d20]"><Icon aria-hidden className="size-[30px]" strokeWidth={1.9} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] leading-tight font-semibold tracking-[-0.01em]">{title}</span>
                    <span className="mt-0.5 block text-[15px] text-[#4d525b]">{text}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-6 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
