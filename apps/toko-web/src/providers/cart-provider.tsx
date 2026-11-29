"use client";

import * as React from "react";
import type { ProductDto, ProductVariantDto } from "@niwa/toko-validators";

export interface CartItem {
  key: string; // `${productId}:${variantId}` or productId
  productId: string;
  variantId?: string | null;
  variantLabel?: string | null;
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
    quantity?: number,
    variant?: ProductVariantDto | null
  ) => void;
  updateQuantity: (
    storeSlug: string,
    itemKey: string,
    quantity: number
  ) => void;
  removeItem: (storeSlug: string, itemKey: string) => void;
  clearStoreCart: (storeSlug: string) => void;
}

const STORAGE_KEY = "toko:ready-stock-cart:v2";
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
    (
      storeSlug: string,
      product: ProductDto,
      quantity = 1,
      variant?: ProductVariantDto | null
    ) => {
      if (product.type !== "ready_stock") return;
      const chosenVariant =
        variant ??
        product.variants.find((v) => v.is_default && v.is_active) ??
        product.variants.find((v) => v.is_active) ??
        null;

      const itemKey = chosenVariant
        ? `${product.id}:${chosenVariant.id}`
        : product.id;
      const effectivePrice = chosenVariant
        ? (chosenVariant.discounted_price ?? chosenVariant.current_price)
        : (product.discounted_price ?? product.current_price);
      const maxStock = chosenVariant
        ? chosenVariant.stock_qty
        : product.stock_qty;
      const imageUrl =
        chosenVariant?.image_url ?? product.image_urls[0] ?? null;

      const current = carts[storeSlug] ?? [];
      const existing = current.find(
        (i) => (i.key ?? i.productId) === itemKey
      );

      const updated = existing
        ? current.map((i) =>
            (i.key ?? i.productId) === itemKey
              ? {
                  ...i,
                  price: effectivePrice,
                  maxStock,
                  imageUrl,
                  quantity: Math.min(maxStock, i.quantity + quantity),
                }
              : i
          )
        : [
            ...current,
            {
              key: itemKey,
              productId: product.id,
              variantId: chosenVariant?.id ?? null,
              variantLabel:
                chosenVariant && chosenVariant.label !== "Default"
                  ? chosenVariant.label
                  : null,
              slug: product.slug,
              name: product.name,
              price: effectivePrice,
              imageUrl,
              maxStock,
              quantity: Math.min(maxStock, Math.max(1, quantity)),
            },
          ];

      writeCartStore({ ...carts, [storeSlug]: updated });
    },
    [carts]
  );

  const updateQuantity = React.useCallback(
    (storeSlug: string, itemKey: string, quantity: number) => {
      const current = carts[storeSlug] ?? [];
      const nextList =
        quantity <= 0
          ? current.filter((i) => (i.key ?? i.productId) !== itemKey)
          : current.map((i) =>
              (i.key ?? i.productId) === itemKey
                ? { ...i, quantity: Math.min(i.maxStock, quantity) }
                : i
            );
      writeCartStore({ ...carts, [storeSlug]: nextList });
    },
    [carts]
  );

  const removeItem = React.useCallback(
    (storeSlug: string, itemKey: string) => {
      const current = carts[storeSlug] ?? [];
      writeCartStore({
        ...carts,
        [storeSlug]: current.filter((i) => (i.key ?? i.productId) !== itemKey),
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
