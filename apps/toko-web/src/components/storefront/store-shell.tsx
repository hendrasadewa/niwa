"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, Home, ShoppingBag, Store } from "lucide-react";
import {
  BottomNav,
  BottomNavItemContent,
  bottomNavItemClasses,
  ColorSchemeToggle,
} from "@niwa/ui/components";
import { Badge, Button } from "@niwa/ui/primitives";
import type { StoreDto } from "@niwa/toko-validators";
import { getStoreThemeAttributes } from "@/lib/format";
import { useCart } from "@/providers/cart-provider";

export function StoreShell({
  store,
  children,
}: {
  store: StoreDto;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { getTotalItems } = useCart();
  const cartCount = getTotalItems(store.slug);
  const themeAttrs = getStoreThemeAttributes(store.theme_config);

  const basePath = `/store/${store.slug}`;

  return (
    <div
      data-brand={themeAttrs.dataBrand}
      style={themeAttrs.style}
      className="min-h-screen flex flex-col bg-background text-foreground pb-20 md:pb-8"
    >
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={basePath} className="flex items-center gap-2.5 min-w-0">
            {store.logo_url ? (
              <img
                src={store.logo_url}
                alt={store.name}
                className="h-9 w-9 rounded-[var(--radius-md)] object-cover border border-border"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-primary-soft text-primary-soft-foreground">
                <Store className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate font-serif text-lg font-medium leading-tight">
                {store.name}
              </div>
              <div className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                toko/{store.slug}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ColorSchemeToggle variant="icon" />
            <Button size="sm" variant="outline" asChild>
              <Link href={`${basePath}/checkout`}>
                <ShoppingBag className="mr-1.5 h-4 w-4" />
                <span>Cart</span>
                {cartCount > 0 && (
                  <Badge className="ml-1.5 h-5 px-1.5 text-[10px]">
                    {cartCount}
                  </Badge>
                )}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <span>{store.name}</span>
          <Link href="/" className="hover:text-foreground underline">
            Powered by Toko · Niwa
          </Link>
        </div>
      </footer>

      <BottomNav label="Storefront navigation" className="md:hidden">
        <Link
          href={basePath}
          aria-current={pathname === basePath ? "page" : undefined}
          className={bottomNavItemClasses(pathname === basePath)}
        >
          <BottomNavItemContent
            icon={<Store className="h-4 w-4" />}
            label="Store"
            active={pathname === basePath}
          />
        </Link>
        <Link
          href={`${basePath}#preorders`}
          className={bottomNavItemClasses(false)}
        >
          <BottomNavItemContent
            icon={<CalendarClock className="h-4 w-4" />}
            label="Pre-order"
            active={false}
          />
        </Link>
        <Link
          href={`${basePath}/checkout`}
          aria-current={
            pathname.startsWith(`${basePath}/checkout`) ? "page" : undefined
          }
          className={bottomNavItemClasses(
            pathname.startsWith(`${basePath}/checkout`)
          )}
        >
          <BottomNavItemContent
            icon={<ShoppingBag className="h-4 w-4" />}
            label={cartCount > 0 ? `Cart (${cartCount})` : "Cart"}
            active={pathname.startsWith(`${basePath}/checkout`)}
          />
        </Link>
        <Link href="/" className={bottomNavItemClasses(false)}>
          <BottomNavItemContent
            icon={<Home className="h-4 w-4" />}
            label="Directory"
            active={false}
          />
        </Link>
      </BottomNav>
    </div>
  );
}
