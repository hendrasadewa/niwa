import { useState } from "react";
import { Link, useParams } from "react-router";
import { Button, EmptyState, PageHeader } from "@niwa/ui/components";
import {
  brandAccentPalettes,
  brandThemes,
  motionTokens,
  neutralSwatches,
  radiusTokens,
  semanticTokens,
  shadowTokens,
  spacingScale,
  typographyScale,
  type NiwaBrand,
  type PaletteSwatch,
  type SemanticTokenMeta,
} from "@niwa/ui/tokens";
import DesignTokensMeta from "../meta";
import { DocSection, PreviewSurface } from "../_components/doc-blocks";
import {
  DOCS_BASE,
  findFoundationTopic,
  foundationTopics,
  type FoundationTopic,
} from "../_data/navigation";
import { useDocsContext } from "../_lib/docs-context";

const brandOrder: readonly NiwaBrand[] = ["niwa", "auth", "preorder", "toko"];

function SwatchButton({ swatch }: { swatch: PaletteSwatch }) {
  const { copiedKey, onCopy } = useDocsContext();
  const isCopied = copiedKey === swatch.cssVar;
  return (
    <button
      type="button"
      onClick={() => onCopy(swatch.cssVar, `var(${swatch.cssVar})`)}
      title={`Copy var(${swatch.cssVar}) · ${swatch.role}`}
      className="group flex flex-col items-start gap-1.5 rounded-[var(--radius-md)] p-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span
        className="h-12 w-full rounded-[var(--radius-sm)] border border-border transition-transform duration-150 group-hover:scale-[1.03]"
        style={{ backgroundColor: `var(${swatch.cssVar})` }}
      />
      <span className="text-xs font-semibold leading-tight text-foreground">{swatch.name}</span>
      {swatch.step && (
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {swatch.step}
        </span>
      )}
      <span className="font-mono text-[10px] text-muted-foreground">
        {isCopied ? "Copied!" : swatch.hex}
      </span>
    </button>
  );
}

function pickBrandValue(token: SemanticTokenMeta, brand: NiwaBrand) {
  if (brand === "auth" && token.authLightHex) {
    return {
      light: token.authLightHex,
      dark: token.authDarkHex ?? token.darkHex,
      primLight: token.authPrimitiveLight ?? token.primitiveLight,
      primDark: token.authPrimitiveDark ?? token.primitiveDark,
    };
  }
  if (brand === "preorder" && token.preorderLightHex) {
    return {
      light: token.preorderLightHex,
      dark: token.preorderDarkHex ?? token.darkHex,
      primLight: token.preorderPrimitiveLight ?? token.primitiveLight,
      primDark: token.preorderPrimitiveDark ?? token.primitiveDark,
    };
  }
  if (brand === "toko" && token.tokoLightHex) {
    return {
      light: token.tokoLightHex,
      dark: token.tokoDarkHex ?? token.darkHex,
      primLight: token.tokoPrimitiveLight ?? token.primitiveLight,
      primDark: token.tokoPrimitiveDark ?? token.primitiveDark,
    };
  }
  return {
    light: token.lightHex,
    dark: token.darkHex,
    primLight: token.primitiveLight,
    primDark: token.primitiveDark,
  };
}

function ColorFoundation() {
  const { brand, copiedKey, onCopy } = useDocsContext();

  return (
    <>
      <DocSection
        title="Brand palettes"
        description="Every brand ships the same five steps: base (signature), action (light CTA), light (dark CTA), wash (light soft surface), and deep (dark soft surface). Click a swatch to copy its CSS variable."
      >
        <div className="space-y-4">
          {brandOrder.map((id) => {
            const meta = brandThemes[id];
            return (
              <PreviewSurface key={id} className={brand === id ? "ring-2 ring-ring/40" : ""}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {meta.label} — {meta.accentName}
                  </span>
                  <code className="font-mono text-[11px] text-muted-foreground">
                    {meta.dataBrandAttr ? `data-brand="${meta.dataBrandAttr}"` : "default"}
                  </code>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {brandAccentPalettes[id].map((swatch) => (
                    <SwatchButton key={swatch.cssVar} swatch={swatch} />
                  ))}
                </div>
              </PreviewSurface>
            );
          })}
        </div>
      </DocSection>

      <DocSection
        title="Warm neutrals"
        description="Paper and sand for light mode, botanical charcoal for dark mode. Shared by every brand."
      >
        <PreviewSurface>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {neutralSwatches.map((swatch) => (
              <SwatchButton key={swatch.cssVar} swatch={swatch} />
            ))}
          </div>
        </PreviewSurface>
      </DocSection>

      <DocSection
        title="Semantic tokens"
        description={`Values shown for the ${brandThemes[brand].accentName} brand. Rows marked "brand" change with data-brand; everything else is shared.`}
      >
        <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Token</th>
                <th className="px-4 py-3 font-semibold">Live</th>
                <th className="px-4 py-3 font-semibold">Tailwind</th>
                <th className="px-4 py-3 font-semibold">Primitive (light / dark)</th>
                <th className="px-4 py-3 font-semibold">Hex (light / dark)</th>
                <th className="px-4 py-3 font-semibold">Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {semanticTokens.map((token) => {
                const value = pickBrandValue(token, brand);
                const key = `sem-${token.cssVar}`;
                return (
                  <tr key={token.cssVar} className="hover:bg-surface-muted/50">
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onCopy(key, `var(${token.cssVar})`)}
                        className="font-mono font-medium text-foreground hover:text-primary cursor-pointer"
                      >
                        {copiedKey === key ? "Copied!" : token.cssVar}
                      </button>
                      {token.brandOverridden && (
                        <span className="ml-2 rounded-full bg-primary-soft px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary-soft-foreground">
                          brand
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-block h-6 w-10 rounded-[var(--radius-sm)] border border-border"
                        style={{ backgroundColor: `var(${token.cssVar})` }}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                      {token.tailwindClass}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-muted-foreground">
                      {value.primLight} / {value.primDark}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono tabular-nums text-muted-foreground">
                      {value.light} / {value.dark}
                    </td>
                    <td className="min-w-48 px-4 py-3 text-muted-foreground">{token.usage}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
}

function TypographyFoundation() {
  return (
    <>
      <DocSection title="Typefaces">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              family: "font-serif",
              name: "Playfair Display",
              weights: ["Regular · 400", "Medium · 500", "Semibold · 600", "Italic · Editorial"],
              role: "Display, page, section, and card headings.",
            },
            {
              family: "font-sans",
              name: "Open Sans",
              weights: ["Light · 300", "Regular · 400", "Medium · 500", "Semibold · 600"],
              role: "UI labels, body copy, and controls.",
            },
          ].map((face) => (
            <PreviewSurface key={face.name} className="flex items-center justify-between gap-4">
              <div className={`${face.family} text-6xl font-medium leading-none tracking-[-0.03em] text-foreground`}>
                Aa
              </div>
              <div className="space-y-1 text-right">
                <div className={`${face.family} text-base font-semibold text-foreground`}>{face.name}</div>
                {face.weights.map((w) => (
                  <div key={w} className={`${face.family} text-xs text-muted-foreground`}>
                    {w}
                  </div>
                ))}
                <p className="pt-1 text-[11px] text-muted-foreground">{face.role}</p>
              </div>
            </PreviewSurface>
          ))}
        </div>
      </DocSection>

      <DocSection title="Type scale">
        <PreviewSurface>
          <div className="divide-y divide-border">
            {typographyScale.map((item) => (
              <div key={item.name} className="space-y-1.5 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {item.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">{item.specs}</span>
                </div>
                <p className={`text-foreground ${item.className}`}>{item.sample}</p>
                {item.note && <p className="text-xs text-muted-foreground">{item.note}</p>}
              </div>
            ))}
          </div>
        </PreviewSurface>
      </DocSection>
    </>
  );
}

function SpacingFoundation() {
  return (
    <DocSection
      title="Spacing scale"
      description="Use Tailwind's default spacing utilities on a 4px base grid. These seven steps cover nearly every layout need."
    >
      <PreviewSurface>
        <div className="divide-y divide-border">
          {spacingScale.map((step) => (
            <div key={step.step} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-center gap-4">
                <span className="w-10 shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground">
                  {step.px}
                </span>
                <span
                  aria-hidden="true"
                  className="h-3 shrink-0 rounded-full bg-primary/70"
                  style={{ width: step.rem }}
                />
                <span className="text-xs text-muted-foreground">{step.usage}</span>
              </div>
              <code className="font-mono text-[11px] text-muted-foreground">{step.tailwind}</code>
            </div>
          ))}
        </div>
      </PreviewSurface>
    </DocSection>
  );
}

function RadiusFoundation() {
  return (
    <DocSection
      title="Corner radii"
      description="Use the CSS custom properties (--radius-xs through --radius-pill) or the Tailwind theme radius utilities."
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {radiusTokens.map((radius) => (
          <PreviewSurface key={radius.name} className="flex flex-col items-center gap-2 text-center">
            <div
              className="h-16 w-24 border-2 border-primary bg-primary-soft"
              style={{ borderRadius: `var(${radius.cssVar})` }}
            />
            <div className="font-mono text-xs font-semibold text-foreground">{radius.name}</div>
            <div className="text-[11px] text-muted-foreground">{radius.px}</div>
            <p className="text-[11px] text-muted-foreground">{radius.usage}</p>
          </PreviewSurface>
        ))}
      </div>
    </DocSection>
  );
}

function ElevationFoundation() {
  return (
    <>
      <DocSection title="Shadows">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {shadowTokens.map((shadow) => (
            <div
              key={shadow.name}
              className="space-y-2 rounded-[var(--radius-xl)] border border-border bg-surface p-5"
              style={{ boxShadow: `var(${shadow.cssVar})` }}
            >
              <div className="font-serif text-base font-medium text-foreground">{shadow.name}</div>
              <code className="block font-mono text-[11px] text-primary">{shadow.cssVar}</code>
              <p className="text-xs text-muted-foreground">{shadow.usage}</p>
              <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                Dark: {shadow.darkBehavior}
              </p>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Dark mode surface stepping"
        description="Shadows barely read on charcoal, so dark mode expresses depth by stepping surfaces lighter and keeping a border hairline."
      >
        <div data-theme="dark" className="rounded-[var(--radius-xl)] border border-border bg-background p-5">
          <div className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="text-xs text-muted-foreground">--surface (card)</p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted p-3 shadow-[var(--shadow-elevated)]">
              <p className="text-xs text-muted-foreground">--surface-muted (raised panel)</p>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">--background (page)</p>
        </div>
      </DocSection>
    </>
  );
}

function MotionFoundation() {
  const [moved, setMoved] = useState(false);

  return (
    <>
      <DocSection
        title="Motion tokens"
        description="Wrap transitions in prefers-reduced-motion: no-preference (or Tailwind motion-safe:) so reduced-motion users get instant state changes."
      >
        <PreviewSurface>
          <div className="divide-y divide-border">
            {motionTokens.map((motion) => (
              <div key={motion.cssVar} className="flex flex-wrap items-baseline justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <span className="text-sm font-semibold text-foreground">{motion.name}</span>{" "}
                  <code className="font-mono text-[11px] text-primary">{motion.cssVar}</code>
                  <p className="mt-0.5 text-xs text-muted-foreground">{motion.usage}</p>
                </div>
                <code className="font-mono text-[11px] text-muted-foreground">{motion.value}</code>
              </div>
            ))}
          </div>
        </PreviewSurface>
      </DocSection>

      <DocSection title="Try it">
        <PreviewSurface className="space-y-4">
          {motionTokens
            .filter((motion) => motion.cssVar.startsWith("--duration"))
            .map((motion) => (
              <div key={motion.cssVar} className="space-y-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">{motion.cssVar}</span>
                <div className="h-8 rounded-full bg-track p-1">
                  <div
                    className="h-6 w-6 rounded-full bg-primary motion-safe:transition-transform"
                    style={{
                      transform: moved ? "translateX(calc(min(24rem, 60vw)))" : "translateX(0)",
                      transitionDuration: `var(${motion.cssVar})`,
                      transitionTimingFunction: "var(--ease-calm)",
                    }}
                  />
                </div>
              </div>
            ))}
          <Button variant="secondary" size="sm" onClick={() => setMoved((v) => !v)}>
            {moved ? "Reset" : "Play transition"}
          </Button>
        </PreviewSurface>
      </DocSection>
    </>
  );
}

const foundationRenderers: Record<FoundationTopic, () => React.JSX.Element> = {
  color: ColorFoundation,
  typography: TypographyFoundation,
  spacing: SpacingFoundation,
  radius: RadiusFoundation,
  elevation: ElevationFoundation,
  motion: MotionFoundation,
};

export default function FoundationPage() {
  const { topic: slug } = useParams();
  const topic = findFoundationTopic(slug);

  if (!topic) {
    return (
      <EmptyState
        title="Foundation not found"
        description={`Choose one of: ${foundationTopics.map((t) => t.label).join(", ")}.`}
        action={
          <Link to={`${DOCS_BASE}/foundations/color`} className="text-sm font-medium text-primary underline underline-offset-2">
            Go to Color
          </Link>
        }
      />
    );
  }

  const Render = foundationRenderers[topic.slug];

  return (
    <div className="space-y-10">
      <DesignTokensMeta section={topic.label} />
      <PageHeader kicker="Foundations" title={topic.label} description={topic.description} />
      <Render />
    </div>
  );
}
