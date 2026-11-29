import { Link } from "react-router";
import { Check } from "lucide-react";
import { Badge, PageHeader } from "@niwa/ui/components";
import { brandThemes } from "@niwa/ui/tokens";
import DesignTokensMeta from "../meta";
import { DocSection } from "../_components/doc-blocks";
import { appAdoption, designSystemChangelog, uiLayers } from "../_data/adoption";
import { componentDocs } from "../_data/component-registry";
import { DOCS_BASE } from "../_data/navigation";

export default function AdoptionPage() {
  const apps = appAdoption.map((a) => a.app);

  return (
    <div className="space-y-10">
      <DesignTokensMeta section="Adoption" />
      <PageHeader
        kicker="Getting started"
        title="Adoption"
        description="Which Niwa apps consume which @niwa/ui layers and components, based on a codebase audit."
      />

      <DocSection title="Apps × layers">
        <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">App</th>
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Archetype</th>
                {uiLayers.map((layer) => (
                  <th key={layer} className="px-4 py-3 text-center font-mono font-semibold normal-case tracking-normal">
                    {layer}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {appAdoption.map((row) => (
                <tr key={row.app}>
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-medium text-foreground">{row.app}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: brandThemes[row.brand].swatchHex }}
                      />
                      {brandThemes[row.brand].accentName}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{row.archetype}</td>
                  {uiLayers.map((layer) => (
                    <td key={layer} className="px-4 py-3 text-center">
                      {row.layers.includes(layer) ? (
                        <Check className="mx-auto h-4 w-4 text-success" aria-label="Uses" />
                      ) : (
                        <span className="text-muted-foreground" aria-label="Not used">
                          —
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        title="Components × apps"
        description="Imports from @niwa/ui/components. Apps using the Radix counterparts in @niwa/ui/primitives are noted on each component page."
      >
        <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Component</th>
                {apps.map((app) => (
                  <th key={app} className="px-3 py-3 text-center font-mono font-semibold normal-case tracking-normal">
                    {app}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {componentDocs.map((doc) => (
                <tr key={doc.slug}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link
                      to={`${DOCS_BASE}/components/${doc.slug}`}
                      className="font-medium text-foreground hover:text-primary"
                    >
                      {doc.name}
                    </Link>
                  </td>
                  {apps.map((app) => (
                    <td key={app} className="px-3 py-3 text-center">
                      {doc.apps.includes(app) ? (
                        <Check className="mx-auto h-4 w-4 text-success" aria-label={`Used in ${app}`} />
                      ) : (
                        <span className="text-muted-foreground/60" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection title="Changelog">
        <ol className="space-y-4">
          {designSystemChangelog.map((entry) => (
            <li key={entry.title} className="space-y-2 rounded-[var(--radius-xl)] border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-base font-medium text-foreground">{entry.title}</h3>
                <Badge variant={entry.kind === "breaking" ? "danger" : "success"} mono>
                  {entry.kind}
                </Badge>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {entry.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </DocSection>
    </div>
  );
}
