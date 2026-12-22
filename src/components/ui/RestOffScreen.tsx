"use client";

import { useEffect } from "react";
import { onPageReady } from "@/components/hero/HeroLife";

/** What content-visibility has to hold open: the height inside the section's own padding and border. */
function contentHeight(section: HTMLElement) {
  const style = getComputedStyle(section);
  const around = [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth];
  return around.reduce((height, side) => height - parseFloat(side), section.getBoundingClientRect().height);
}

/**
 * Keeps the parts of the page nobody is looking at from costing anything.
 *
 * - Sections away from the screen are skipped by the browser (content-visibility),
 *   which frees their layers and spares every frame from going over them. Each
 *   holds the height it was measured at, so the page's length and links don't move.
 * - What loops (icon buttons, pins, the logo row) stops while out of view: data-away,
 *   see globals.css. Unseen loops are worked out again for every frame.
 */
export function RestOffScreen() {
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("main > :not(header)")];

    const skip = () => {
      const heights = sections.map(contentHeight);
      sections.forEach(({ style }, i) => {
        style.containIntrinsicBlockSize = `auto ${heights[i]}px`;
        style.contentVisibility = "auto";
      });
    };
    const show = () => sections.forEach(({ style }) => (style.contentVisibility = ""));

    // Another width gives other heights: show everything, and measure again once it settles.
    let width = window.innerWidth;
    let timer = 0;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      show();
      clearTimeout(timer);
      timer = window.setTimeout(skip, 300);
    };
    const cancel = onPageReady(() => {
      skip();
      window.addEventListener("resize", onResize);
    });

    const mark: IntersectionObserverCallback = (entries) =>
      entries.forEach(({ target, isIntersecting }) => target.toggleAttribute("data-away", !isIntersecting));
    const near = new IntersectionObserver(mark, { rootMargin: "40% 0px" });
    const seen = new IntersectionObserver(mark);
    sections.forEach((section) => near.observe(section));
    document.querySelectorAll("main .btn-icon, main [data-loops]").forEach((one) => seen.observe(one));

    return () => {
      cancel();
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      show();
      near.disconnect();
      seen.disconnect();
    };
  }, []);
  return null;
}
