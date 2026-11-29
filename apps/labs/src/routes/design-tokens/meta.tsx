export function DesignTokensMeta({ section }: { section?: string }) {
  const title = section
    ? `${section} — Design System | niwa labs`
    : "Design System | niwa labs";

  return (
    <>
      <title>{title}</title>
      <meta
        name="description"
        content="Niwa design system documentation: foundations, theming across 4 brands, and live @niwa/ui component pages."
      />
      <meta property="og:title" content={title} />
      <meta
        property="og:description"
        content="Color, typography, spacing, radius, elevation, motion, brand theming, and real @niwa/ui components."
      />
    </>
  );
}

export default DesignTokensMeta;
