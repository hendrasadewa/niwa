"use client";

import * as React from "react";
import type { ProductDto } from "@niwa/toko-validators";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string | null;
  maxStock: number;
  quantity: number;
}

interface CartStoreState {
  [storeSlug: string]: CartItem[];
}

interface CartContextValue {
  getItems: (storeSlug: string) => CartItem[];
  getTotalItems: (storeSlug: string) => number;
  getSubtotal: (storeSlug: string) => number;
  addReadyStockItem: (
    storeSlug: string,
    product: ProductDto,
    quantity?: number
  ) => void;
  updateQuantity: (
    storeSlug: string,
    productId: string,
    quantity: number
  ) => void;
  removeItem: (storeSlug: string, productId: string) => void;
  clearStoreCart: (storeSlug: string) => void;
}

const STORAGE_KEY = "toko:ready-stock-cart:v1";
const EMPTY_CARTS: CartStoreState = {};

let cachedRaw: string | null = null;
let cachedParsed: CartStoreState = EMPTY_CARTS;
const listeners = new Set<() => void>();

function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => listeners.delete(listener);
}

function getCartSnapshot(): CartStoreState {
  if (typeof window === "undefined") return EMPTY_CARTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw ? (JSON.parse(raw) as CartStoreState) : EMPTY_CARTS;
    return cachedParsed;
  } catch {
    return EMPTY_CARTS;
  }
}

function writeCartStore(next: CartStoreState) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // ignore storage errors
    }
  }
  for (const l of listeners) l();
}

const CartContext = React.createContext<CartContextValue | undefined>(
  undefined
);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const carts = React.useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    () => EMPTY_CARTS
  );

  const getItems = React.useCallback(
    (storeSlug: string) => carts[storeSlug] ?? [],
    [carts]
  );

  const getTotalItems = React.useCallback(
    (storeSlug: string) =>
      (carts[storeSlug] ?? []).reduce((sum, i) => sum + i.quantity, 0),
    [carts]
  );

  const getSubtotal = React.useCallback(
    (storeSlug: string) =>
      (carts[storeSlug] ?? []).reduce(
        (sum, i) => sum + i.price * i.quantity,
        0
      ),
    [carts]
  );

  const addReadyStockItem = React.useCallback(
    (storeSlug: string, product: ProductDto, quantity = 1) => {
      if (product.type !== "ready_stock") return;
      const current = carts[storeSlug] ?? [];
      const existing = current.find((i) => i.productId === product.id);
      const effectivePrice = product.discounted_price ?? product.current_price;

      const updated = existing
        ? current.map((i) =>
            i.productId === product.id
              ? {
                  ...i,
                  price: effectivePrice,
                  maxStock: product.stock_qty,
                  quantity: Math.min(product.stock_qty, i.quantity + quantity),
                }
              : i
          )
        : [
            ...current,
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              price: effectivePrice,
              imageUrl: product.image_urls[0] ?? null,
              maxStock: product.stock_qty,
              quantity: Math.min(product.stock_qty, Math.max(1, quantity)),
            },
          ];

      writeCartStore({ ...carts, [storeSlug]: updated });
    },
    [carts]
  );

  const updateQuantity = React.useCallback(
    (storeSlug: string, productId: string, quantity: number) => {
      const current = carts[storeSlug] ?? [];
      const nextList =
        quantity <= 0
          ? current.filter((i) => i.productId !== productId)
          : current.map((i) =>
              i.productId === productId
                ? { ...i, quantity: Math.min(i.maxStock, quantity) }
                : i
            );
      writeCartStore({ ...carts, [storeSlug]: nextList });
    },
    [carts]
  );

  const removeItem = React.useCallback(
    (storeSlug: string, productId: string) => {
      const current = carts[storeSlug] ?? [];
      writeCartStore({
        ...carts,
        [storeSlug]: current.filter((i) => i.productId !== productId),
      });
    },
    [carts]
  );

  const clearStoreCart = React.useCallback(
    (storeSlug: string) => {
      const next = { ...carts };
      delete next[storeSlug];
      writeCartStore(next);
    },
    [carts]
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      getItems,
      getTotalItems,
      getSubtotal,
      addReadyStockItem,
      updateQuantity,
      removeItem,
      clearStoreCart,
    }),
    [
      getItems,
      getTotalItems,
      getSubtotal,
      addReadyStockItem,
      updateQuantity,
      removeItem,
      clearStoreCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
