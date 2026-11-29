import Link from "next/link";
import { ArrowRight, ShoppingBag, Sparkles, Store } from "lucide-react";
import { ColorSchemeToggle, EmptyState } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niwa/ui/primitives";
import {
  AppFooter,
  AppHeader,
  AppShell,
  BrandLockup,
  HeroSection,
} from "@niwa/ui/templates";
import { getPublicStores } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function TokoHomePage() {
  const stores = await getPublicStores();

  return (
    <AppShell
      maxWidth="6xl"
      mainClassName="py-10"
      header={
        <AppHeader
          maxWidth="6xl"
          brand={
            <Link href="/" className="group">
              <BrandLockup
                icon={<Store className="h-4 w-4" />}
                title="Toko"
                subtitle="Micro-Ecommerce"
              />
            </Link>
          }
          actions={
            <>
              <ColorSchemeToggle variant="icon" />
              <Button size="sm" asChild>
                <Link href="/admin">
                  Join as Seller
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          }
        />
      }
      footer={
        <AppFooter
          maxWidth="6xl"
          left="Toko — Multi-Tenant Micro-Ecommerce Platform"
          right="Built inside the niwa monorepo"
        />
      }
    >
        <HeroSection
          variant="card"
          className="mb-12"
          kicker={
            <Badge variant="secondary" className="gap-1.5">
              <Sparkles className="h-3 w-3" />
              Zero-friction social commerce
            </Badge>
          }
          title="Calm, mobile-first storefronts for independent makers."
          description="Browse live microsites below with zero buyer sign-up — supporting ready-stock carts, quota-bound pre-order batches with DP + settlement, and shareable order tracking URLs."
          actions={
            <>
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
            </>
          }
        />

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
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="No storefronts available yet"
              description="Start the local Toko API (pnpm dev:toko) or create your first store in Seller Admin."
            />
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
    </AppShell>
  );
}
