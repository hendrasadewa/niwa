import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { Badge, EmptyState, PageHeader } from "@niwa/ui/components";
import DesignTokensMeta from "../meta";
import { CodeSnippet, DocSection, PreviewSurface } from "../_components/doc-blocks";
import { componentDocs, findComponentDoc } from "../_data/component-registry";
import { DOCS_BASE } from "../_data/navigation";

export default function ComponentDocPage() {
  const { slug } = useParams();
  const doc = findComponentDoc(slug);

  if (!doc) {
    return (
      <EmptyState
        title="Component not found"
        description="This component page does not exist. Pick one from the sidebar."
        action={
          <Link
            to={`${DOCS_BASE}/components/button`}
            className="text-sm font-medium text-primary underline underline-offset-2"
          >
            Go to Button
          </Link>
        }
      />
    );
  }

  const index = componentDocs.indexOf(doc);
  const prev = componentDocs[index - 1];
  const next = componentDocs[index + 1];
  const { Preview } = doc;

  return (
    <div className="space-y-10">
      <DesignTokensMeta section={doc.name} />
      <PageHeader
        kicker={doc.group === "patterns" ? "Patterns" : "Components"}
        title={doc.name}
        description={doc.purpose}
      />

      <CodeSnippet
        code={`import { ${doc.exports.join(", ")} } from "@niwa/ui/${doc.group}";`}
      />

      <DocSection title="Preview" description="Live @niwa/ui components. Switch brand and theme from the top bar.">
        <PreviewSurface>
          <Preview />
        </PreviewSurface>
      </DocSection>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-[var(--radius-xl)] border border-border bg-surface p-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-success-foreground">
            When to use
          </h2>
          <ul className="space-y-2">
            {doc.whenToUse.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3 rounded-[var(--radius-xl)] border border-border bg-surface p-5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-danger-foreground">
            When not to use
          </h2>
          <ul className="space-y-2">
            {doc.whenNotToUse.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-foreground">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <DocSection title="States covered">
        <div className="flex flex-wrap gap-2">
          {doc.states.map((state) => (
            <Badge key={state} variant="neutral" mono>
              {state}
            </Badge>
          ))}
        </div>
      </DocSection>

      <DocSection title="Props">
        <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Prop</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Default</th>
                <th className="px-4 py-3 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {doc.props.map((prop) => (
                <tr key={`${prop.name}-${prop.type}`}>
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-medium text-foreground">
                    {prop.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{prop.type}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                    {prop.default ?? "—"}
                  </td>
                  <td className="min-w-48 px-4 py-3 text-muted-foreground">{prop.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection title="Accessibility">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {doc.a11yNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </DocSection>

      <DocSection title="Apps using it" description="Imports from @niwa/ui/components.">
        <div className="flex flex-wrap gap-2">
          {doc.apps.map((app) => (
            <Badge key={app} variant="primary" mono>
              {app}
            </Badge>
          ))}
        </div>
        {doc.primitiveCounterpart && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Primitive counterpart: </span>
            {doc.primitiveCounterpart}
          </p>
        )}
      </DocSection>

      <nav aria-label="Component pagination" className="flex items-center justify-between gap-3 border-t border-border pt-6">
        {prev ? (
          <Link
            to={`${DOCS_BASE}/components/${prev.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-full"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {prev.name}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            to={`${DOCS_BASE}/components/${next.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-full"
          >
            {next.name}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}
