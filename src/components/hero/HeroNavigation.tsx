"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Menu, Search } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { NeonButton } from "@/components/ui/NeonButton";
import { brand, primaryNav, searchLink, supportCta } from "@/data/navigation";
import type { HeroSurface } from "@/types/hero";
import { navEntrance } from "@/lib/animations";
import { NavDropdown } from "./NavDropdown";

interface HeroNavigationProps {
  /** paper: the logo side sits on the paper design's white paper (dark divider and descriptor). */
  surface: HeroSurface;
  menuOpen: boolean;
  onOpenMenu: () => void;
  /** Shown before the search button (and before the menu button on phones): the shop's cart. */
  cart?: ReactNode;
  /** On the dark bar from the top, for a page whose top is light (the shop). */
  solid?: boolean;
}

/** Navigation text (mockup: 20 px at 1672×941, scaled with --u on desktop). */
const linkClass =
  "group/nav relative block whitespace-nowrap py-2 text-[max(0.9375rem,calc(var(--u)*19))] font-medium text-white transition-colors duration-300 hover:text-white/80";

/** Past this many pixels of scroll the bar takes its dark glass backing. */
const SCROLLED_AT = 12;

const onScroll = (notify: () => void) => {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
};
const isScrolled = () => window.scrollY > SCROLLED_AT;
const atTop = () => false;

/**
 * The site's top bar, laid out as in the chapter-01 mockup: logo | descriptor on the
 * left; links, search and "Get Involved" on the right. It stays fixed at the top of the
 * window the whole way down: transparent over the top of the hero (as in the mockup),
 * then on a dark bar, a little slimmer, once the page scrolls, so the white links
 * read over every section, light ones included.
 */
export function HeroNavigation({ surface, menuOpen, onOpenMenu, cart, solid = false }: HeroNavigationProps) {
  const paper = surface === "paper";
  // A link to a page of its own (the shop) stays underlined while that page is open.
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  // Re-renders only when the answer flips; a reload part-way down starts backed.
  const scrolled = useSyncExternalStore(onScroll, isScrolled, atTop);
  // Once backed, the logo side sits on the dark bar, not on the paper.
  const onPaper = paper && !scrolled;

  return (
    <m.header
      initial={reduceMotion ? false : { opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={navEntrance}
      data-scrolled={scrolled}
      data-solid={solid}
      className="group/bar fixed inset-x-0 top-0 z-40"
    >
      {/* The backing fades in on its own layer, so only its opacity changes. No blur behind it:
          that would be worked out again for every frame of every scroll. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 border-b border-white/10 bg-ink/[0.96] opacity-0 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)] transition-opacity duration-300 group-data-[scrolled=true]/bar:opacity-100 group-data-[solid=true]/bar:opacity-100"
      />
      <nav
        aria-label="Primary"
        className="relative mx-auto flex h-20 max-w-[120rem] items-center justify-between gap-6 px-5 transition-[height] duration-300 group-data-[scrolled=true]/bar:h-16 sm:h-24 sm:px-8 sm:group-data-[scrolled=true]/bar:h-[4.5rem] lg:h-[max(5rem,calc(var(--u)*88))] lg:group-data-[scrolled=true]/bar:h-[max(4rem,calc(var(--u)*72))] lg:pl-12 lg:pr-[max(1.5rem,calc(var(--u)*32))] xl:pl-[max(3rem,calc(var(--u)*56))]"
      >
        <div className="flex min-w-0 items-center">
          <BrandMark />
          <span
            aria-hidden
            className={`ml-[calc(var(--u)*36)] hidden h-[calc(var(--u)*48)] w-px transition-colors duration-300 xl:block ${
              onPaper ? "bg-paper-ink/70" : "bg-white/70"
            }`}
          />
          <p
            className={`ml-[calc(var(--u)*34)] hidden whitespace-pre-line text-[max(0.8125rem,calc(var(--u)*17))] font-medium uppercase leading-[1.3] tracking-[0.01em] transition-colors duration-300 xl:block ${
              onPaper ? "text-paper-ink" : "text-white"
            }`}
          >
            {brand.descriptor}
          </p>
        </div>

        <div className="hidden items-center lg:flex">
          {/* Small laptops: the links start over the paper design's white paper, so
              they sit in a dark capsule there. */}
          <ul
            className={`flex items-center gap-[max(1.25rem,calc(var(--u)*45))] rounded-full transition-colors duration-300 lg:max-xl:-my-1 lg:max-xl:px-5 lg:max-xl:py-1 ${
              onPaper ? "lg:max-xl:bg-ink/90" : ""
            }`}
          >
            {primaryNav.map((item) =>
              item.children ? (
                <NavDropdown
                  key={item.href}
                  item={{ ...item, children: item.children }}
                  linkClass={linkClass}
                />
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.href === pathname ? "page" : undefined}
                    className={`${linkClass} group/current`}
                  >
                    {item.label}
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0.5 h-0.5 origin-left scale-x-0 bg-brand transition-transform duration-500 ease-strike group-hover/nav:scale-x-100 group-aria-[current=page]/current:scale-x-100"
                    />
                  </Link>
                </li>
              ),
            )}
          </ul>

          {/* (tight to its neighbours: the icon's own box gives it room, and the descriptor keeps its two lines) */}
          {cart && <div className="ml-[max(1rem,calc(var(--u)*22))] flex">{cart}</div>}

          <Link
            href={searchLink.href}
            className={`${cart ? "ml-[max(0.75rem,calc(var(--u)*12))]" : "ml-[max(1.5rem,calc(var(--u)*44))]"} inline-flex size-[max(2.5rem,calc(var(--u)*54))] shrink-0 items-center justify-center rounded-full border-[1.5px] border-white text-white transition-colors duration-300 ease-strike hover:bg-white hover:text-ink`}
          >
            <span className="sr-only">{searchLink.label}</span>
            <Search aria-hidden className="size-[42%]" strokeWidth={2} />
          </Link>

          <NeonButton
            label={supportCta.label}
            href={supportCta.href}
            size="md"
            className="ml-[max(1.25rem,calc(var(--u)*32))]"
          />
        </div>

        {cart && <div className="ml-auto flex lg:hidden">{cart}</div>}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="-mr-2 inline-flex size-12 items-center justify-center text-white lg:hidden"
        >
          <span className="sr-only">Open menu</span>
          <Menu aria-hidden className="size-7" strokeWidth={1.75} />
        </button>
      </nav>
    </m.header>
  );
}
