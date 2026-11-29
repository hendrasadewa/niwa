import Link from "next/link";
import { ArrowRight, ShoppingBag, Sparkles, Store } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niwa/ui/primitives";
import { getPublicStores } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function TokoHomePage() {
  const stores = await getPublicStores();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-border bg-primary-soft text-primary-soft-foreground shadow-[var(--shadow-card)]">
              <Store className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-lg font-medium leading-none">
                Toko
              </span>
              <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Micro-Ecommerce
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ColorSchemeToggle variant="icon" />
            <Button size="sm" asChild>
              <Link href="/admin">
                Join as Seller
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <section className="mb-12 rounded-[var(--radius-2xl)] border border-border bg-surface p-8 sm:p-10 shadow-[var(--shadow-card)]">
          <div className="max-w-2xl space-y-4">
            <Badge variant="secondary" className="gap-1.5">
              <Sparkles className="h-3 w-3" />
              Zero-friction social commerce
            </Badge>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-[-0.02em] leading-[1.1]">
              Calm, mobile-first storefronts for independent makers.
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Browse live microsites below with zero buyer sign-up — supporting
              ready-stock carts, quota-bound pre-order batches with DP +
              settlement, and shareable order tracking URLs.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/admin">
                  Open Your Store
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
              {stores[0] && (
                <Button variant="outline" asChild>
                  <Link href={`/store/${stores[0].slug}`}>
                    <ShoppingBag className="mr-1.5 h-4 w-4" />
                    Explore {stores[0].name}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Public Store Directory
              </p>
              <h2 className="font-serif text-2xl font-medium mt-1">
                Featured Storefronts
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              {stores.length} active store{stores.length === 1 ? "" : "s"}
            </span>
          </div>

          {stores.length === 0 ? (
            <Card className="rounded-[var(--radius-xl)] border-border bg-surface p-8 text-center">
              <p className="text-sm text-muted-foreground">
                No storefronts available yet. Start the local Toko API (`pnpm
                dev:toko`) or create your first store in Seller Admin.
              </p>
            </Card>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stores.map((store) => (
                <Link
                  key={store.id}
                  href={`/store/${store.slug}`}
                  className="group block"
                >
                  <Card className="h-full overflow-hidden rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)] transition-transform duration-200 group-hover:-translate-y-0.5">
                    <div className="h-32 w-full bg-primary-soft/60 relative overflow-hidden">
                      {store.banner_url ? (
                        <img
                          src={store.banner_url}
                          alt={store.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Store className="h-8 w-8 text-primary-soft-foreground/50" />
                        </div>
                      )}
                    </div>
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="font-serif text-xl font-medium group-hover:text-primary transition-colors">
                          {store.name}
                        </CardTitle>
                        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                      <CardDescription className="line-clamp-2 text-xs">
                        {store.bio || "Independent social-commerce storefront"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        /store/{store.slug}
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <span>Toko — Multi-Tenant Micro-Ecommerce Platform</span>
          <span>Built inside the niwa monorepo</span>
        </div>
      </footer>
    </div>
  );
}
