import { ArrowUpRight } from "lucide-react";
import { Badge, Card } from "@niwa/ui/components";
import { NIWA_APPS, type GrowthStage } from "@/content/site";

function stageBadgeVariant(stage: GrowthStage) {
  switch (stage) {
    case "Evergreen":
      return "primary" as const;
    case "Growing":
      return "info" as const;
    case "Seedling":
      return "neutral" as const;
  }
}

export function EcosystemGrid() {
  return (
    <section id="ecosystem" className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          The Niwa Ecosystem
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
            Products Growing in the Garden
          </h2>
          <p className="font-mono text-xs text-muted-foreground">
            5 active apps · *.hendrasadewa.com
          </p>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          <span className="font-serif italic text-foreground">Niwa</span> (庭)
          means garden. Each product solves a real, focused problem while
          sharing one botanical design system and a single Passkey identity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {NIWA_APPS.map((app, index) => {
          const isWide = index === NIWA_APPS.length - 1 && NIWA_APPS.length % 2 === 1;
          return (
            <div
              key={app.slug}
              data-brand={app.brand}
              className={isWide ? "sm:col-span-2" : undefined}
            >
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-[var(--radius-2xl)]"
              >
                <Card
                  className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[var(--shadow-elevated)]"
                  contentClassName="flex h-full flex-col justify-between gap-4 p-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="primary" dot>
                          {app.category}
                        </Badge>
                        <Badge variant={stageBadgeVariant(app.stage)}>
                          {app.stage}
                        </Badge>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-serif text-xl font-medium tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
                        {app.name}
                      </h3>
                      <p className="text-xs font-medium text-foreground/80">
                        {app.tagline}
                      </p>
                    </div>

                    <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                      {app.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                    <span className="font-mono">{app.domain}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-primary-swatch"
                      />
                      <span>{app.pigmentName}</span>
                    </span>
                  </div>
                </Card>
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
