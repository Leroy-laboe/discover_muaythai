"use client";

import { Bell as BellIcon, ChevronDown, LogOut, PanelsTopLeft, User } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/admin/_actions/auth";
import type { Item } from "@/lib/admin/data";
import { useDropdown } from "./useDropdown";

const menu = "absolute top-full right-0 z-20 mt-1 overflow-hidden rounded-xl border border-[#e1e3e8] bg-white py-1.5 shadow-lg";
const entry = "flex min-h-11 w-full items-center gap-3 px-4 text-left text-[16px] hover:bg-[#f3f4f6]";

/** What waits for an approver, at the top of every page. */
export function Bell({ waiting }: { waiting: Pick<Item, "type" | "id" | "title">[] }) {
  const { open, setOpen, box, button } = useDropdown();
  const summary = waiting.length === 0 ? "Nothing is waiting for approval" : `${waiting.length} waiting for approval`;
  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="relative inline-flex size-12 items-center justify-center rounded-lg hover:bg-[#eff0f3]">
        <BellIcon aria-hidden className="size-[30px]" strokeWidth={1.9} />
        {waiting.length > 0 && <span className="absolute top-[7px] right-[7px] size-[14px] rounded-full bg-[#e0101f]" />}
        <span className="sr-only">{summary}</span>
      </button>
      {open && (
        <div className={`${menu} w-80 max-w-[calc(100vw-2rem)] max-sm:-right-24`}>
          <p className="px-4 py-2 text-[16px] font-semibold">{summary}</p>
          {waiting.slice(0, 6).map((item) => (
            <Link key={item.id} href={`/admin/edit/${item.type}/${item.id}`} onClick={() => setOpen(false)} className={entry}>
              <span className="truncate">{item.title}</span>
            </Link>
          ))}
          {waiting.some((item) => item.type === "articles") && (
            <Link href="/admin/news?status=waiting" onClick={() => setOpen(false)} className={`${entry} font-medium text-[#b50d20]`}>All waiting articles</Link>
          )}
        </div>
      )}
    </div>
  );
}

export function AccountMenu({ name, role, isAdmin }: { name: string; role: string; isAdmin: boolean }) {
  const { open, setOpen, box, button } = useDropdown();
  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-12 items-center gap-3 rounded-lg px-2.5 text-[18.5px] font-semibold tracking-[-0.02em] hover:bg-[#eff0f3]">
        <span className="flex size-[37px] shrink-0 items-center justify-center rounded-full bg-[#0b0c0d] text-white">
          <User aria-hidden className="size-[23px]" fill="currentColor" strokeWidth={1.5} />
        </span>
        <span className="max-w-40 truncate">{name}</span>
        <ChevronDown aria-hidden className="size-5 shrink-0" strokeWidth={2.4} />
        <span className="sr-only">: your account</span>
      </button>
      {open && (
        <div className={`${menu} w-64`}>
          <p className="px-4 pt-1.5 pb-2 text-[15px] text-[#5d626b]">{role}</p>
          <Link href="/admin/account" onClick={() => setOpen(false)} className={entry}><User aria-hidden className="size-5" /> Your account</Link>
          {isAdmin && <Link href="/admin/website" onClick={() => setOpen(false)} className={entry}><PanelsTopLeft aria-hidden className="size-5" /> Full website admin</Link>}
          <form action={signOut}><button className={entry}><LogOut aria-hidden className="size-5" /> Sign out</button></form>
        </div>
      )}
    </div>
  );
}
