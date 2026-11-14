"use client";

import Link from "next/link";
import { m, useReducedMotion } from "framer-motion";
import { Menu } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { CtaButton } from "@/components/ui/CtaButton";
import { primaryNav, supportCta } from "@/data/navigation";
import { navEntrance } from "@/lib/animations";

interface HeroNavigationProps {
  menuOpen: boolean;
  onOpenMenu: () => void;
}

/** Transparent navigation that sits over every hero chapter in a fixed position. */
export function HeroNavigation({ menuOpen, onOpenMenu }: HeroNavigationProps) {
  const reduceMotion = useReducedMotion();

  return (
    <m.header
      initial={reduceMotion ? false : { opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={navEntrance}
      className="absolute inset-x-0 top-0 z-30"
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-20 max-w-[120rem] items-center justify-between gap-6 px-5 sm:h-24 sm:px-8 lg:px-12 xl:px-16"
      >
        <BrandMark />

        <div className="hidden items-center gap-6 lg:flex xl:gap-10">
          <ul className="flex items-center gap-4 xl:gap-9">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group/nav relative block whitespace-nowrap py-2 font-condensed text-[0.875rem] font-semibold uppercase tracking-[0.06em] text-white/85 transition-colors duration-300 hover:text-white xl:text-base xl:tracking-[0.08em]"
                >
                  {item.label}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-brand transition-transform duration-500 ease-strike group-hover/nav:scale-x-100"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <span aria-hidden className="hidden h-10 w-px bg-white/20 xl:block" />
          <CtaButton
            label={supportCta.label}
            href={supportCta.href}
            size="md"
          />
        </div>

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
