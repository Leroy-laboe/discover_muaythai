"use client";

import { ArrowLeft, CircleQuestionMark, House, Image as Picture, Menu, Newspaper, Settings, X, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import ring from "@/app/admin/_art/ring.webp";
import { SECTIONS, isContentKey, contentType, type Section } from "@/lib/admin/schema";
import { SECTION_ICONS } from "./ui";

type Entry = { href: string; label: string; icon: LucideIcon; also?: string };

const NEWS: Entry[] = [
  { href: "/admin", label: "Dashboard", icon: House },
  { href: "/admin/news", label: "News & Updates", icon: Newspaper },
  { href: "/admin/media", label: "Media", icon: Picture },
];
const WEBSITE: Entry[] = [
  { href: "/admin/website", label: "Dashboard", icon: House, also: "/admin/updates" },
  ...(Object.keys(SECTIONS) as Section[]).filter((section) => section !== "news" && section !== "media").map((section) => ({
    href: `/admin/${section}`, label: SECTIONS[section].title, icon: section === "homepage" ? Picture : SECTION_ICONS[section],
  })),
];
const WEBSITE_END: Entry[] = [
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin", label: "Back to News", icon: ArrowLeft },
];

/** The menu entry a page belongs to, also while one of its records is open. */
function isCurrent({ href, also }: Entry, path: string) {
  const [, , area, type] = path.split("/");
  if ((area === "edit" || area === "new") && isContentKey(type)) return href === `/admin/${contentType(type).section}`;
  return path === href || path === also;
}

function NavList({ entries, path, large }: { entries: Entry[]; path: string; large?: boolean }) {
  return (
    <ul className={large ? "space-y-[7px]" : "space-y-[1.5px]"}>
      {entries.map((entry) => {
        const current = isCurrent(entry, path);
        return (
          <li key={entry.href}>
            <Link
              href={entry.href}
              aria-current={current ? "page" : undefined}
              className={`flex items-center transition-colors ${large ? "h-[55px] gap-[27px] rounded-[10px] px-5 text-[19px] tracking-[-0.025em]" : "h-12 gap-4 rounded-lg px-[18px] text-[17px]"} ${
                current ? (large ? "bg-linear-to-b from-[#cf1020] to-[#c00d1c] text-white" : "bg-linear-to-b from-[#c71225] to-[#ac0d1e] text-white") : "text-[#eceded] hover:bg-white/8"
              }`}
            >
              <entry.icon aria-hidden className={`shrink-0 ${large ? "size-[30px]" : "size-[25px]"}`} strokeWidth={1.8} />
              <span className="whitespace-nowrap">{entry.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const NewsNav = ({ path }: { path: string }) => <div className="shrink-0 px-5"><NavList entries={NEWS} path={path} large /></div>;
const WebsiteNav = ({ path }: { path: string }) => (
  <div className="shrink-0 px-[15px]">
    <NavList entries={WEBSITE} path={path} />
    <hr className="mx-2 my-[15px] border-white/30" />
    <NavList entries={WEBSITE_END} path={path} />
  </div>
);

/** The address is only known once the page is requested, so the menu is drawn without its highlight until then. */
const Here = ({ nav: Nav }: { nav: typeof NewsNav }) => <Nav path={usePathname() ?? ""} />;

const Logo = ({ href, name, className }: { href: string; name: string; className: string }) => (
  <Link href={href} className="inline-flex" aria-label={`${name}: dashboard`}>
    <Image src="/images/discover-muaythai-logo.png" alt="" width={820} height={263} sizes="210px" loading="eager" className={className} />
  </Link>
);

/** The menu at the side of every admin page, or behind a button on phones and tablets. */
function Frame({ width, home, name, head, nav: Nav, foot, main, children }: {
  width: number; home: string; name: string; head: ReactNode; nav: typeof NewsNav; foot: ReactNode; main: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const button = opener.current;
    menu.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  return (
    <div className="lg:pl-(--menu)" style={{ "--menu": `${width}px` } as CSSProperties}>
      <a href="#admin-main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to the page
      </a>

      <div className="on-dark sticky top-0 z-30 flex h-16 items-center justify-between bg-[#111315] px-4 lg:hidden">
        <Logo href={home} name={name} className="h-11 w-auto" />
        <button
          ref={opener} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="admin-menu"
          className="inline-flex size-11 items-center justify-center rounded-lg text-white hover:bg-white/10"
        >
          <Menu aria-hidden className="size-6" />
          <span className="sr-only">Open the menu</span>
        </button>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-black/55 lg:hidden" onClick={() => setOpen(false)} />}
      <nav
        ref={menu} id="admin-menu" aria-label="Admin"
        onClick={(event) => (event.target as HTMLElement).closest("a") && setOpen(false)}
        className={`on-dark fixed inset-y-0 left-0 z-50 w-(--menu) max-w-[88vw] flex-col overflow-y-auto bg-[#111315] text-white lg:flex ${open ? "flex" : "hidden"}`}
      >
        <button
          type="button" onClick={() => setOpen(false)}
          className="absolute top-3 right-3 z-10 inline-flex size-11 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"
        >
          <X aria-hidden className="size-6" />
          <span className="sr-only">Close the menu</span>
        </button>
        {head}
        <Suspense fallback={<Nav path="" />}><Here nav={Nav} /></Suspense>
        {foot}
      </nav>

      <main id="admin-main" tabIndex={-1} className={`relative px-4 pt-6 pb-10 outline-none sm:px-6 ${main}`}>
        {children}
      </main>
    </div>
  );
}

/** What DMT's staff use every day: news and photos. `corner` is the bell and the account, at the top right. */
export function NewsShell({ corner, children }: { corner: ReactNode; children: ReactNode }) {
  const name = "DMT News Admin";
  return (
    <Frame
      width={291} home="/admin" name={name} nav={NewsNav} main="lg:pt-[19px] lg:pr-[21px] lg:pl-9 lg:[--corner:310px]"
      head={
        <div className="flex flex-col items-center pt-[25px] pb-[31px] max-lg:pt-12">
          <Logo href="/admin" name={name} className="h-auto w-[207px]" />
          <p className="mt-1.5 text-[16.5px] tracking-[-0.015em] text-[#eceded]">{name}</p>
        </div>
      }
      foot={
        <>
          <div aria-hidden className="relative mt-auto min-h-6 shrink basis-[362px]">
            <Image src={ring} alt="" fill unoptimized sizes="291px" className="dmt-ring object-cover object-bottom" />
          </div>
          <Link href="/admin/help" className="flex h-[109px] shrink-0 items-center gap-[15px] bg-[#0d0f11] pb-3.5 pl-[29px] hover:bg-[#181a1d]">
            <CircleQuestionMark aria-hidden className="size-10 shrink-0" strokeWidth={1.7} />
            <span>
              <span className="block text-[17.5px] leading-[23px] font-semibold">Need Help?</span>
              <span className="block text-[14.5px] leading-[23px] tracking-[-0.03em] text-[#eceded]">Contact the DMT Web Admin</span>
            </span>
          </Link>
        </>
      }
    >
      <div className="mb-4 flex items-center justify-end gap-1.5 lg:absolute lg:top-[22px] lg:right-[21px] lg:z-20 lg:mb-0">{corner}</div>
      {children}
    </Frame>
  );
}

/** Every part of the website, for administrators. */
export function WebsiteShell({ account, children }: { account: ReactNode; children: ReactNode }) {
  const name = "DMT Website Admin";
  return (
    <Frame
      width={276} home="/admin/website" name={name} nav={WebsiteNav} main="lg:pt-[18px] lg:pr-[26px] lg:pl-[43px]"
      head={
        <div className="flex flex-col items-center pt-5 pb-[26px]">
          <Logo href="/admin/website" name={name} className="h-auto w-[186px]" />
          <span className="mt-1.5 text-[16px] text-[#eceded]">Website Admin</span>
        </div>
      }
      foot={
        <div className="mt-auto px-[15px] pt-8">
          <hr className="mx-2 border-white/30" />
          {account}
        </div>
      }
    >
      {children}
    </Frame>
  );
}
