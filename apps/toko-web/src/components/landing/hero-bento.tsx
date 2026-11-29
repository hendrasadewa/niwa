import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Link2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
} from "lucide-react";
import { Badge, Button } from "@niwa/ui/primitives";
import type { StoreDto } from "@niwa/toko-validators";

interface HeroBentoProps {
  featuredStore?: StoreDto;
  storeCount: number;
}

export function HeroBento({ featuredStore, storeCount }: HeroBentoProps) {
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-10">
      {/* Subtle Aizome Indigo atmospheric wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-soft/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-primary-soft/45 blur-3xl"
      />

      <div className="relative grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left: Editorial copy & dual-audience CTAs */}
        <div className="space-y-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="gap-1.5 bg-primary-soft px-3 py-1 text-xs font-medium text-primary-soft-foreground"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Zero-friction social commerce
            </Badge>
            {storeCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                {storeCount} live storefront{storeCount === 1 ? "" : "s"}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <h1 className="font-serif text-3xl font-medium leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.85rem]">
              Calm storefronts for{" "}
              <span className="italic text-primary underline decoration-primary/30 underline-offset-8">
                social-first makers.
              </span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Turn messy IG &amp; WhatsApp order recaps into a serene branded
              microsite. Run ready-stock carts and quota-bound PO batches with
              DP + Pelunasan, manual QRIS/transfer proof, and zero-signup guest
              checkout.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button size="lg" asChild className="gap-1.5">
              <Link href="/admin">
                Open Your Store
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {featuredStore ? (
              <Button size="lg" variant="outline" asChild className="gap-1.5">
                <Link href={`/store/${featuredStore.slug}`}>
                  <ShoppingBag className="h-4 w-4" />
                  Explore {featuredStore.name}
                </Link>
              </Button>
            ) : (
              <Button size="lg" variant="outline" asChild className="gap-1.5">
                <a href="#storefronts">
                  <Store className="h-4 w-4" />
                  Browse Storefronts
                </a>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/70 pt-5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
              0% marketplace commission
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              No buyer account needed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-primary" />
              One link for IG bio &amp; WA
            </span>
          </div>
        </div>

        {/* Right: Curated Bento Mosaic Preview */}
        <div className="grid gap-3 sm:grid-cols-12 lg:col-span-6">
          {/* Card 1: Mini Storefront Preview */}
          <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-background/85 p-4 shadow-[var(--shadow-card)] sm:col-span-7">
            <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                  <Store className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-medium text-foreground">
                    Senja Craft Studio
                  </p>
                  <p className="truncate font-mono text-[10px] text-muted-foreground">
                    /store/senja-craft
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-medium text-success-foreground">
                Open
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border/80 bg-surface p-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary-soft-foreground">
                      Ready Stock
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      12 left
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-foreground">
                    Ceramic Pour-Over Dripper
                  </p>
                  <p className="font-mono text-xs font-semibold text-primary">
                    Rp 185.000
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground">
                  + Cart
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Voucher applied:</span>
                <span className="rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  SENJA10 · -10%
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Active Pre-Order Quota Card */}
          <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-primary/25 bg-primary-soft/35 p-4 shadow-[var(--shadow-card)] sm:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary">
                  <Clock className="h-3 w-3" />
                  PO Batch #04
                </span>
                <span className="font-mono text-[10px] font-medium text-primary-soft-foreground">
                  85% full
                </span>
              </div>

              <p className="mt-3 font-serif text-sm font-medium text-foreground">
                Hand-Dyed Linen Tote
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                DP 50% now · Pelunasan on ready
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-mono font-semibold text-foreground">
                  Rp 95.000
                </span>
                <span className="text-[10px] text-muted-foreground">
                  34 / 40 slots
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                <div className="h-full w-[85%] rounded-full bg-primary" />
              </div>
              <p className="text-[10px] text-muted-foreground">
                Auto-locks when quota is full
              </p>
            </div>
          </div>

          {/* Card 3: Guest Order Tracking Pill + Margin Chip */}
          <div className="grid gap-3 sm:col-span-12 sm:grid-cols-12">
            <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-background/85 p-4 shadow-[var(--shadow-card)] sm:col-span-8">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                    #TOKO-8421
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Guest Order Tracking
                  </span>
                </div>
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-medium text-success-foreground">
                  DP Verified
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                <div className="rounded-md bg-success-soft/80 px-2 py-1.5 font-medium text-success-foreground">
                  1. DP Paid
                </div>
                <div className="rounded-md bg-primary-soft px-2 py-1.5 font-medium text-primary-soft-foreground">
                  2. In Production
                </div>
                <div className="rounded-md bg-surface-muted px-2 py-1.5 text-muted-foreground">
                  3. Pelunasan
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-background/85 p-4 shadow-[var(--shadow-card)] sm:col-span-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Net Margin
                </span>
                <TrendingUp className="h-3.5 w-3.5 text-success" />
              </div>
              <div className="mt-2">
                <p className="font-serif text-2xl font-medium text-foreground">
                  42.7%
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Live COGS &amp; profit log
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
