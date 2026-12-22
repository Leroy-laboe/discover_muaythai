"use client";

import { useCallback, useState } from "react";
import { LazyMotion, domAnimation } from "framer-motion";
import { HeroNavigation } from "@/components/hero/HeroNavigation";
import { MobileNavigation } from "@/components/hero/MobileNavigation";
import { CartButton } from "./CartButton";

/** The site's own top bar and phone menu, with the cart beside the search. */
export function ShopNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  return (
    <LazyMotion features={domAnimation} strict>
      <HeroNavigation surface="dark" solid menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} cart={<CartButton />} />
      <MobileNavigation open={menuOpen} onClose={closeMenu} />
    </LazyMotion>
  );
}
