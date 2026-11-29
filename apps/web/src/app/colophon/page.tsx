import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Badge, Card, Divider, PageHeader } from "@niwa/ui/components";
import {
  AGENT_WORKFLOW,
  ARCHITECTURE_LAYERS,
  COLOPHON_PALETTE,
} from "@/content/site";

export const metadata: Metadata = {
  title: "Colophon",
  description:
    "How hendrasadewa.com and the Niwa ecosystem are designed, architected, and built with @niwa/ui, Cloudflare Workers, and AI coding agents.",
};

export default function ColophonPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16 space-y-12">
      <PageHeader
        kicker="Colophon"
        title="Craft, Palette & Architecture"
        description="The design tokens, typography, edge architecture, and agent-assisted engineering conventions that power hendrasadewa.com and the Niwa monorepo."
        actions={
          <a
            href="https://labs.hendrasadewa.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            Token showcase on Labs
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          </a>
        }
      />

      {/* Botanical Palette */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-foreground">
            Botanical Palette
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Defined once in{" "}
            <span className="font-mono text-foreground">
              @niwa/ui/styles/tokens.css
            </span>
            . Every app inherits warm paper and botanical charcoal neutrals
            while scoping its own craft pigment via{" "}
            <span className="font-mono text-foreground">data-brand</span>.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {COLOPHON_PALETTE.map((swatch) => (
            <Card key={swatch.name} contentClassName="flex items-center gap-3.5 p-4">
              <div
                aria-hidden="true"
                className="h-11 w-11 shrink-0 rounded-[var(--radius-md)] border border-border shadow-[var(--shadow-inset)]"
                style={{ backgroundColor: `var(${swatch.tokenVar})` }}
              />
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {swatch.name}
                  </p>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {swatch.hex}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {swatch.role}
                </p>
                <p className="font-mono text-[10px] text-muted-foreground/80">
                  {swatch.tokenVar}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Divider />

      {/* Typography */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-medium text-foreground">
          Typography
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card contentClassName="space-y-2 p-5">
            <Badge variant="neutral" mono>
              --font-serif
            </Badge>
            <p className="font-serif text-2xl text-foreground">
              Playfair Display
            </p>
            <p className="text-xs text-muted-foreground">
              Editorial headings, page titles, and quiet serif accents.
            </p>
          </Card>
          <Card contentClassName="space-y-2 p-5">
            <Badge variant="neutral" mono>
              --font-sans
            </Badge>
            <p className="font-sans text-xl font-medium text-foreground">
              Open Sans
            </p>
            <p className="text-xs text-muted-foreground">
              Clear, legible body copy, navigation, and interface controls.
            </p>
          </Card>
          <Card contentClassName="space-y-2 p-5">
            <Badge variant="neutral" mono>
              --font-mono
            </Badge>
            <p className="font-mono text-lg font-medium text-foreground">
              JetBrains Mono
            </p>
            <p className="text-xs text-muted-foreground">
              Subdomains, dates, CSS tokens, and technical metadata.
            </p>
          </Card>
        </div>
      </section>

      <Divider />

      {/* Architecture */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-foreground">
            Monorepo Architecture
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            One TypeScript &amp; pnpm workspace targeting Cloudflare Workers,
            D1, R2, and Static Assets.
          </p>
        </div>
        <div className="space-y-3">
          {ARCHITECTURE_LAYERS.map((layer) => (
            <Card
              key={layer.kicker}
              title={layer.title}
              description={layer.summary}
              actions={
                <Badge variant="neutral" mono>
                  {layer.kicker}
                </Badge>
              }
              contentClassName="p-5"
            >
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {layer.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <Divider />

      {/* Agentic Engineering */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-foreground">
            Agent-Assisted Development
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Niwa is designed to be legible to AI coding agents from the ground
            up so adding a new app or endpoint follows the exact same craft.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {AGENT_WORKFLOW.map((practice) => (
            <Card key={practice.step} contentClassName="space-y-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-primary">
                  {practice.step}
                </span>
                <Badge variant="primary" mono>
                  {practice.artifact}
                </Badge>
              </div>
              <h3 className="font-serif text-base font-medium text-foreground">
                {practice.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {practice.description}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
