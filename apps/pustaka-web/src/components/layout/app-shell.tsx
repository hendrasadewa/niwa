"use client";

import * as React from "react";
import {
  AppFooter,
  AppShell as NiwaAppShell,
} from "@niwa/ui/templates";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Navbar } from "@/components/layout/navbar";

export interface AppShellProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireAdmin?: boolean;
}

export function AppShell({
  children,
  requireAuth = false,
  requireAdmin = false,
}: AppShellProps) {
  const shouldGuard = requireAuth || requireAdmin;

  return (
    <NiwaAppShell
      maxWidth="6xl"
      header={<Navbar />}
      footer={
        <AppFooter maxWidth="6xl" hasBottomNav>
          Pustaka — Household Mini-Library &amp; Reading Tracker
        </AppFooter>
      }
    >
      {shouldGuard ? (
        <AuthGuard requireAdmin={requireAdmin}>{children}</AuthGuard>
      ) : (
        children
      )}
    </NiwaAppShell>
  );
}
