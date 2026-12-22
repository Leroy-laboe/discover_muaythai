"use client";

import { ShoppingCart } from "lucide-react";
import { cart, useCart } from "@/lib/shop/cart";

/** The top bar's cart (shop pages): a cart with a red count, opening the cart drawer. */
export function CartButton() {
  const { count, added, open } = useCart();
  return (
    <button
      type="button"
      onClick={() => cart.setOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls="shop-cart"
      className="relative inline-flex size-12 items-center justify-center text-white transition-colors duration-300 hover:text-white/80 lg:size-[max(2.5rem,calc(var(--u)*54))]"
    >
      <span className="sr-only">{count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart, empty"}</span>
      <ShoppingCart aria-hidden className="size-6 lg:size-[48%]" strokeWidth={1.8} />
      {/* Remounted on every add, so it pops again. */}
      <span
        key={added}
        aria-hidden
        className={`absolute right-1 top-1 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-fight px-1 font-section text-[0.6875rem] font-bold leading-none text-white shadow-[0_0_0_2px_#08090b] lg:right-[8%] lg:top-[6%] ${added ? "animate-[cart-pop_420ms_var(--ease-strike)]" : ""}`}
      >
        {count}
      </span>
    </button>
  );
}
