export const DOCS_BASE = "/demos/design-tokens";

export const foundationTopics = [
  {
    slug: "color",
    label: "Color",
    description:
      "Primitive brand palettes, warm neutrals, and the semantic tokens components consume.",
  },
  {
    slug: "typography",
    label: "Typography",
    description:
      "Playfair Display for editorial headings, Open Sans for UI and body copy.",
  },
  {
    slug: "spacing",
    label: "Spacing",
    description: "A 4px base grid expressed through the default Tailwind spacing scale.",
  },
  {
    slug: "radius",
    label: "Radius",
    description: "Seven corner radii, from micro indicators to pill-shaped controls.",
  },
  {
    slug: "elevation",
    label: "Elevation",
    description:
      "Card, elevated, and inset shadows, plus how depth is expressed in dark mode.",
  },
  {
    slug: "motion",
    label: "Motion",
    description:
      "Expressive and Standard spring physics tokens compiled to CSS linear() curves, with reduced-motion safeguards.",
  },
] as const;

export type FoundationTopic = (typeof foundationTopics)[number]["slug"];

export function findFoundationTopic(slug: string | undefined) {
  return foundationTopics.find((topic) => topic.slug === slug);
}
