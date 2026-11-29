import { Link } from "react-router";
import { ArrowRight, Blocks, Layers, Palette, PieChart } from "lucide-react";
import { Badge, Card } from "@niwa/ui/components";
import { HeroSection } from "@niwa/ui/templates";
import { brandThemes } from "@niwa/ui/tokens";
import DesignTokensMeta from "../meta";
import { CodeSnippet, DocSection } from "../_components/doc-blocks";
import { componentDocs } from "../_data/component-registry";
import { DOCS_BASE, foundationTopics } from "../_data/navigation";
import { useDocsContext } from "../_lib/docs-context";

const sections = [
  {
    to: `${DOCS_BASE}/foundations/color`,
    title: "Foundations",
    description: `${foundationTopics.length} topics: color, typography, spacing, radius, elevation, and motion.`,
    Icon: Palette,
  },
  {
    to: `${DOCS_BASE}/theming`,
    title: "Theming",
    description: "4 brands × 2 schemes and the brand override contract.",
    Icon: Layers,
  },
  {
    to: `${DOCS_BASE}/components/button`,
    title: "Components",
    description: `${componentDocs.length} pages rendering real @niwa/ui components.`,
    Icon: Blocks,
  },
  {
    to: `${DOCS_BASE}/adoption`,
    title: "Adoption",
    description: "Which apps use which layers and components, plus the changelog.",
    Icon: PieChart,
  },
] as const;

export default function OverviewPage() {
  const { brand, resolvedScheme, schemePref } = useDocsContext();
  const activeBrand = brandThemes[brand];

  return (
    <div className="space-y-12">
      <DesignTokensMeta />
      <HeroSection
        variant="editorial"
        kicker="NIWA / DESIGN SYSTEM"
        title="Calm, tactile tokens for every corner of the garden."
        description="@niwa/ui pairs a shared botanical foundation with per-app brand accents: Sage, Terracotta, Waterlily Pink, and Aizome Indigo. Playfair Display carries the headings, Open Sans carries the interface."
        footer={
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
            <span className="rounded-full border border-border bg-surface px-3 py-1">
              brand: {activeBrand.id} ({activeBrand.accentName})
            </span>
            <span className="rounded-full border border-border bg-surface px-3 py-1">
              theme: {resolvedScheme}
              {schemePref === "system" ? " (auto)" : " (pinned)"}
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sections.map(({ to, title, description, Icon }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-[var(--radius-2xl)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Card className="h-full transition-colors group-hover:border-border-strong" contentClassName="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary-soft-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <h2 className="font-serif text-lg font-medium text-foreground">{title}</h2>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <DocSection
        title="Quick start"
        description="Every Niwa frontend imports Tailwind CSS v4 and the shared tokens, then sets its brand on <html>."
      >
        <CodeSnippet
          code={`/* app/globals.css or src/index.css */
@import "tailwindcss";
@import "@niwa/ui/styles/tokens.css";

<!-- Optional per-app accent (omit for Sage) -->
<html data-brand="auth">`}
        />
      </DocSection>

      <DocSection
        title="Token architecture"
        description="Three tiers, one source: packages/ui/src/tokens/tokens.json generates tokens.css and the @niwa/ui/tokens metadata."
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            {
              tier: "Primitive",
              example: "--niwa-sage-600",
              body: "Raw palette values per brand scale, neutrals, and status ramps. Components never consume these directly.",
            },
            {
              tier: "Semantic",
              example: "--primary · bg-primary",
              body: "Purpose-based tokens remapped for dark mode. Brands override only 8 accent tokens.",
            },
            {
              tier: "Component",
              example: ".niwa-switch",
              body: "Local overrides only where a control truly needs them (checkbox and switch sizing).",
            },
          ].map((item) => (
            <div
              key={item.tier}
              className="space-y-2 rounded-[var(--radius-xl)] border border-border bg-surface-muted/50 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{item.tier}</span>
                <Badge variant="neutral" mono>
                  {item.example}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </DocSection>
    </div>
  );
}
