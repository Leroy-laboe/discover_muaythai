"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { productById } from "@/data/shop";
import { cart } from "@/lib/shop/cart";

interface AddToCartButtonProps {
  productId: string;
  /** "light": the library's graphite glass for white cards; "dark": its glass for dark grounds. */
  surface?: "light" | "dark";
  className?: string;
}

/** "Add to Cart": adds the product (in its usual size, changeable in the cart) and says so for a moment. */
export function AddToCartButton({ productId, surface = "light", className = "" }: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const product = productById.get(productId);
  if (!product) return null;

  return (
    <button
      type="button"
      onClick={() => {
        cart.add(productId);
        setAdded(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setAdded(false), 1600);
      }}
      aria-label={`Add ${product.name} to cart`}
      className={`btn btn-liquid btn-md ${surface === "light" ? "btn-light" : ""} ${className}`}
    >
      {added ? <Check aria-hidden className="size-[1.15em]" strokeWidth={2.4} /> : <ShoppingCart aria-hidden className="size-[1.15em]" strokeWidth={2} />}
      <span aria-live="polite">{added ? "Added" : "Add to Cart"}</span>
    </button>
  );
}
