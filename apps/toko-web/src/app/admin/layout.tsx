"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  ExternalLink,
  LogIn,
  LogOut,
  Package,
  Receipt,
  Settings,
  Store,
  Tag,
} from "lucide-react";
import {
  BottomNav,
  BottomNavItemContent,
  bottomNavItemClasses,
  ColorSchemeToggle,
  FullPageLoader,
} from "@niwa/ui/components";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niwa/ui/primitives";
import { cn } from "@niwa/ui/utils";
import { CreateStoreOnboarding } from "@/components/admin/create-store-onboarding";
import { useAuth } from "@/providers/auth-provider";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", mobileLabel: "Home", icon: BarChart3 },
  {
    href: "/admin/orders",
    label: "Orders",
    mobileLabel: "Orders",
    icon: Receipt,
  },
  {
    href: "/admin/products",
    label: "Products",
    mobileLabel: "Products",
    icon: Package,
  },
  {
    href: "/admin/preorders",
    label: "Pre-orders",
    mobileLabel: "Batches",
    icon: CalendarClock,
  },
  {
    href: "/admin/promotions",
    label: "Promos",
    mobileLabel: "Promos",
    icon: Tag,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    mobileLabel: "Settings",
    icon: Settings,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    user,
    ownedStores,
    activeStore,
    setActiveStoreId,
    isAuthenticated,
    isLoading,
    loginWithSso,
    logout,
  } = useAuth();

  if (isLoading) {
    return <FullPageLoader label="Verifying your Niwa session..." />;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="max-w-md space-y-4 rounded-[var(--radius-xl)] border border-border bg-surface p-8 shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-primary-soft text-primary-soft-foreground">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-medium">
            Seller Admin Console
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in with your Niwa account to manage your Toko storefront,
            products, pre-order batches, and payment verification queue.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button onClick={() => loginWithSso()}>
              <LogIn className="mr-2 h-4 w-4" />
              Sign in with Niwa Account
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/">Back to Store Directory</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background pb-20 md:pb-8">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-border bg-primary-soft text-primary-soft-foreground shadow-[var(--shadow-card)]">
                <Store className="h-4 w-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-lg font-medium leading-none">
                  Toko
                </span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Seller Console
                </span>
              </div>
            </Link>

            {ownedStores.length > 0 && activeStore && (
              <div className="hidden sm:block pl-2">
                <Select
                  value={activeStore.id}
                  onValueChange={setActiveStoreId}
                >
                  <SelectTrigger className="h-9 w-[200px] text-xs">
                    <SelectValue placeholder="Select store" />
                  </SelectTrigger>
                  <SelectContent>
                    {ownedStores.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeStore && (
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/store/${activeStore.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                  <span className="hidden sm:inline">View Microsite</span>
                </Link>
              </Button>
            )}
            <ColorSchemeToggle variant="icon" />
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              title={`Sign out (${user?.email ?? ""})`}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <nav
          aria-label="Seller Admin"
          className="hidden md:block border-t border-border/60 bg-surface/60"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-2 sm:px-6 lg:px-8">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                      : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {!activeStore ? <CreateStoreOnboarding /> : children}
      </main>

      <BottomNav label="Seller admin navigation" className="md:hidden">
        {ADMIN_NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={bottomNavItemClasses(active)}
            >
              <BottomNavItemContent
                icon={<Icon className="h-4 w-4" />}
                label={item.mobileLabel}
                active={active}
              />
            </Link>
          );
        })}
      </BottomNav>
    </div>
  );
}
