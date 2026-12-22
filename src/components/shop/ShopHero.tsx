"use client";

import { useRef, useSyncExternalStore } from "react";
import { useInView } from "framer-motion";
import { GlassButton } from "@/components/ui/GlassButton";
import { ClothingRailHero, type RailGarment } from "@/components/ui/product-rail-gallery";
import { formatPrice, productById, railPieces, shopHero } from "@/data/shop";
import { AddToCartButton } from "./AddToCartButton";

/*
 * "The DMT Shop": the clothing rail component as on its own page, a clean light
 * stage with one long rail of photographed DMT garments (hover or tap a piece to
 * turn it to the front, drag it along, pick it to see the back and add it to the
 * cart). The photos include their hangers, so the rail draws none.
 */

const PHOTOS = "/images/shop/rail";

const garments: RailGarment[] = railPieces.flatMap((piece) => {
  const product = productById.get(piece.productId);
  if (!product) return [];
  return [
    {
      id: piece.productId,
      name: product.name,
      description: piece.description,
      kind: piece.kind,
      color: piece.color,
      tag: formatPrice(product.price),
      details: piece.details,
      image: `${PHOTOS}/${piece.photo}-front.webp`,
      backImage: `${PHOTOS}/${piece.photo}-back.webp`,
      sideImage: `${PHOTOS}/${piece.photo}-side.webp`,
    },
  ];
});

/** The tallest the garments may be: limited by the window's height, so the rail, its tags and the button fit under the bar. */
const onResize = (notify: () => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};
const railMax = () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return Math.round(w >= 1024 ? Math.min(h * 0.45, (w / 1672) * 470, 620) : Math.min(h * 0.5, 420));
};
const railMaxServer = () => 400;

export function ShopHero() {
  const ref = useRef<HTMLElement>(null);
  // The rail turns its pieces to the front by itself only while it is on screen.
  const inView = useInView(ref, { amount: 0.35 });
  const maxHeight = useSyncExternalStore(onResize, railMax, railMaxServer);
  const { title, eyebrow, heading, caption, action } = shopHero;

  return (
    <section
      ref={ref}
      aria-labelledby="shop-title"
      // Under the site's bar (on its dark backing from the top on this page).
      className="relative bg-background pb-12 pt-20 sm:pt-24 lg:pb-[max(3rem,calc(var(--u)*56))] lg:pt-[max(5rem,calc(var(--u)*88))]"
    >
      <h1 id="shop-title" className="sr-only">
        {title}
      </h1>
      <ClothingRailHero
        items={garments}
        hanger="none"
        eyebrow={eyebrow}
        heading={heading}
        caption={caption}
        autoplay={inView}
        maxHeight={maxHeight}
        labels={{ front: "Front", back: "Back", close: "Close", show: "Show" }}
        action={
          <GlassButton
            label={action.label}
            href={action.href}
            surface="light"
            size="md"
            className="mt-2 [--btn-u:0.85px]"
          />
        }
        detailAction={(item) => <AddToCartButton productId={item.id} className="[--btn-u:0.9px]" />}
        className="font-section"
      />
    </section>
  );
}
