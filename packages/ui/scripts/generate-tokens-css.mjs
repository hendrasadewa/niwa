#!/usr/bin/env node
/**
 * Generates `src/styles/tokens.css` from `src/tokens/tokens.json` + `src/styles/controls.css` + `src/styles/motion.css`.
 * Usage:
 *   node scripts/generate-tokens-css.mjs          # write src/styles/tokens.css
 *   node scripts/generate-tokens-css.mjs --check  # exit 1 if src/styles/tokens.css is out of sync
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { solveSpring } from "./spring-solver.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, "..");
const tokensJsonPath = resolve(pkgRoot, "src/tokens/tokens.json");
const controlsCssPath = resolve(pkgRoot, "src/styles/controls.css");
const motionCssPath = resolve(pkgRoot, "src/styles/motion.css");
const outCssPath = resolve(pkgRoot, "src/styles/tokens.css");

const tokens = JSON.parse(readFileSync(tokensJsonPath, "utf8"));
const controlsCss = readFileSync(controlsCssPath, "utf8").trimEnd();
const motionCss = readFileSync(motionCssPath, "utf8").trimEnd();

const SPRING_ORDER = [
  "fastSpatial",
  "defaultSpatial",
  "slowSpatial",
  "fastEffects",
  "defaultEffects",
  "slowEffects",
];

function buildSpringLines(schemeName) {
  const scheme = tokens.scales.motionSchemes[schemeName];
  const lines = [];
  for (const key of SPRING_ORDER) {
    const spec = scheme[key];
    const { durationMs, linearCss } = solveSpring({
      stiffness: spec.stiffness,
      damping: spec.damping,
    });
    lines.push(`${spec.cssVarPrefix}-duration: ${durationMs}ms;`);
    lines.push(`${spec.cssVarPrefix}-ease: ${linearCss};`);
  }
  return lines;
}

function cssVal(refOrLiteral) {
  return refOrLiteral.startsWith("--") ? `var(${refOrLiteral})` : refOrLiteral;
}

function indentLines(lines, spaces = 2) {
  const pad = " ".repeat(spaces);
  return lines.map((line) => (line === "" ? "" : `${pad}${line}`)).join("\n");
}

function buildResolvedLines(mode) {
  const lines = [];
  for (const [cssVar, meta] of Object.entries(tokens.semantic.shared)) {
    lines.push(`${cssVar}: var(--${meta.pairName}-${mode});`);
  }
  lines.push("");
  for (const meta of tokens.semantic.brandTokenMeta) {
    const key = meta.cssVar.slice(2);
    lines.push(`${meta.cssVar}: var(--${key}-${mode});`);
  }
  lines.push("");
  for (const group of Object.keys(tokens.primitives.status)) {
    lines.push(`--${group}: var(--niwa-${group}-${mode}-solid);`);
    lines.push(`--${group}-soft: var(--niwa-${group}-${mode}-bg);`);
    lines.push(`--${group}-foreground: var(--niwa-${group}-${mode}-fg);`);
    lines.push(`--${group}-border: var(--niwa-${group}-${mode}-border);`);
  }
  lines.push("");
  for (const [cssVar, meta] of Object.entries(tokens.semantic.scrollbars)) {
    lines.push(`${cssVar}: var(--${meta.pairName}-${mode});`);
  }
  return lines;
}

function buildLightDarkLines() {
  const lines = [];
  for (const [cssVar, meta] of Object.entries(tokens.semantic.shared)) {
    lines.push(
      `${cssVar}: light-dark(var(--${meta.pairName}-light), var(--${meta.pairName}-dark));`
    );
  }
  lines.push("");
  for (const meta of tokens.semantic.brandTokenMeta) {
    const key = meta.cssVar.slice(2);
    lines.push(
      `${meta.cssVar}: light-dark(var(--${key}-light), var(--${key}-dark));`
    );
  }
  lines.push("");
  for (const group of Object.keys(tokens.primitives.status)) {
    lines.push(
      `--${group}: light-dark(var(--niwa-${group}-light-solid), var(--niwa-${group}-dark-solid));`
    );
    lines.push(
      `--${group}-soft: light-dark(var(--niwa-${group}-light-bg), var(--niwa-${group}-dark-bg));`
    );
    lines.push(
      `--${group}-foreground: light-dark(var(--niwa-${group}-light-fg), var(--niwa-${group}-dark-fg));`
    );
    lines.push(
      `--${group}-border: light-dark(var(--niwa-${group}-light-border), var(--niwa-${group}-dark-border));`
    );
  }
  lines.push("");
  for (const [cssVar, meta] of Object.entries(tokens.semantic.scrollbars)) {
    lines.push(
      `${cssVar}: light-dark(var(--${meta.pairName}-light), var(--${meta.pairName}-dark));`
    );
  }
  return lines;
}

function buildBrandOverrideBlock(brandId, brand) {
  const attr = `[data-brand="${brand.dataBrandAttr}"]`;
  const pairLines = [];
  const lightFallbackLines = [];
  const darkFallbackLines = [];
  const lightDarkLines = [];

  for (const meta of tokens.semantic.brandTokenMeta) {
    const cssVar = meta.cssVar;
    const key = cssVar.slice(2);
    const pair = brand.tokens[cssVar];
    pairLines.push(`--${key}-light: ${cssVal(pair.light)};`);
    pairLines.push(`--${key}-dark: ${cssVal(pair.dark)};`);
    lightFallbackLines.push(`${cssVar}: var(--${key}-light);`);
    darkFallbackLines.push(`${cssVar}: var(--${key}-dark);`);
    lightDarkLines.push(
      `${cssVar}: light-dark(var(--${key}-light), var(--${key}-dark));`
    );
  }

  return `/* --------------------------------------------------------------------------
   Per-App Brand Override: ${brand.label} (${brand.accentName})
   Apply \`data-brand="${brandId}"\` on <html> or any scoped subtree.
   -------------------------------------------------------------------------- */
${attr} {
${indentLines(pairLines)}

  /* Fallback resolution when light-dark() is unsupported */
${indentLines(lightFallbackLines)}

  accent-color: var(--primary);
}

@media (prefers-color-scheme: dark) {
  ${attr}:not(.light):not([data-theme="light"]) {
${indentLines(darkFallbackLines, 4)}
  }
}

.dark ${attr},
[data-theme="dark"] ${attr},
${attr}.dark,
${attr}[data-theme="dark"] {
${indentLines(darkFallbackLines)}
}

@supports (color: light-dark(white, black)) {
  ${attr} {
${indentLines(lightDarkLines, 4)}
  }
}`;
}

function generateCss() {
  const rootLines = [];

  // 1. Primitive Palette
  rootLines.push("/* ------------------------------------------------------------------------");
  rootLines.push("   1. Primitive Palette");
  rootLines.push("   ------------------------------------------------------------------------ */");
  for (const [paletteKey, palette] of Object.entries(tokens.primitives.brands)) {
    rootLines.push("");
    for (const [step, hex] of Object.entries(palette.scale)) {
      rootLines.push(`--niwa-${paletteKey}-${step}: ${hex};`);
    }
    rootLines.push(`${palette.alias}: var(${palette.aliasSource});`);
    if (palette.extraAliases) {
      for (const [aliasVar, sourceVar] of Object.entries(palette.extraAliases)) {
        rootLines.push(`${aliasVar}: var(${sourceVar});`);
      }
    }
  }

  rootLines.push("");
  for (const [cssVar, hex] of Object.entries(tokens.primitives.neutrals.light)) {
    rootLines.push(`${cssVar}: ${hex};`);
  }
  for (const [aliasVar, sourceVar] of Object.entries(tokens.primitives.neutrals.aliases)) {
    rootLines.push(`${aliasVar}: var(${sourceVar});`);
  }

  rootLines.push("");
  for (const [cssVar, hex] of Object.entries(tokens.primitives.neutrals.dark)) {
    rootLines.push(`${cssVar}: ${hex};`);
  }

  rootLines.push("");
  for (const [group, modes] of Object.entries(tokens.primitives.status)) {
    for (const mode of ["light", "dark"]) {
      for (const [role, hex] of Object.entries(modes[mode])) {
        rootLines.push(`--niwa-${group}-${mode}-${role}: ${hex};`);
      }
    }
  }

  // 2. Typography, Radii & Motion Tokens
  rootLines.push("");
  rootLines.push("/* ------------------------------------------------------------------------");
  rootLines.push("   2. Typography, Radii & Motion Tokens");
  rootLines.push("   ------------------------------------------------------------------------ */");
  for (const [cssVar, value] of Object.entries(tokens.scales.fonts)) {
    rootLines.push(`${cssVar}: ${value};`);
  }
  rootLines.push("");
  for (const [cssVar, value] of Object.entries(tokens.scales.tracking)) {
    rootLines.push(`${cssVar}: ${value};`);
  }
  rootLines.push("");
  for (const radius of tokens.scales.radii) {
    rootLines.push(`${radius.cssVar}: ${radius.value};`);
  }
  rootLines.push("");
  for (const motion of tokens.scales.motion) {
    rootLines.push(`${motion.cssVar}: ${motion.value};`);
  }
  rootLines.push("");
  rootLines.push(...buildSpringLines("expressive"));

  // 3. Light / Dark Semantic Pairs (Base: Niwa Sage)
  rootLines.push("");
  rootLines.push("/* ------------------------------------------------------------------------");
  rootLines.push("   3. Light / Dark Semantic Pairs (Base: Niwa Sage)");
  rootLines.push("   ------------------------------------------------------------------------ */");
  for (const meta of Object.values(tokens.semantic.shared)) {
    rootLines.push(`--${meta.pairName}-light: ${cssVal(meta.light)};`);
    rootLines.push(`--${meta.pairName}-dark: ${cssVal(meta.dark)};`);
  }

  rootLines.push("");
  const baseBrand = tokens.semantic.brands.niwa;
  for (const meta of tokens.semantic.brandTokenMeta) {
    const key = meta.cssVar.slice(2);
    const pair = baseBrand.tokens[meta.cssVar];
    rootLines.push(`--${key}-light: ${cssVal(pair.light)};`);
    rootLines.push(`--${key}-dark: ${cssVal(pair.dark)};`);
  }

  rootLines.push("");
  for (const shadow of tokens.scales.shadows) {
    const key = shadow.cssVar.slice(2);
    rootLines.push(`--${key}-light: ${shadow.light};`);
    rootLines.push(`--${key}-dark: ${shadow.dark};`);
  }

  rootLines.push("");
  for (const meta of Object.values(tokens.semantic.scrollbars)) {
    rootLines.push(`--${meta.pairName}-light: ${cssVal(meta.light)};`);
    rootLines.push(`--${meta.pairName}-dark: ${cssVal(meta.dark)};`);
  }

  // 4. Resolved Active Semantic Tokens (Fallback: Light default)
  rootLines.push("");
  rootLines.push("/* ------------------------------------------------------------------------");
  rootLines.push("   4. Resolved Active Semantic Tokens (Fallback: Light default)");
  rootLines.push("   ------------------------------------------------------------------------ */");
  rootLines.push(...buildResolvedLines("light"));
  rootLines.push("");
  for (const [aliasVar, target] of Object.entries(tokens.semantic.aliases)) {
    rootLines.push(`${aliasVar}: ${cssVal(target)};`);
  }
  rootLines.push("");
  for (const shadow of tokens.scales.shadows) {
    const key = shadow.cssVar.slice(2);
    rootLines.push(`${shadow.cssVar}: var(--${key}-light);`);
  }

  rootLines.push("");
  rootLines.push("/* System-first viewport color-scheme */");
  rootLines.push("color-scheme: light dark;");
  rootLines.push("accent-color: var(--primary);");
  rootLines.push("scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);");
  rootLines.push("");
  rootLines.push("/* Reflect <meta name=\"color-scheme\"> overrides back into author CSS */");
  rootLines.push("&:has(> head > meta[name=\"color-scheme\"][content=\"dark\"]) {");
  rootLines.push("  color-scheme: dark;");
  rootLines.push("}");
  rootLines.push("");
  rootLines.push("&:has(> head > meta[name=\"color-scheme\"][content=\"light\"]) {");
  rootLines.push("  color-scheme: light;");
  rootLines.push("}");

  // Shadow dark/light lines
  const shadowDarkLines = tokens.scales.shadows.map(
    (s) => `${s.cssVar}: var(--${s.cssVar.slice(2)}-dark);`
  );
  const shadowLightLines = tokens.scales.shadows.map(
    (s) => `${s.cssVar}: var(--${s.cssVar.slice(2)}-light);`
  );

  // Brand overrides
  const brandBlocks = Object.entries(tokens.semantic.brands)
    .filter(([, b]) => b.dataBrandAttr !== null)
    .map(([id, b]) => buildBrandOverrideBlock(id, b))
    .join("\n\n");

  // Forced colors
  const forcedColorLines = Object.entries(tokens.scales.forcedColors).map(
    ([cssVar, value]) => `${cssVar}: ${value};`
  );

  // @theme inline
  const themeLines = [];
  for (const [cssVar, meta] of Object.entries(tokens.semantic.shared)) {
    themeLines.push(`${meta.themeVar}: var(${cssVar});`);
  }
  for (const aliasVar of Object.keys(tokens.semantic.aliases)) {
    themeLines.push(`--color-${aliasVar.slice(2)}: var(${aliasVar});`);
  }
  themeLines.push("");
  for (const meta of tokens.semantic.brandTokenMeta) {
    themeLines.push(`--color-${meta.cssVar.slice(2)}: var(${meta.cssVar});`);
  }
  themeLines.push("");
  for (const group of Object.keys(tokens.primitives.status)) {
    themeLines.push(`--color-${group}: var(--${group});`);
    themeLines.push(`--color-${group}-soft: var(--${group}-soft);`);
    themeLines.push(`--color-${group}-foreground: var(--${group}-foreground);`);
    themeLines.push(`--color-${group}-border: var(--${group}-border);`);
  }
  themeLines.push("");
  for (const rawSwatch of tokens.semantic.themeRawSwatches) {
    themeLines.push(`${rawSwatch.themeVar}: var(${rawSwatch.sourceVar});`);
  }
  themeLines.push("");
  for (const fontVar of Object.keys(tokens.scales.fonts)) {
    themeLines.push(`${fontVar}: var(${fontVar});`);
  }
  themeLines.push("");
  for (const radius of tokens.scales.radii) {
    themeLines.push(`${radius.cssVar}: var(${radius.cssVar});`);
  }
  themeLines.push("");
  for (const shadow of tokens.scales.shadows) {
    themeLines.push(`${shadow.cssVar}: var(${shadow.cssVar});`);
  }
  themeLines.push("");
  for (const key of SPRING_ORDER) {
    const spec = tokens.scales.motionSchemes.expressive[key];
    const themeEaseVar = `--ease-spring-${spec.cssVarPrefix.slice("--spring-".length)}`;
    themeLines.push(`${themeEaseVar}: var(${spec.cssVarPrefix}-ease);`);
  }

  const expressiveSpringLines = buildSpringLines("expressive");
  const standardSpringLines = buildSpringLines("standard");

  return `/* ==========================================================================
   AUTO-GENERATED from src/tokens/tokens.json + src/styles/controls.css + src/styles/motion.css
   Do not edit this file directly. Run: pnpm --filter @niwa/ui tokens:generate
   ========================================================================== */

@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *), :root:has(> head > meta[name="color-scheme"][content="dark"]) &);

:root {
${indentLines(rootLines)}
}

/* Fallback for browsers without light-dark() when OS prefers dark */
@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]):not(:has(> head > meta[name="color-scheme"][content="light"])) {
${indentLines([...buildResolvedLines("dark"), "", ...shadowDarkLines], 4)}
  }
}

/* Explicit dark override (works on :root OR any scoped preview container) */
.dark,
[data-theme="dark"],
:root:has(> head > meta[name="color-scheme"][content="dark"]) {
  color-scheme: dark;
${indentLines(shadowDarkLines)}
}

.dark,
[data-theme="dark"] {
${indentLines(buildResolvedLines("dark"))}
  accent-color: var(--primary);
}

/* Explicit light override (works on :root OR any scoped preview container) */
.light,
[data-theme="light"],
:root:has(> head > meta[name="color-scheme"][content="light"]) {
  color-scheme: light;
${indentLines(shadowLightLines)}
}

.light,
[data-theme="light"] {
${indentLines(buildResolvedLines("light"))}
  accent-color: var(--primary);
}

/* Progressive enhancement with CSS light-dark() for all color tokens */
@supports (color: light-dark(white, black)) {
  :root,
  .dark,
  .light,
  [data-theme="dark"],
  [data-theme="light"] {
${indentLines(buildLightDarkLines(), 4)}
  }
}

${brandBlocks}

/* --------------------------------------------------------------------------
   5b. Motion Schemes (Botanical Expressive vs. Utilitarian Standard)
   Apply \`data-motion="expressive"\` or \`data-motion="standard"\` on <html>
   or any scoped preview container.
   -------------------------------------------------------------------------- */
[data-motion="expressive"] {
${indentLines(expressiveSpringLines)}
}

[data-motion="standard"] {
${indentLines(standardSpringLines)}
}

@media (prefers-reduced-motion: reduce) {
  :root,
  [data-motion="expressive"],
  [data-motion="standard"] {
    --spring-fast-spatial-duration: 120ms;
    --spring-fast-spatial-ease: ease-out;
    --spring-default-spatial-duration: 150ms;
    --spring-default-spatial-ease: ease-out;
    --spring-slow-spatial-duration: 150ms;
    --spring-slow-spatial-ease: ease-out;
  }
}

/* --------------------------------------------------------------------------
   6. Forced Colors Mode (High Contrast) Support
   -------------------------------------------------------------------------- */
@media (forced-colors: active) {
  :root {
${indentLines(forcedColorLines, 4)}
  }
}

/* --------------------------------------------------------------------------
   7. Tailwind CSS v4 @theme inline Bridge
   -------------------------------------------------------------------------- */
@theme inline {
${indentLines(themeLines)}
}

${controlsCss}

${motionCss}
`;
}

const generated = generateCss();
const checkMode = process.argv.includes("--check");

if (checkMode) {
  let existing = "";
  try {
    existing = readFileSync(outCssPath, "utf8");
  } catch {
    console.error("ERROR: src/styles/tokens.css does not exist. Run: pnpm --filter @niwa/ui tokens:generate");
    process.exit(1);
  }
  if (existing !== generated) {
    console.error("ERROR: src/styles/tokens.css is out of sync with src/tokens/tokens.json, src/styles/controls.css, or src/styles/motion.css.");
    console.error("Run: pnpm --filter @niwa/ui tokens:generate");
    process.exit(1);
  }
  console.log("OK: src/styles/tokens.css is up to date with src/tokens/tokens.json.");
} else {
  writeFileSync(outCssPath, generated, "utf8");
  console.log("Generated src/styles/tokens.css from src/tokens/tokens.json + src/styles/controls.css + src/styles/motion.css.");
}
