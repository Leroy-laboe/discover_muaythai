import { ArrowRight, ChevronRight, Clock, Image as Picture, Newspaper, Pencil, Plus, Zap, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ItemTable } from "@/components/admin/ItemTable";
import { card } from "@/components/admin/ui";
import { loadIndex } from "@/lib/admin/data";
import { requireStaff } from "@/lib/admin/session";
import wraps from "../../../_art/wraps.webp";

export const metadata = { title: { absolute: "DMT News Dashboard" } };

function Stat({ icon: Icon, tint, value, label, href }: { icon: LucideIcon; tint: string; value: number; label: string; href: string }) {
  return (
    <Link href={href} className={`${card} flex h-[111px] items-center gap-[27px] px-4 md:max-xl:gap-3.5 md:max-xl:px-3 transition-shadow hover:shadow-md`}>
      <span className={`flex h-[81px] w-[84px] shrink-0 items-center justify-center rounded-[14px] md:max-xl:h-16 md:max-xl:w-16 ${tint}`}>
        <Icon aria-hidden className="size-[52px] md:max-xl:size-10" strokeWidth={1.8} />
      </span>
      <span>
        <span className="block text-[43px] leading-none font-extrabold tracking-[-0.03em]">{value}</span>
        <span className="mt-[7px] block text-[20px] leading-tight tracking-[-0.015em] text-[#2c3036] md:max-xl:text-[17px]">{label}</span>
      </span>
    </Link>
  );
}

const ACTIONS = [
  { icon: Plus, title: "Add News Article", text: "Create a new update or event", href: "/admin/new/articles" },
  { icon: Picture, title: "Upload Photos", text: "Add images for your news articles", href: "/admin/media" },
];

const heading = "flex items-center gap-[15px] text-[21px] leading-tight font-bold max-sm:gap-2.5 max-sm:text-[18.5px] tracking-[-0.025em] sm:text-[24.5px]";

export default async function NewsDashboard() {
  const staff = await requireStaff();
  const items = await loadIndex("news");
  const articles = items.filter((item) => item.type === "articles");
  const photos = items.filter((item) => item.kind === "image" && item.status !== "archived");
  const recent = articles.filter((item) => item.status !== "archived").slice(0, 4);

  return (
    <>
      <header className="mb-6 lg:mb-[27px] lg:pr-(--corner,0px)">
        <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-0.035em] sm:text-[40.5px]">DMT News Dashboard</h1>
        <p className="text-[17px] leading-[1.35] tracking-[-0.02em] text-[#4d525b] sm:text-[20px]">Create, manage and publish news and updates on the website.</p>
      </header>

      <section aria-labelledby="banner-title" className="dmt-news-banner on-dark relative overflow-hidden rounded-[18px] text-white xl:h-[255px]">
        <Image src={wraps} alt="" priority unoptimized className="dmt-news-photo absolute inset-y-0 h-full w-auto max-w-none object-cover object-left" />
        <div className="relative px-6 py-9 sm:px-[45px] xl:pt-[33px]">
          <h2 id="banner-title" className="text-[33px] leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-[44px]">Share DMT News<br />and Updates</h2>
          <span aria-hidden className="mt-[18px] block h-[7px] w-[76px] rounded-full bg-[#e0101f]" />
          <p className="mt-[21px] text-[19px] leading-[1.26] tracking-[-0.015em] text-[#ececee] sm:text-[21.5px]">Post events, training updates,<br />community activities and more.</p>
        </div>
        <Link
          href="/admin/new/articles"
          className="relative mx-6 mb-8 inline-flex h-[60px] items-center justify-center gap-4 rounded-[13px] border-2 border-[#f0939c] bg-[#cc0d1d] px-7 text-[19.5px] font-bold tracking-[-0.02em] hover:bg-[#b30a18] max-sm:flex sm:mx-[45px] xl:absolute xl:top-[100px] xl:right-[30px] xl:m-0 xl:h-[66px] xl:w-[262px] xl:px-0"
        >
          <Plus aria-hidden className="size-7" strokeWidth={1.8} /> Add News Article
        </Link>
      </section>

      <div className="mt-[25px] grid gap-4 md:grid-cols-3 md:gap-[28px]">
        <Stat icon={Newspaper} tint="bg-[#fbe6e8] text-[#b50d20]" value={articles.filter((item) => item.status === "published").length} label="Published Articles" href="/admin/news?status=published" />
        <Stat icon={Pencil} tint="bg-[#fff2de] text-[#e08310]" value={articles.filter((item) => item.status === "draft").length} label="Drafts" href="/admin/news?status=draft" />
        <Stat icon={Picture} tint="bg-[#e3edfe] text-[#1763e6]" value={photos.length} label="News Photos" href="/admin/media" />
      </div>

      <div className="mt-[28px] grid gap-[26px] min-[90rem]:grid-cols-[minmax(0,843fr)_minmax(0,457fr)]">
        <section aria-labelledby="recent-title" className={`${card} px-4 pt-4 pb-[22px]`}>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="recent-title" className={`${heading} sm:pl-1.5`}>
              <Clock aria-hidden className="size-9 shrink-0 max-sm:size-7 text-[#d0101f]" strokeWidth={1.9} /> Recent News Articles
            </h2>
            <Link href="/admin/news" className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded px-1.5 text-[18px] max-sm:gap-1 max-sm:px-0 max-sm:text-[16px] font-medium tracking-[-0.015em] text-[#c40f1e] hover:underline">
              View All <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
          {recent.length ? (
            <ItemTable items={recent} isApprover={staff.isApprover} large />
          ) : (
            <p className="rounded-lg bg-[#f7f8fa] px-4 py-8 text-center text-[17px] text-[#4d525b]">
              No articles yet. <Link href="/admin/new/articles" className="font-semibold text-[#a30c1d] underline">Add the first one</Link>
            </p>
          )}
        </section>

        <section aria-labelledby="actions-title" className={`${card} px-[15px] pt-4 pb-6`}>
          <h2 id="actions-title" className={`${heading} mb-[23px] pl-2`}>
            <Zap aria-hidden className="size-9 shrink-0 text-[#d0101f]" strokeWidth={1.8} /> Quick Actions
          </h2>
          <ul className="space-y-5">
            {ACTIONS.map(({ icon: Icon, title, text, href }) => (
              <li key={title}>
                <Link href={href} className="flex min-h-[87px] items-center gap-4 rounded-xl border border-[#e6e8ec] px-[15px] py-3 pr-3 shadow-[0_1px_4px_rgb(16_18_22/0.07)] transition hover:border-[#dba3aa] hover:bg-[#fffafa] sm:gap-[22px]">
                  <span className="flex h-[60px] w-[66px] shrink-0 items-center justify-center rounded-[10px] bg-[#fde8ea] text-[#d0101f]"><Icon aria-hidden className="size-11" strokeWidth={1.8} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[19px] leading-[26px] font-semibold tracking-[-0.025em]">{title}</span>
                    <span className="block text-[16px] leading-[25px] tracking-[-0.03em] text-[#3f444c]">{text}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-[26px] shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
