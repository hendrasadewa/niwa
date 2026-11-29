"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  LayoutDashboard,
  Library,
  Shield,
  Users,
} from "lucide-react";
import { Badge } from "@niwa/ui/primitives";
import {
  BackLink,
  SidebarNavItem,
  SidebarShell,
} from "@niwa/ui/templates";
import { AppShell } from "@/components/layout/app-shell";

const ADMIN_NAV_ITEMS = [
  {
    href: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/users",
    label: "Users & Roles",
    icon: Users,
    exact: false,
  },
  {
    href: "/libraries",
    label: "My Libraries",
    icon: Library,
    exact: false,
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AppShell requireAdmin>
      <SidebarShell
        mobileMode="rail"
        topBar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-primary-soft text-primary-soft-foreground shadow-[var(--shadow-card)]">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground">
                    Platform Admin
                  </h1>
                  <Badge variant="secondary" className="text-[11px]">
                    RBAC: Admin
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Manage Niwa Pustaka user roles. Books, bookshelves, and
                  invites are managed per-library by each library&apos;s owner.
                </p>
              </div>
            </div>

            <BackLink asChild>
              <Link href="/">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Member View
              </Link>
            </BackLink>
          </div>
        }
        sidebar={
          <>
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

              return (
                <SidebarNavItem
                  key={item.href}
                  active={isActive}
                  asChild
                  className="w-auto lg:w-full"
                >
                  <Link href={item.href}>
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </SidebarNavItem>
              );
            })}
          </>
        }
      >
        {children}
      </SidebarShell>
    </AppShell>
  );
}
