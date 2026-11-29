import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import { Button } from "@niwa/ui/primitives";
import {
  AppFooter,
  AppHeader,
  AppShell,
  BrandLockup,
} from "@niwa/ui/templates";
import { CapabilitiesBento } from "@/components/landing/capabilities-bento";
import { HeroBento } from "@/components/landing/hero-bento";
import { HowItWorksAndComparison } from "@/components/landing/how-it-works-and-comparison";
import { StoreDirectory } from "@/components/landing/store-directory";
import { getPublicStores } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function TokoHomePage() {
  const stores = await getPublicStores();

  return (
    <AppShell
      maxWidth="6xl"
      mainClassName="space-y-16 py-8 sm:py-12"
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
          nav={
            <nav
              aria-label="Landing page sections"
              className="hidden items-center gap-1 md:flex"
            >
              <a
                href="#storefronts"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                Storefronts
              </a>
              <a
                href="#features"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                How it works
              </a>
            </nav>
          }
          actions={
            <>
              <ColorSchemeToggle variant="icon" />
              <Button size="sm" asChild>
                <Link href="/admin">
                  Seller Admin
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
      <HeroBento featuredStore={stores[0]} storeCount={stores.length} />
      <StoreDirectory stores={stores} />
      <CapabilitiesBento />
      <HowItWorksAndComparison />
    </AppShell>
  );
}
