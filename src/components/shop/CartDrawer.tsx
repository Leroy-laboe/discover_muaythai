"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Shirt, Trash2, X } from "lucide-react";
import { ButtonArrow, buttonClass } from "@/components/ui/GlassButton";
import { checkout, formatPrice, productById, railPhoto } from "@/data/shop";
import { cart, useCart, whatsappOrderLink } from "@/lib/shop/cart";
import { WhatsAppIcon } from "@/components/contact/ContactIcons";

const never = () => () => {};

/**
 * The cart, sliding in from the right over the page. Always in the page (so it
 * can slide), inert while closed. Checkout sends the order to DMT on WhatsApp.
 */
export function CartDrawer() {
  const { lines, open, count, subtotal } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(never, () => true, () => false);

  // While open: lock the page's scroll, close on Escape, focus inside, and give focus back after.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!mounted) return null;
  const close = () => cart.setOpen(false);

  return createPortal(
    <div
      id="shop-cart"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-cart-title"
      inert={!open}
      data-open={open}
      className="group/cart fixed inset-0 z-50 font-section data-[open=false]:pointer-events-none"
    >
      <div
        aria-hidden
        onClick={close}
        className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-300 group-data-[open=true]/cart:opacity-100 motion-reduce:transition-none"
      />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-[28rem] translate-x-full flex-col bg-white text-[#18191c] transition-[translate,box-shadow] group-data-[open=true]/cart:shadow-[-24px_0_48px_-24px_rgb(0_0_0/0.5)] duration-500 ease-strike group-data-[open=true]/cart:translate-x-0 motion-reduce:transition-none">
        <header className="flex items-center justify-between border-b border-black/10 px-5 py-4 sm:px-6">
          <h2 id="shop-cart-title" className="font-heading text-xl font-black uppercase italic tracking-tight">
            Your Cart{" "}
            <span className="font-section text-base font-semibold not-italic normal-case text-black/50">
              ({count} item{count === 1 ? "" : "s"})
            </span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-full text-black/70 transition-colors hover:bg-black/5 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fight"
          >
            <span className="sr-only">Close cart</span>
            <X aria-hidden className="size-6" strokeWidth={1.8} />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="inline-flex size-16 items-center justify-center rounded-full bg-[#f2f2f2] text-fight">
              <ShoppingBag aria-hidden className="size-7" strokeWidth={1.7} />
            </span>
            <p className="text-lg font-bold">Your cart is empty</p>
            <p className="max-w-[24ch] text-sm leading-relaxed text-black/60">
              Pick something from the rail or the featured merchandise to get started.
            </p>
            <a href="#featured" onClick={close} className={`${buttonClass({ variant: "liquid", size: "md", surface: "light" })} mt-2 [--btn-u:0.6px]`}>
              Browse products
              <ButtonArrow variant="liquid" />
            </a>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-black/10 overflow-y-auto overscroll-contain px-5 sm:px-6">
              {lines.map((line) => {
                const p = productById.get(line.productId);
                if (!p) return null;
                const onRail = !p.image ? railPhoto.get(p.id) : undefined;
                return (
                  <li key={line.key} className="flex gap-4 py-4">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#f2f2f2]">
                      {p.image ? (
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          sizes="80px"
                          className={p.imageStyle === "photo" ? "object-cover" : "object-contain p-1"}
                        />
                      ) : onRail ? (
                        // The rail's photo, hanger and all: the garment's body fills the square.
                        <Image src={onRail} alt="" fill sizes="80px" className="object-cover object-[50%_62%]" />
                      ) : (
                        <span className="flex size-full items-center justify-center">
                          <Shirt aria-hidden className="size-10 text-black/45" strokeWidth={1.3} style={{ fill: p.swatch }} />
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[0.9375rem] font-bold leading-snug">{p.name}</p>
                        <p className="shrink-0 text-[0.9375rem] font-bold text-impact-red">{formatPrice(p.price * line.qty)}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {p.sizes && (
                          <label className="flex items-center gap-1.5 text-xs text-black/60">
                            Size
                            <select
                              value={line.size}
                              onChange={(e) => cart.setSize(line.key, e.target.value)}
                              className="rounded-lg border border-black/15 bg-white px-2 py-1 text-sm font-medium text-[#18191c] focus-visible:outline-2 focus-visible:outline-fight"
                            >
                              {p.sizes.map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          </label>
                        )}
                        <div className="flex items-center rounded-full border border-black/15" role="group" aria-label={`Quantity of ${p.name}`}>
                          <button
                            type="button"
                            onClick={() => cart.setQty(line.key, line.qty - 1)}
                            className="inline-flex size-8 items-center justify-center rounded-full text-black/70 hover:text-black focus-visible:outline-2 focus-visible:outline-fight"
                          >
                            <span className="sr-only">One fewer</span>
                            <Minus aria-hidden className="size-3.5" strokeWidth={2.2} />
                          </button>
                          <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                            {line.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => cart.setQty(line.key, line.qty + 1)}
                            disabled={line.qty >= 20}
                            className="inline-flex size-8 items-center justify-center rounded-full text-black/70 hover:text-black focus-visible:outline-2 focus-visible:outline-fight disabled:opacity-30"
                          >
                            <span className="sr-only">One more</span>
                            <Plus aria-hidden className="size-3.5" strokeWidth={2.2} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => cart.remove(line.key)}
                          className="ml-auto inline-flex size-8 items-center justify-center rounded-full text-black/45 transition-colors hover:bg-black/5 hover:text-impact-red focus-visible:outline-2 focus-visible:outline-fight"
                        >
                          <span className="sr-only">Remove {p.name}</span>
                          <Trash2 aria-hidden className="size-4" strokeWidth={1.8} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className="border-t border-black/10 px-5 pb-6 pt-4 sm:px-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-black/60">Subtotal</span>
                <span className="text-xl font-extrabold">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-black/55">{checkout.note}</p>
              <a
                href={whatsappOrderLink(lines)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${buttonClass({ variant: "primary", size: "md" })} mt-4 w-full [--btn-u:0.95px]`}
              >
                <WhatsAppIcon className="size-[1.1em]" />
                Order on WhatsApp
                <ButtonArrow />
              </a>
              <button
                type="button"
                onClick={() => cart.clear()}
                className="mx-auto mt-3 block text-xs font-semibold text-black/50 underline-offset-2 hover:text-black hover:underline"
              >
                Empty the cart
              </button>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
