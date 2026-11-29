import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ReceiptText,
  Tag,
  UserCheck,
} from "lucide-react";

export function CapabilitiesBento() {
  return (
    <section id="features" className="scroll-mt-24 space-y-6">
      <div className="max-w-2xl space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Core Capabilities
        </p>
        <h2 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Built for how independent sellers actually sell.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          From daily ready-stock drops to limited pre-order batches with DP &amp;
          Pelunasan — every workflow stays calm, fast, and under your own brand.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        {/* Pillar 1: Ready Stock + Pre-Order Batches (Wide) */}
        <div className="flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:col-span-7">
          <div className="space-y-2">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              <CalendarClock className="h-4 w-4" />
            </div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Ready Stock &amp; Pre-Order Batches
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sell in-stock items in a clean cart alongside quota-bound PO
              batches with configurable DP (down payment) and Pelunasan
              (settlement) stages.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-border/80 bg-background p-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground">Ready Stock</span>
                <span className="rounded bg-success-soft px-1.5 py-0.5 text-[10px] font-medium text-success-foreground">
                  In Stock
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-foreground">
                Matcha Ceremonial Tin 30g
              </p>
              <p className="mt-0.5 font-mono text-xs text-primary">
                Rp 145.000
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-primary/25 bg-primary-soft/25 p-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground">PO Batch #03</span>
                <span className="font-mono text-[10px] text-primary">
                  18 / 25 slots
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-foreground">
                DP 50% · Rp 75.000
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div className="h-full w-[72%] rounded-full bg-primary" />
              </div>
            </div>
          </div>
        </div>

        {/* Pillar 2: Zero-Signup Guest Checkout */}
        <div className="flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:col-span-5">
          <div className="space-y-2">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              <UserCheck className="h-4 w-4" />
            </div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Zero-Signup Guest Checkout
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Buyers never hit a login wall. They enter name &amp; WhatsApp,
              upload transfer proof, and get a permanent tracking URL.
            </p>
          </div>

          <div className="mt-6 space-y-2 rounded-[var(--radius-md)] border border-border/80 bg-background p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                Transfer Proof Uploaded
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                BCA · QRIS
              </span>
            </div>
            <div className="flex items-center justify-between rounded bg-surface-muted px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
              <span className="truncate">/store/senja/order/trk_9x2a</span>
              <ReceiptText className="ml-2 h-3.5 w-3.5 shrink-0 text-primary" />
            </div>
          </div>
        </div>

        {/* Pillar 3: Vouchers & Item Promos */}
        <div className="flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:col-span-5">
          <div className="space-y-2">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              <Tag className="h-4 w-4" />
            </div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Vouchers &amp; Item Promos
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Run store-wide voucher codes, minimum-spend discounts, or
              time-boxed item promos with automatic checkout validation.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-border/80 bg-background p-3.5">
            <span className="rounded-md border border-dashed border-primary/50 bg-primary-soft/50 px-2.5 py-1 font-mono text-xs font-semibold text-primary-soft-foreground">
              GAJIAN20
            </span>
            <div className="text-xs">
              <p className="font-medium text-foreground">20% off min. Rp 150k</p>
              <p className="text-[11px] text-muted-foreground">
                Auto-calculated at checkout
              </p>
            </div>
          </div>
        </div>

        {/* Pillar 4: COGS & Margin Dashboard (Wide) */}
        <div className="flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:col-span-7">
          <div className="space-y-2">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              <BarChart3 className="h-4 w-4" />
            </div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Historical Price, COGS &amp; Margin Tracking
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Know your real profit per batch — not just gross revenue. Toko
              snapshots unit price and COGS on every order so price updates
              never corrupt past reports.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-[var(--radius-md)] border border-border/80 bg-background p-3">
              <p className="text-[11px] text-muted-foreground">Gross Sales</p>
              <p className="mt-1 font-mono text-sm font-semibold text-foreground sm:text-base">
                Rp 12,4 jt
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-border/80 bg-background p-3">
              <p className="text-[11px] text-muted-foreground">Total COGS</p>
              <p className="mt-1 font-mono text-sm font-semibold text-foreground sm:text-base">
                Rp 7,1 jt
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-success-border bg-success-soft/60 p-3">
              <p className="text-[11px] text-success-foreground">Net Margin</p>
              <p className="mt-1 font-mono text-sm font-semibold text-success-foreground sm:text-base">
                42.7%
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
