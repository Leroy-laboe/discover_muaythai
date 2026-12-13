"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/data/navigation";
import { easeStrike } from "@/lib/animations";

interface NavDropdownProps {
  item: NavItem & { children: NavItem[] };
  /** Text style shared with the plain navigation links. */
  linkClass: string;
}

/**
 * Desktop navigation entry with a submenu. Opens on hover (mouse), on click or
 * tap, and from the keyboard; closes on Escape, on leaving and on focus moving away.
 */
export function NavDropdown({ item, linkClass }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(false), 160);
  };
  useEffect(() => cancelClose, []);

  return (
    <li
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        cancelClose();
        setOpen(true);
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${linkClass} inline-flex items-center gap-[0.25em]`}
      >
        {item.label}
        <ChevronDown
          aria-hidden
          className={`size-[0.75em] transition-transform duration-300 ease-strike ${open ? "rotate-180" : ""}`}
          strokeWidth={2.25}
        />
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: easeStrike } }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
            // The invisible top padding bridges the gap so the pointer can reach the panel.
            className="absolute left-1/2 top-full z-40 -ml-[7.5rem] w-60 pt-3"
          >
            <ul className="rounded-2xl border border-white/10 bg-[#0e0f13]/95 p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur-md">
              {item.children.map((child) => (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-4 py-2.5 text-[0.9375rem] font-medium text-white/80 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:bg-white/[0.06] focus-visible:text-white"
                  >
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </li>
  );
}
