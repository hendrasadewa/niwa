"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import { AppHeader } from "@niwa/ui/templates";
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

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <>
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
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
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs sm:text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        Blog
        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
      </a>
    </>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <AppHeader
      maxWidth="4xl"
      brand={
        <Link
          href="/"
          className="group flex items-baseline gap-2.5 whitespace-nowrap rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="font-serif text-lg font-medium tracking-[-0.015em] text-foreground transition-colors group-hover:text-primary">
            {SITE_PROFILE.name}
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:inline">
            / {SITE_PROFILE.monogram}
          </span>
        </Link>
      }
      actions={
        <div className="flex items-center gap-2">
          <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
            <NavLinks pathname={pathname} />
          </nav>

          {isClient ? (
            <ColorSchemeToggle variant="icon" />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 rounded-full border border-border bg-surface"
            />
          )}
        </div>
      }
      subNavClassName="sm:hidden"
      subNav={
        <nav aria-label="Primary" className="flex items-center gap-1">
          <NavLinks pathname={pathname} />
        </nav>
      }
    />
  );
}
