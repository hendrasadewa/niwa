import Link from "next/link";
import {
  ArrowRight,
  Check,
  Minus,
  Send,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Button } from "@niwa/ui/primitives";

const STEPS = [
  {
    number: "01",
    icon: Store,
    title: "Launch your microsite",
    description:
      "Pick your store slug, upload your banner and logo, add ready-stock items or quota-bound PO batches, and set your BCA / QRIS details.",
  },
  {
    number: "02",
    icon: Send,
    title: "Share one link on IG & WA",
    description:
      "Put your calm storefront link in your Instagram bio or WhatsApp Story. Buyers browse, apply vouchers, and check out as guests — no app install.",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Verify proof & fulfill calmly",
    description:
      "Review uploaded DP or full transfer receipts in Seller Admin, update order status, and watch your real COGS & net margin update automatically.",
  },
];

const COMPARISON_COLUMNS = [
  {
    name: "Manual WhatsApp Chats",
    subtitle: "Recapping orders in DMs & spreadsheets",
    highlighted: false,
    points: [
      { ok: false, text: "Copy-pasting order forms & prices repeatedly" },
      { ok: false, text: "Easy to oversell limited PO batch quotas" },
      { ok: false, text: "Hunting through chat history for transfer proofs" },
      { ok: false, text: "Manual Excel calculation for DP & Pelunasan" },
    ],
  },
  {
    name: "Heavy Marketplaces",
    subtitle: "High fees & noisy competitor ads",
    highlighted: false,
    points: [
      { ok: false, text: "6–12% admin & mandatory promo commissions" },
      { ok: false, text: "Competitor listings shown on your product page" },
      { ok: false, text: "Buyers forced to log in or install an app" },
      { ok: false, text: "Rigid payout delays & poor PO batch workflows" },
    ],
  },
  {
    name: "Toko Microsites",
    subtitle: "Calm, independent social commerce",
    highlighted: true,
    points: [
      { ok: true, text: "0% marketplace commission — direct transfer & QRIS" },
      { ok: true, text: "Your own distraction-free branded storefront link" },
      { ok: true, text: "Zero-signup guest checkout & live tracking URL" },
      { ok: true, text: "Built-in PO quotas, DP + Pelunasan & COGS margin log" },
    ],
  },
];

export function HowItWorksAndComparison() {
  return (
    <div className="space-y-16">
      {/* 3-Step Flow */}
      <section id="how-it-works" className="scroll-mt-24 space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            How It Works
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            From IG Story to verified order in three calm steps.
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative flex flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-primary/75">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-medium text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Comparison Strip */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            Why Social Sellers Switch
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            Keep the personal touch, drop the operational chaos.
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {COMPARISON_COLUMNS.map((col) => (
            <div
              key={col.name}
              className={
                col.highlighted
                  ? "rounded-[var(--radius-xl)] border border-primary/40 bg-primary-soft/30 p-6 shadow-[var(--shadow-card)]"
                  : "rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-foreground">
                  {col.name}
                </h3>
                {col.highlighted && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    Recommended
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {col.subtitle}
              </p>

              <ul className="mt-5 space-y-3 border-t border-border/70 pt-5 text-sm">
                {col.points.map((point) => (
                  <li key={point.text} className="flex items-start gap-2.5">
                    {point.ok ? (
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-foreground">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted-foreground">
                        <Minus className="h-3 w-3" />
                      </span>
                    )}
                    <span
                      className={
                        point.ok
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }
                    >
                      {point.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Closing Seller CTA Banner */}
      <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-primary/30 bg-primary-soft/45 p-8 shadow-[var(--shadow-card)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Start Selling Today
            </p>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              Ready to give your drops a calmer home?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sign in with your Niwa account, configure your storefront in a few
              minutes, and share your link on Instagram &amp; WhatsApp right
              away.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" asChild className="gap-1.5">
              <Link href="/admin">
                Open Your Store
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#storefronts">Browse Storefronts</a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
