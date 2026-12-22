"use client";

import { useState } from "react";
import Image from "next/image";
import { Heart } from "lucide-react";
import { featuredProducts, filters, formatPrice, type ShopCategoryId } from "@/data/shop";
import { cart, useCart } from "@/lib/shop/cart";
import { ShopReveal } from "./ShopReveal";
import { AddToCartButton } from "./AddToCartButton";

/*
 * "Featured Merchandise", from the client's shop mockup (its "Shop by
 * Category" cards were left out at the client's request), with its filter.
 * Desktop sizes are `calc(var(--m)*N)`, N in mockup px (1024 wide); the
 * content runs 40 px in from each side, as in the mockup, at any width.
 */

type Filter = ShopCategoryId | "all";

/** A section title with the red dash before it, as in the mockup. */
export function ShopHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="flex items-center gap-4 font-heading text-[1.375rem] font-black uppercase italic leading-none tracking-[-0.01em] text-[#141416] sm:text-[1.625rem] lg:gap-[calc(var(--m)*12)] lg:text-[max(1.5rem,calc(var(--m)*21))]"
    >
      <span aria-hidden className="h-[3px] w-9 shrink-0 bg-[#db1a1b] lg:h-[calc(var(--m)*3)] lg:w-[calc(var(--m)*36)]" />
      {children}
    </h2>
  );
}

export function ShopCatalogue() {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = filter === "all" ? featuredProducts : featuredProducts.filter((p) => p.category === filter);

  return (
    <>
      {/* --- Featured Merchandise ------------------------------------------------ */}
      <section
        id="featured"
        aria-labelledby="shop-featured"
        className="scroll-mt-24 px-5 pt-14 sm:px-8 lg:scroll-mt-[calc(var(--m)*60)] lg:px-[calc(var(--m)*40)] lg:pt-[calc(var(--m)*34)]"
      >
        <ShopReveal className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <ShopHeading id="shop-featured">Featured Merchandise</ShopHeading>
          <div role="group" aria-label="Show products" className="flex flex-wrap gap-2 lg:gap-[calc(var(--m)*6)]">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className="h-9 rounded-full px-4 font-section text-[0.8125rem] font-semibold text-[#1c1d20] transition-[background-color,color,box-shadow] duration-200 hover:bg-[#e6e6e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#db1a1b] aria-pressed:bg-[#db1a1b] aria-pressed:text-white aria-pressed:shadow-[0_6px_14px_-6px_rgb(219_26_27/0.7)] lg:h-[max(2rem,calc(var(--m)*24))] lg:px-[calc(var(--m)*12)] lg:text-[max(0.75rem,calc(var(--m)*8.6))] bg-[#efefef]"
              >
                {f.label}
              </button>
            ))}
          </div>
        </ShopReveal>

        <ul key={filter} className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-[calc(var(--m)*18)] lg:grid-cols-4 lg:gap-[calc(var(--m)*11)]">
          {shown.map((p, i) => (
            <li key={p.id} className="animate-in fade-in [animation-duration:400ms]" style={{ animationDelay: `${i * 50}ms` }}>
              <ProductCard productId={p.id} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ProductCard({ productId }: { productId: string }) {
  const p = featuredProducts.find((x) => x.id === productId)!;
  const { wish } = useCart();
  const liked = wish.includes(p.id);
  const photo = p.imageStyle === "photo";
  return (
    <article className="group/card flex h-full flex-col rounded-2xl bg-[#f2f2f2] p-3 lg:rounded-[calc(var(--m)*10)] lg:p-[calc(var(--m)*8)]">
      <div className={`relative aspect-[227/198] overflow-hidden ${photo ? "rounded-xl bg-[#0c0c0d] lg:rounded-[calc(var(--m)*7)]" : ""}`}>
        {/* A photo is shown whole, over a blurred copy of itself that fills the frame. */}
        {p.image && photo && (
          <Image src={p.image} alt="" aria-hidden fill sizes="10vw" quality={60} className="scale-125 object-cover opacity-70 blur-xl" />
        )}
        {p.image && (
          <Image
            src={p.image}
            alt={p.name}
            fill
            sizes="(min-width: 1024px) 23vw, (min-width: 640px) 50vw, 100vw"
            quality={90}
            className="object-contain transition-transform duration-700 ease-strike group-hover/card:scale-[1.04]"
          />
        )}
        {p.badge && (
          <span className="absolute left-2 top-2 rounded-full bg-[#db1a1b] px-2.5 py-1 font-section text-[0.6875rem] font-bold leading-none text-white lg:left-[calc(var(--m)*6)] lg:top-[calc(var(--m)*8)] lg:px-[calc(var(--m)*8)] lg:py-[calc(var(--m)*4)] lg:text-[max(0.625rem,calc(var(--m)*7.5))]">
            {p.badge}
          </span>
        )}
        <button
          type="button"
          aria-pressed={liked}
          onClick={() => cart.toggleWish(p.id)}
          className={`absolute right-1 top-1 inline-flex size-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#db1a1b] lg:right-[calc(var(--m)*4)] lg:top-[calc(var(--m)*4)] lg:size-[max(2rem,calc(var(--m)*24))] ${
            photo ? "text-white hover:bg-white/10" : "text-[#1c1d20] hover:bg-black/5"
          }`}
        >
          <span className="sr-only">{liked ? `Remove ${p.name} from your wish list` : `Save ${p.name} to your wish list`}</span>
          <Heart aria-hidden className={`size-5 transition-[fill,color,scale] duration-300 lg:size-[52%] ${liked ? "scale-110 fill-[#db1a1b] text-[#db1a1b]" : ""}`} strokeWidth={1.8} />
        </button>
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-3 lg:px-[calc(var(--m)*7)] lg:pb-[calc(var(--m)*7)] lg:pt-[calc(var(--m)*8)]">
        <h3 className="font-section text-base font-bold leading-snug text-[#141416] lg:text-[max(0.875rem,calc(var(--m)*11))]">{p.name}</h3>
        <p className="mt-1 font-section text-[0.8125rem] text-[#55575c] lg:mt-[calc(var(--m)*3)] lg:text-[max(0.75rem,calc(var(--m)*8.6))]">{p.features.join(" • ")}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 lg:pt-[calc(var(--m)*12)]">
          <p className="font-section text-xl font-extrabold text-[#db1a1b] lg:text-[max(1.125rem,calc(var(--m)*15))]">{formatPrice(p.price)}</p>
          <AddToCartButton productId={p.id} className="[--btn-u:0.78px] lg:[--btn-u:calc(var(--m)*0.58)]" />
        </div>
      </div>
    </article>
  );
}
