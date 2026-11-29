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
import {
  AppFooter,
  AppHeader,
  AppShell,
  BrandLockup,
} from "@niwa/ui/templates";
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
    <AppShell
      data-brand={themeAttrs.dataBrand}
      style={themeAttrs.style}
      maxWidth="5xl"
      header={
        <AppHeader
          maxWidth="5xl"
          brand={
            <Link href={basePath} className="group min-w-0">
              <BrandLockup
                icon={
                  store.logo_url ? (
                    <img
                      src={store.logo_url}
                      alt={store.name}
                      className="h-9 w-9 rounded-[var(--radius-lg)] object-cover"
                    />
                  ) : (
                    <Store className="h-4 w-4" />
                  )
                }
                title={store.name}
                subtitle={`toko/${store.slug}`}
              />
            </Link>
          }
          actions={
            <>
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
            </>
          }
        />
      }
      footer={
        <AppFooter
          maxWidth="5xl"
          hasBottomNav
          left={store.name}
          right={
            <Link href="/" className="underline hover:text-foreground">
              Powered by Toko · Niwa
            </Link>
          }
        />
      }
      bottomNav={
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
      }
    >
      {children}
    </AppShell>
  );
}
