"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { CtaButton } from "@/components/ui/CtaButton";
import { brand, primaryNav, supportCta } from "@/data/navigation";
import { mobileMenuItem, mobileMenuPanel } from "@/lib/animations";

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Lock page scroll, close on Escape, move focus into the dialog.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          variants={reduceMotion ? undefined : mobileMenuPanel}
          initial="closed"
          animate="open"
          exit="closed"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink lg:hidden"
        >
          {/* Atmosphere */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70vmax_70vmax_at_0%_100%,rgb(215_25_45/0.28),transparent_60%)]"
          />

          <div className="relative flex h-20 shrink-0 items-center justify-between px-5 sm:h-24 sm:px-8">
            <BrandMark onClick={onClose} />
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="-mr-2 inline-flex size-12 items-center justify-center text-white"
            >
              <span className="sr-only">Close menu</span>
              <X aria-hidden className="size-7" strokeWidth={1.75} />
            </button>
          </div>

          <nav
            aria-label="Mobile"
            className="relative flex flex-1 flex-col justify-center px-5 py-8 sm:px-8"
          >
            <ul className="flex flex-col">
              {primaryNav.map((item, i) => (
                <m.li
                  key={item.href}
                  variants={reduceMotion ? undefined : mobileMenuItem}
                >
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group/m flex items-baseline gap-4 border-b border-white/10 py-3.5 text-white"
                  >
                    <span className="w-6 font-condensed text-sm font-semibold tracking-widest text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="type-display text-[2.125rem] leading-none transition-colors duration-300 group-active/m:text-brand sm:text-5xl">
                      {item.label}
                    </span>
                  </Link>
                </m.li>
              ))}
            </ul>
          </nav>

          <m.div
            variants={reduceMotion ? undefined : mobileMenuItem}
            className="relative flex flex-col gap-5 px-5 pb-10 sm:px-8"
          >
            <CtaButton
              label={supportCta.label}
              href={supportCta.href}
              icon="arrow"
              onClick={onClose}
              className="w-full"
            />
            <p className="font-condensed text-sm font-medium uppercase tracking-[0.2em] text-mist">
              {brand.tagline}
            </p>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
