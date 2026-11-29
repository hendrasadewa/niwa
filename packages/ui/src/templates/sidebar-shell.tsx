"use client";

import { useState, type HTMLAttributes, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "../components/button";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export type SidebarMobileMode = "drawer" | "rail";

export interface SidebarShellProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * - `"drawer"` (default): Full-height sticky desktop left sidebar + sticky mobile topbar with collapsible drawer (e.g. auth-web).
   * - `"rail"`: 12-column responsive split with horizontal scrollable pill rail on mobile and vertical card rail on desktop (e.g. pustaka-web AdminShell).
   */
  mobileMode?: SidebarMobileMode;
  brand?: ReactNode;
  mobileHeaderActions?: ReactNode;
  topBar?: ReactNode;
  sidebar: ReactNode;
  sidebarFooter?: ReactNode;
  maxWidth?: ContainerMaxWidth;
  mainClassName?: string;
  children: ReactNode;
}

export function SidebarShell({
  mobileMode = "drawer",
  brand,
  mobileHeaderActions,
  topBar,
  sidebar,
  sidebarFooter,
  maxWidth = "6xl",
  className,
  mainClassName,
  children,
  ...props
}: SidebarShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (mobileMode === "rail") {
    return (
      <div className={cn("space-y-6", className)} {...props}>
        {topBar && (
          <div className="border-b border-border pb-4">{topBar}</div>
        )}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="flex w-full gap-1 overflow-x-auto rounded-[var(--radius-2xl)] border border-border bg-surface p-2 shadow-[var(--shadow-card)] lg:flex-col">
              {sidebar}
            </div>
            {sidebarFooter && <div className="mt-4">{sidebarFooter}</div>}
          </aside>
          <section className={cn("min-w-0 lg:col-span-9", mainClassName)}>
            {children}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("min-h-screen bg-background text-foreground", className)}
      {...props}
    >
      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="min-w-0">{brand}</div>
        <div className="flex shrink-0 items-center gap-2">
          {mobileHeaderActions}
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={mobileMenuOpen}
            aria-controls="niwa-sidebar-mobile-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Close
              </>
            ) : (
              <>
                <Menu className="h-3.5 w-3.5" aria-hidden="true" />
                Menu
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Mobile collapsible drawer */}
      {mobileMenuOpen && (
        <div
          id="niwa-sidebar-mobile-menu"
          className="space-y-4 border-b border-border bg-surface px-4 py-4 md:hidden"
          onClick={(event) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("a, button[data-close-drawer='true']")) {
              setMobileMenuOpen(false);
            }
          }}
        >
          {sidebar}
          {sidebarFooter && (
            <div className="border-t border-border pt-3">{sidebarFooter}</div>
          )}
        </div>
      )}

      <div
        className={cn(
          "mx-auto flex w-full",
          containerMaxWidthClasses[maxWidth]
        )}
      >
        {/* Desktop sticky sidebar */}
        <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-border md:bg-surface/60 md:px-4 md:py-6">
          <div className="space-y-7 overflow-y-auto">
            {brand && <div className="px-2">{brand}</div>}
            {sidebar}
          </div>
          {sidebarFooter && (
            <div className="border-t border-border pt-4">{sidebarFooter}</div>
          )}
        </aside>

        {/* Main workspace */}
        <main
          className={cn(
            "min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-10",
            mainClassName
          )}
        >
          {topBar && <div className="mb-6">{topBar}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
