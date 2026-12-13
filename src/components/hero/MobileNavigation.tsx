"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { NeonButton } from "@/components/ui/NeonButton";
import { brand, primaryNav, supportCta } from "@/data/navigation";
import { mobileMenuItem, mobileMenuPanel } from "@/lib/animations";

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

const never = () => () => {};

/**
 * Rendered on <body>: the menu must stay full-screen on top of every section,
 * whatever their stacking.
 */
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

  const mounted = useSyncExternalStore(never, () => true, () => false);
  if (!mounted) return null;

  return createPortal(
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
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70vmax_70vmax_at_0%_100%,rgb(243_2_11/0.24),transparent_60%),radial-gradient(60vmax_60vmax_at_100%_0%,rgb(46_230_255/0.1),transparent_60%)]"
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
                  <div className="border-b border-white/10 py-3.5">
                    <Link
                      href={item.href}
                      onClick={onClose}
                      className="group/m flex items-baseline gap-4 text-white"
                    >
                      <span className="w-6 text-sm font-semibold tracking-widest text-fight">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-heading text-[1.875rem] font-black italic leading-none tracking-[-0.01em] transition-colors duration-300 group-active/m:text-fight sm:text-[2.5rem]">
                        {item.label}
                      </span>
                    </Link>
                    {item.children && (
                      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 pl-10">
                        {item.children.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              onClick={onClose}
                              className="inline-block py-1 text-[0.9375rem] font-medium text-white/65 transition-colors active:text-white"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </m.li>
              ))}
            </ul>
          </nav>

          <m.div
            variants={reduceMotion ? undefined : mobileMenuItem}
            className="relative flex flex-col gap-5 px-5 pb-10 sm:px-8"
          >
            <NeonButton
              label={supportCta.label}
              href={supportCta.href}
              onClick={onClose}
              className="w-full"
            />
            <p className="whitespace-pre-line font-heading text-xs font-medium uppercase leading-relaxed tracking-[0.16em] text-mist">
              {brand.descriptor}
            </p>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
