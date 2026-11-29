"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Landmark,
  QrCode,
  Search,
  Store,
  X,
} from "lucide-react";
import { EmptyState } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@niwa/ui/primitives";
import type { StoreDto } from "@niwa/toko-validators";

interface StoreDirectoryProps {
  stores: StoreDto[];
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "TK";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ""}${words[1]![0] ?? ""}`.toUpperCase();
}

export function StoreDirectory({ stores }: StoreDirectoryProps) {
  const [query, setQuery] = React.useState("");

  const filteredStores = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stores;
    return stores.filter(
      (store) =>
        store.name.toLowerCase().includes(q) ||
        store.slug.toLowerCase().includes(q) ||
        (store.bio || "").toLowerCase().includes(q)
    );
  }, [stores, query]);

  return (
    <section id="storefronts" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            Public Store Directory
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            Featured Storefronts
          </h2>
          <p className="text-sm text-muted-foreground">
            Browse live independent shops — open any microsite and check out as
            a guest in seconds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {stores.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stores..."
                aria-label="Search storefronts"
                className="bg-surface pl-9 pr-8 text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
          <Badge variant="secondary" className="shrink-0 font-mono text-xs">
            {filteredStores.length}
            {query ? ` / ${stores.length}` : ""} active
          </Badge>
        </div>
      </div>

      {stores.length === 0 ? (
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="No storefronts available yet"
          description="Create your first microsite in Seller Admin to appear in the public directory."
          action={
            <Button asChild size="sm">
              <Link href="/admin">
                Open Seller Admin
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
      ) : filteredStores.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={`No stores match "${query}"`}
          description="Try a different brand name or clear the search filter."
          action={
            <Button variant="outline" size="sm" onClick={() => setQuery("")}>
              Clear filter
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStores.map((store) => {
            const hasQris = Boolean(store.payment_instructions?.qris_url);
            const bankCount =
              store.payment_instructions?.bank_accounts?.length ?? 0;
            const socialCount = store.social_links?.length ?? 0;

            return (
              <Link
                key={store.id}
                href={`/store/${store.slug}`}
                className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[var(--radius-xl)]"
              >
                <Card className="flex h-full flex-col overflow-hidden rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-[var(--shadow-elevated)] motion-reduce:transform-none">
                  {/* Banner */}
                  <div className="relative h-36 w-full overflow-hidden bg-primary-soft/60">
                    {store.banner_url ? (
                      <img
                        src={store.banner_url}
                        alt={`${store.name} banner`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-soft/90 via-primary-soft/45 to-surface-muted">
                        <Store className="h-9 w-9 text-primary-soft-foreground/40" />
                      </div>
                    )}

                    {/* Subtle store logo avatar */}
                    <div className="absolute bottom-3 left-4 flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border-2 border-surface bg-surface shadow-sm">
                      {store.logo_url ? (
                        <img
                          src={store.logo_url}
                          alt={`${store.name} logo`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-serif text-xs font-semibold text-primary">
                          {getInitials(store.name)}
                        </span>
                      )}
                    </div>
                  </div>

                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="font-serif text-xl font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                        {store.name}
                      </CardTitle>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transform-none" />
                    </div>
                    <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                      {store.bio ||
                        "Independent social-commerce storefront with guest checkout & order tracking."}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      /store/{store.slug}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {hasQris && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <QrCode className="h-2.5 w-2.5" />
                          QRIS
                        </span>
                      )}
                      {bankCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <Landmark className="h-2.5 w-2.5" />
                          {bankCount} Bank{bankCount > 1 ? "s" : ""}
                        </span>
                      )}
                      {!hasQris && bankCount === 0 && socialCount > 0 && (
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {socialCount} link{socialCount > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
