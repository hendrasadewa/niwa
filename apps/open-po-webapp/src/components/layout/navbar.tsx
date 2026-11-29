"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LogIn,
  PackageSearch,
  Receipt,
  ShoppingBag,
  Store,
  User as UserIcon,
} from "lucide-react";
import {
  BottomNav,
  BottomNavItem,
  BottomNavItemContent,
  bottomNavItemClasses,
} from "@niwa/ui/components";
import {
  Badge,
  Button,
  DropdownMenuItem,
} from "@niwa/ui/primitives";
import {
  AppHeader,
  BrandLockup,
  PillNav,
  PillNavItem,
  UserMenu,
} from "@niwa/ui/templates";
import { useAuth } from "@/providers/auth-provider";
import { useCart } from "@/providers/cart-provider";
import { CartDrawer } from "@/components/storefront/cart-drawer";

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, ownedStores, logout } = useAuth();
  const { totalItems, setIsDrawerOpen } = useCart();

  const navItems = [
    {
      href: "/",
      label: "Explore Pre-Orders",
      mobileLabel: "Explore",
      icon: Store,
    },
    {
      href: "/track",
      label: "Track Order",
      mobileLabel: "Track",
      icon: PackageSearch,
    },
    ...(isAuthenticated
      ? [
          {
            href: "/orders",
            label: "My Orders",
            mobileLabel: "Orders",
            icon: Receipt,
          },
          {
            href: "/seller",
            label:
              ownedStores.length > 0 ? "Seller Console" : "Open My Store",
            mobileLabel: ownedStores.length > 0 ? "Seller" : "Store",
            icon: LayoutDashboard,
          },
        ]
      : []),
  ];

  return (
    <>
      <AppHeader
        maxWidth="7xl"
        brand={
          <Link href="/" className="group">
            <BrandLockup
              icon={<ShoppingBag className="h-5 w-5" />}
              title="Open-PO"
              subtitle="UMKM Pre-Order Hub"
            />
          </Link>
        }
        nav={
          <PillNav label="Primary" className="hidden md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <PillNavItem key={item.href} active={isActive} asChild>
                  <Link href={item.href}>
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                </PillNavItem>
              );
            })}
          </PillNav>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDrawerOpen(true)}
              className="relative gap-2"
              aria-label={
                totalItems > 0 ? `Open cart (${totalItems} items)` : "Open cart"
              }
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cart</span>
              {totalItems > 0 && (
                <Badge className="flex h-5 min-w-5 items-center justify-center px-1.5 text-[11px]">
                  {totalItems}
                </Badge>
              )}
            </Button>

            {isAuthenticated && user ? (
              <UserMenu
                name={user.name}
                email={user.email}
                onSignOut={logout}
              >
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer">
                    <UserIcon className="h-4 w-4" />
                    My Profile &amp; Address
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/orders" className="cursor-pointer">
                    <Receipt className="h-4 w-4" />
                    Order History
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/seller" className="cursor-pointer">
                    <LayoutDashboard className="h-4 w-4" />
                    {ownedStores.length > 0
                      ? "Seller Console"
                      : "Create My Store"}
                  </Link>
                </DropdownMenuItem>
              </UserMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex"
                  asChild
                >
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button size="sm" className="hidden sm:inline-flex" asChild>
                  <Link href="/register">Register</Link>
                </Button>
                <Button size="sm" className="gap-1.5 sm:hidden" asChild>
                  <Link href="/login">
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In
                  </Link>
                </Button>
              </div>
            )}
          </>
        }
      />

      <BottomNav label="Open-PO mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={bottomNavItemClasses(isActive)}
            >
              <BottomNavItemContent
                icon={<Icon className="h-5 w-5" />}
                label={item.mobileLabel}
                active={isActive}
              />
            </Link>
          );
        })}
        {!isAuthenticated && (
          <BottomNavItem
            icon={<ShoppingBag className="h-5 w-5" />}
            label="Cart"
            badge={totalItems > 0 ? totalItems : undefined}
            onClick={() => setIsDrawerOpen(true)}
          />
        )}
      </BottomNav>

      <CartDrawer />
    </>
  );
}
