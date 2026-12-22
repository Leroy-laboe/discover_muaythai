"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface ShopRevealProps {
  as?: "div" | "li";
  /** Seconds after it comes into view. */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Rises into place once, as it scrolls into view: a CSS transition of opacity
 * and translate (the graphics chip's work), nothing running afterwards.
 * Reduced motion: shown as it is.
 */
export function ShopReveal({ as = "div", delay = 0, className = "", children }: ShopRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const Tag = as as "div";
  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement>}
      data-shown={shown}
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
      className={`transition-[opacity,translate] duration-700 ease-strike data-[shown=false]:translate-y-6 data-[shown=false]:opacity-0 motion-reduce:transition-none motion-reduce:data-[shown=false]:translate-y-0 motion-reduce:data-[shown=false]:opacity-100 ${className}`}
    >
      {children}
    </Tag>
  );
}
