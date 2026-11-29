"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import { cn } from "@niwa/ui/utils";
import { SITE_PROFILE } from "@/content/site";

const emptySubscribe = () => () => {};

const NAV_ITEMS = [
  { href: "/about", label: "About" },
  { href: "/now", label: "Now" },
  { href: "/releases", label: "Releases" },
  { href: "/colophon", label: "Colophon" },
] as const;

const BLOG_URL =
  process.env.NEXT_PUBLIC_BLOG_SITE_URL?.replace(/\/+$/, "") ||
  "https://blog.hendrasadewa.com";

export function SiteHeader() {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-6">
        <Link
          href="/"
          className="group flex items-baseline gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring rounded-sm"
        >
          <span className="font-serif text-lg font-medium tracking-[-0.015em] text-foreground transition-colors group-hover:text-primary">
            {SITE_PROFILE.name}
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:inline">
            / {SITE_PROFILE.monogram}
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    active
                      ? "bg-primary-soft font-medium text-primary-soft-foreground"
                      : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              href={BLOG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs sm:text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              Blog
              <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
            </a>
          </nav>

          {isClient ? (
            <ColorSchemeToggle variant="icon" className="ml-1" />
          ) : (
            <span
              aria-hidden="true"
              className="ml-1 inline-flex h-9 w-9 rounded-full border border-border bg-surface"
            />
          )}
        </div>
      </div>
    </header>
  );
}
