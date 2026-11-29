import { Badge, PageHeader } from "@niwa/ui/components";
import { brandOverrideContract, brandThemes, type NiwaBrand } from "@niwa/ui/tokens";
import DesignTokensMeta from "../meta";
import { CodeSnippet, DocSection } from "../_components/doc-blocks";

const brandOrder: readonly NiwaBrand[] = ["niwa", "auth", "preorder", "toko"];
const schemes = ["light", "dark"] as const;

export default function ThemingPage() {
  return (
    <div className="space-y-10">
      <DesignTokensMeta section="Theming" />
      <PageHeader
        kicker="Getting started"
        title="Theming"
        description="Four brands share one foundation. Each brand overrides a small, fixed set of accent tokens, and dark mode remaps the semantic layer."
      />

      <DocSection
        title="Brand × scheme matrix"
        description="Each cell is a scoped subtree with its own data-brand and data-theme attributes, so all eight combinations render side by side."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {schemes.flatMap((scheme) =>
            brandOrder.map((id) => {
              const meta = brandThemes[id];
              return (
                <div
                  key={`${id}-${scheme}`}
                  data-theme={scheme}
                  data-brand={meta.dataBrandAttr}
                  className="space-y-3 rounded-[var(--radius-xl)] border border-border bg-background p-4 text-foreground"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {meta.accentName} · {scheme}
                  </div>
                  <div className="space-y-2.5 rounded-[var(--radius-lg)] border border-border bg-surface p-3 shadow-[var(--shadow-card)]">
                    <div className="font-serif text-sm font-medium">Welcome back</div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
                      <div className="h-full w-2/3 rounded-full bg-primary" />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-medium text-primary-soft-foreground">
                        Soft
                      </span>
                      <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-semibold text-primary-foreground">
                        Primary
                      </span>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-danger-border bg-danger-soft px-2 py-1 text-[10px] text-danger-foreground">
                      Danger stays shared
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DocSection>

      <DocSection
        title="Brand override contract"
        description="A brand may override only these tokens (each as a light/dark pair). Everything else is shared."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-[var(--radius-xl)] border border-border bg-surface p-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Overridden per brand
            </h3>
            <div className="flex flex-wrap gap-2">
              {brandOverrideContract.overridden.map((token) => (
                <Badge key={token} variant="primary" mono>
                  {token}
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-3 rounded-[var(--radius-xl)] border border-border bg-surface p-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Shared across brands
            </h3>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-muted-foreground">
              {brandOverrideContract.shared.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div
          role="note"
          className="rounded-[var(--radius-xl)] border border-danger-border bg-danger-soft p-4 text-xs leading-relaxed text-danger-foreground"
        >
          <strong className="font-semibold">Brand accent vs. danger: </strong>
          {brandOverrideContract.dangerDisambiguation}
        </div>
      </DocSection>

      <DocSection title="Applying a brand and color scheme">
        <CodeSnippet
          code={`<!-- Brand: set once per app on <html> (or any subtree for previews) -->
<html data-brand="preorder">

// Color scheme: ColorSchemeToggle persists "niwa:color-scheme" in localStorage
import { ColorSchemeToggle } from "@niwa/ui/components";
<ColorSchemeToggle variant="icon" />

<!-- Scoped previews -->
<div data-theme="dark" data-brand="toko">…</div>`}
        />
        <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Attribute</th>
                <th className="px-4 py-3 font-semibold">Primary (light / dark)</th>
                <th className="px-4 py-3 font-semibold">Apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {brandOrder.map((id) => {
                const meta = brandThemes[id];
                return (
                  <tr key={id}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                      {meta.label} ({meta.accentName})
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                      {meta.dataBrandAttr ? `data-brand="${meta.dataBrandAttr}"` : "(default)"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono tabular-nums text-muted-foreground">
                      {meta.primaryLight} / {meta.primaryDark}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{meta.apps.join(", ")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DocSection>
    </div>
  );
}
