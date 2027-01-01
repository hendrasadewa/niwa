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
  ShoppingBag,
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
import {
  AppHeader,
  AppShell,
  AuthGateCard,
  BrandLockup,
  PillNav,
  PillNavItem,
} from "@niwa/ui/templates";
import { CreateStoreOnboarding } from "@/components/admin/create-store-onboarding";
import { useAuth } from "@/providers/auth-provider";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", mobileLabel: "Home", icon: BarChart3 },
  {
    href: "/admin/pos",
    label: "POS",
    mobileLabel: "POS",
    icon: ShoppingBag,
  },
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

  React.useEffect(() => {
    document.documentElement.setAttribute("data-motion", "standard");
    return () => {
      document.documentElement.removeAttribute("data-motion");
    };
  }, []);

  if (isLoading) {
    return (
      <div data-motion="standard">
        <FullPageLoader label="Verifying your Niwa session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div data-motion="standard">
        <AuthGateCard
          fullScreen
          icon={<Store className="h-5 w-5" />}
          title="Seller Admin Console"
          description="Sign in with your Niwa account to manage your Toko storefront, products, pre-order batches, and payment verification queue."
          actions={
            <>
              <Button onClick={() => loginWithSso()}>
                <LogIn className="mr-2 h-4 w-4" />
                Sign in with Niwa Account
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/">Back to Store Directory</Link>
              </Button>
            </>
          }
        />
      </div>
    );
  }

  return (
    <AppShell
      data-motion="standard"
      maxWidth="7xl"
      header={
        <AppHeader
          maxWidth="7xl"
          brand={
            <div className="flex items-center gap-3">
              <Link href="/" className="group">
                <BrandLockup
                  icon={<Store className="h-4 w-4" />}
                  title="Toko"
                  subtitle="Seller Console"
                />
              </Link>

              {ownedStores.length > 0 && activeStore && (
                <div className="hidden pl-2 sm:block">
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
          }
          actions={
            <>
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
            </>
          }
          subNavClassName="hidden md:block"
          subNav={
            <PillNav label="Seller Admin">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <PillNavItem key={item.href} active={active} size="sm" asChild>
                    <Link href={item.href}>
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </Link>
                  </PillNavItem>
                );
              })}
            </PillNav>
          }
        />
      }
      bottomNav={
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
      }
    >
      {!activeStore ? <CreateStoreOnboarding /> : children}
    </AppShell>
  );
}
