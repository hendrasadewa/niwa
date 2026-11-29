import Link from "next/link";
import { ArrowRight, Bot, Layers } from "lucide-react";
import { Badge, Card, Divider } from "@niwa/ui/components";
import { AGENT_WORKFLOW, ARCHITECTURE_LAYERS } from "@/content/site";

export function ArchitectureSection() {
  return (
    <section id="architecture" className="space-y-8">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          How the Garden Grows
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
            Niwa Architecture &amp; Agent-Driven Craft
          </h2>
          <Link
            href="/colophon"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
          >
            Full colophon &amp; palette
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Niwa is engineered as a single TypeScript &amp; pnpm monorepo on
          Cloudflare&apos;s edge — structured specifically so both a human
          engineer and AI coding agents can ship cohesive products without
          architectural drift.
        </p>
      </div>

      {/* Part 1: System Architecture */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>System Architecture</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {ARCHITECTURE_LAYERS.map((layer) => (
            <Card key={layer.kicker} contentClassName="flex h-full flex-col justify-between gap-4 p-5">
              <div className="space-y-2">
                <Badge variant="neutral" mono>
                  {layer.kicker}
                </Badge>
                <h3 className="font-serif text-lg font-medium tracking-[-0.01em] text-foreground">
                  {layer.title}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {layer.summary}
                </p>
              </div>
              <ul className="space-y-1.5 border-t border-border/70 pt-3 text-[11px] leading-relaxed text-muted-foreground">
                {layer.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>

      <Divider label="Human + Agent Workflow" />

      {/* Part 2: How Agents Develop Niwa */}
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
            How AI Agents Build the Niwa Ecosystem
          </span>
        }
        description="Rather than treating agents as one-off code generators, the monorepo encodes explicit conventions, reusable skills, and type-safe guardrails."
        contentClassName="p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {AGENT_WORKFLOW.map((practice) => (
            <div
              key={practice.step}
              className="space-y-2 rounded-[var(--radius-lg)] border border-border/80 bg-surface-muted/45 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-primary">
                  STEP {practice.step}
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
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
