"use client";

import { useSyncExternalStore } from "react";
import { checkout, formatPrice, productById, productPath } from "@/data/shop";

/*
 * The shop's cart and wish list, kept in this browser (localStorage) so they
 * survive a reload and stay in step across tabs. A small store read with
 * useSyncExternalStore: the server renders an empty cart, the browser's own
 * fills in once the page has hydrated.
 */

export interface CartLine {
  /** productId, plus the size when it has one. */
  key: string;
  productId: string;
  size?: string;
  qty: number;
}

interface CartState {
  lines: CartLine[];
  wish: string[];
  open: boolean;
  /** Bumped on every add, so the cart button can pop. */
  added: number;
}

const KEY = "dmt-shop-cart";
const MAX_QTY = 20;
const EMPTY: CartState = { lines: [], wish: [], open: false, added: 0 };

let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const lineKey = (productId: string, size?: string) => (size ? `${productId}:${size}` : productId);

function read(): Pick<CartState, "lines" | "wish"> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<CartState> | null;
    const lines = (Array.isArray(raw?.lines) ? raw.lines : [])
      .filter((l): l is CartLine => !!l && productById.has(l.productId) && Number.isFinite(l.qty) && l.qty > 0)
      .map((l) => ({ ...l, key: lineKey(l.productId, l.size), qty: Math.min(MAX_QTY, Math.round(l.qty)) }));
    const wish = (Array.isArray(raw?.wish) ? raw.wish : []).filter((id): id is string => productById.has(id));
    return { lines, wish };
  } catch {
    return { lines: [], wish: [] };
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = { ...state, ...read() };
}

function set(next: Partial<CartState>, persist = true) {
  state = { ...state, ...next };
  if (persist) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ lines: state.lines, wish: state.wish }));
    } catch {
      /* private mode or full storage: the cart still works for this visit */
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = { ...state, ...read() };
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => EMPTY;

// --- Actions -----------------------------------------------------------------

export const cart = {
  add(productId: string, size?: string, qty = 1) {
    const product = productById.get(productId);
    if (!product) return;
    const chosen = size ?? product.defaultSize ?? product.sizes?.[0];
    const key = lineKey(productId, chosen);
    const lines = state.lines.some((l) => l.key === key)
      ? state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
      : [...state.lines, { key, productId, size: chosen, qty }];
    set({ lines, added: state.added + 1 });
  },
  setQty(key: string, qty: number) {
    if (qty <= 0) return cart.remove(key);
    set({ lines: state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)) });
  },
  /** Change a line's size; merges with a line already in that size. */
  setSize(key: string, size: string) {
    const line = state.lines.find((l) => l.key === key);
    if (!line || line.size === size) return;
    const nextKey = lineKey(line.productId, size);
    const other = state.lines.find((l) => l.key === nextKey);
    const lines = other
      ? state.lines
          .filter((l) => l.key !== key)
          .map((l) => (l.key === nextKey ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l))
      : state.lines.map((l) => (l.key === key ? { ...l, key: nextKey, size } : l));
    set({ lines });
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key) });
  },
  clear() {
    set({ lines: [] });
  },
  toggleWish(productId: string) {
    const wish = state.wish.includes(productId) ? state.wish.filter((id) => id !== productId) : [...state.wish, productId];
    set({ wish });
  },
  setOpen(open: boolean) {
    set({ open }, false);
  },
};

// --- Reading -----------------------------------------------------------------

export function useCart() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const count = s.lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = s.lines.reduce((sum, l) => sum + (productById.get(l.productId)?.price ?? 0) * l.qty, 0);
  return { ...s, count, subtotal };
}

/**
 * A wa.me link with the order written out, for DMT to confirm. Each item is followed by
 * its page's link: WhatsApp shows the first link in a message as a preview with the
 * product's picture (a wa.me link can only carry text, not a picture itself), and DMT
 * can open the others to see each piece.
 */
export function whatsappOrderLink(lines: CartLine[]) {
  // The site's own address: the live site's, or the one the page is open on.
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const rows = lines.map((l) => {
    const p = productById.get(l.productId);
    if (!p) return "";
    const row = `• ${l.qty} × ${p.name}${l.size ? ` (${l.size})` : ""}: ${formatPrice(p.price * l.qty)}`;
    return origin ? `${row}\n   ${origin}${productPath(p.id)}` : row;
  });
  const total = lines.reduce((sum, l) => sum + (productById.get(l.productId)?.price ?? 0) * l.qty, 0);
  const text = ["Hi DMT! I'd like to order from the shop:", "", ...rows.filter(Boolean), "", `Total: ${formatPrice(total)}`, "", "Name:", "Delivery address:"].join("\n");
  return `${checkout.whatsapp}?text=${encodeURIComponent(text)}`;
}
