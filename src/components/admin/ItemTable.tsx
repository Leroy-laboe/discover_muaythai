import { FileText, Film, Image as Picture, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Item } from "@/lib/admin/data";
import { ago, dateTime } from "@/lib/admin/format";
import { SECTIONS, contentType } from "@/lib/admin/schema";
import { RowMenu } from "./RowMenu";
import { SECTION_ICONS, StatusBadge } from "./ui";

const KIND_ICONS: Record<string, LucideIcon> = { image: Picture, video: Film, document: FileText };

function Thumbnail({ item, large }: { item: Item; large: boolean }) {
  const { section } = contentType(item.type);
  const Icon = KIND_ICONS[item.kind ?? ""] ?? SECTION_ICONS[section];
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[#f6e9ea] text-[#a80c1d] ${large ? "h-12 w-[76px] rounded-md sm:w-[99px]" : "h-[42px] w-[75px] rounded-[5px]"}`}>
      {item.cover ? <Image src={item.cover} alt="" fill unoptimized sizes="99px" className="object-cover" /> : <Icon aria-hidden className="size-5" strokeWidth={1.8} />}
    </span>
  );
}

/** Records as rows. On phones the middle columns fold under the title. `large` is the news dashboard's size. */
export function ItemTable({ items, isApprover, showSection = false, large = false }: { items: Item[]; isApprover: boolean; showSection?: boolean; large?: boolean }) {
  return (
    <table className={`w-full border-collapse text-left ${large ? "text-[17px] tracking-[-0.015em]" : "text-[15.5px]"}`}>
      <thead>
        <tr className={`bg-[#f4f5f7] [&>th]:font-semibold ${large ? "text-[16px] [&>th]:h-[34px]" : "text-[15px] [&>th]:h-[30px]"}`}>
          <th scope="col" className={`rounded-l ${large ? "pl-3.5" : "pl-1.5"}`}>Title</th>
          {showSection && <th scope="col" className="hidden w-[14.5%] md:table-cell">Section</th>}
          <th scope="col" className={`hidden sm:table-cell ${large ? "w-[148px] pl-2.5" : "w-[15.5%]"}`}>Status</th>
          <th scope="col" className={`hidden md:table-cell ${large ? "w-[143px]" : "w-[15.5%]"}`}>Updated</th>
          <th scope="col" className={`rounded-r ${large ? "w-14 sm:w-[70px]" : "w-14"}`}><span className={large ? "max-sm:sr-only" : "sr-only"}>Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className="border-b border-[#e3e5ea]">
            <td className={`max-w-0 pr-4 ${large ? "py-[5px] pl-[7px] max-sm:py-2.5" : "py-[6px] pl-0.5"}`}>
              <Link href={`/admin/edit/${item.type}/${item.id}`} className="group flex min-w-0 items-center gap-4 rounded">
                <Thumbnail item={item} large={large} />
                <span className="min-w-0">
                  <span className={`line-clamp-2 font-semibold tracking-[-0.02em] break-words group-hover:underline ${large ? "leading-[1.3] 2xl:line-clamp-1" : "sm:line-clamp-1"}`}>{item.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#5d626b] sm:hidden"><StatusBadge status={item.status} /> {ago(item.updatedAt)}</span>
                  {item.hasProposal && <span className="block text-sm text-[#1c4aa8]">A change is waiting for approval</span>}
                </span>
              </Link>
            </td>
            {showSection && <td className="hidden pr-3 md:table-cell">{SECTIONS[contentType(item.type).section].title.split(" ")[0]}</td>}
            <td className="hidden sm:table-cell"><StatusBadge status={item.status} large={large} /></td>
            <td className="hidden whitespace-nowrap md:table-cell"><time dateTime={item.updatedAt} title={dateTime(item.updatedAt)}>{ago(item.updatedAt)}</time></td>
            <td className={large ? "pr-1 text-right sm:pr-4" : "pr-1 text-right"}><RowMenu item={item} isApprover={isApprover} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
