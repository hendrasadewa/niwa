"use client";

import Link from "next/link";
import { PenLine, Rss } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import { AppHeader } from "@niwa/ui/templates";
import { useAuth } from "@/providers/auth-provider";

interface SiteHeaderProps {
  siteName?: string;
}

export function SiteHeader({ siteName = "Hendra Sadewa" }: SiteHeaderProps) {
  const { isAdmin } = useAuth();

  return (
    <AppHeader
      maxWidth="3xl"
      brand={
        <Link
          href="/"
          className="font-serif text-lg font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
        >
          {siteName}
        </Link>
      }
      actions={
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/feed.xml"
            title="RSS Feed"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
          >
            <Rss className="h-4 w-4" />
            <span className="hidden sm:inline">RSS</span>
          </Link>

          {isAdmin && (
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Studio</span>
            </Link>
          )}

          <ColorSchemeToggle />
        </nav>
      }
    />
  );
}
