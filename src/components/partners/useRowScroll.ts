"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REDUCED_MOTION } from "@/components/hero/HeroLife";

/**
 * A row that scrolls sideways (snapping to its cards) with a pair of arrows:
 * `step` moves it one card along, and `prev` / `next` say whether there is
 * anything that way. A row that fits (phones, where the cards stack) has
 * nothing either way.
 */
export function useRowScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState({ prev: false, next: false });

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () => {
      const end = row.scrollWidth - row.clientWidth;
      setEdges({ prev: row.scrollLeft > 2, next: row.scrollLeft < end - 2 });
    };
    // A resize observer reports once as soon as it starts, so that sets the arrows up.
    const resize = new ResizeObserver(update);
    resize.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, []);

  const step = useCallback((direction: 1 | -1) => {
    const row = ref.current;
    const card = row?.firstElementChild;
    if (!row || !card) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    row.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: window.matchMedia(REDUCED_MOTION).matches ? "auto" : "smooth",
    });
  }, []);

  return { ref, ...edges, step };
}
