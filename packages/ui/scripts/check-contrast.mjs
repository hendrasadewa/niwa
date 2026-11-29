#!/usr/bin/env node
/**
 * WCAG 2.1 contrast check across all 4 brands × 2 schemes, derived directly from src/tokens/tokens.json.
 * Usage: node scripts/check-contrast.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tokensPath = resolve(__dirname, "../src/tokens/tokens.json");
const tokens = JSON.parse(readFileSync(tokensPath, "utf8"));

// Build primitive -> hex lookup
const primitives = new Map();
for (const [paletteKey, palette] of Object.entries(tokens.primitives.brands)) {
  for (const [step, hex] of Object.entries(palette.scale)) {
    primitives.set(`--niwa-${paletteKey}-${step}`, hex);
  }
  primitives.set(palette.alias, primitives.get(palette.aliasSource));
  if (palette.extraAliases) {
    for (const [aliasVar, sourceVar] of Object.entries(palette.extraAliases)) {
      primitives.set(aliasVar, primitives.get(sourceVar));
    }
  }
}
for (const [cssVar, hex] of Object.entries(tokens.primitives.neutrals.light)) {
  primitives.set(cssVar, hex);
}
for (const [aliasVar, sourceVar] of Object.entries(tokens.primitives.neutrals.aliases)) {
  primitives.set(aliasVar, primitives.get(sourceVar));
}
for (const [cssVar, hex] of Object.entries(tokens.primitives.neutrals.dark)) {
  primitives.set(cssVar, hex);
}
for (const [group, modes] of Object.entries(tokens.primitives.status)) {
  for (const mode of ["light", "dark"]) {
    for (const [role, hex] of Object.entries(modes[mode])) {
      primitives.set(`--niwa-${group}-${mode}-${role}`, hex);
    }
  }
}

function resolveHex(refOrHex) {
  if (refOrHex.startsWith("--")) {
    const found = primitives.get(refOrHex);
    if (!found) throw new Error(`Unknown primitive token reference: ${refOrHex}`);
    return found;
  }
  return refOrHex;
}

function relativeLuminance(hex) {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((offset) => {
    const channel = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function semanticMapFor(brandId, mode) {
  const map = new Map();
  for (const [cssVar, meta] of Object.entries(tokens.semantic.shared)) {
    map.set(cssVar, resolveHex(meta[mode]));
  }
  const brand = tokens.semantic.brands[brandId];
  for (const [cssVar, pair] of Object.entries(brand.tokens)) {
    map.set(cssVar, resolveHex(pair[mode]));
  }
  for (const [group, modes] of Object.entries(tokens.primitives.status)) {
    map.set(`--${group}`, modes[mode].solid);
    map.set(`--${group}-soft`, modes[mode].bg);
    map.set(`--${group}-foreground`, modes[mode].fg);
    map.set(`--${group}-border`, modes[mode].border);
  }
  return map;
}

const sharedPairs = [
  { fg: "--foreground", bg: "--background", min: 4.5, label: "body text on canvas" },
  { fg: "--foreground", bg: "--surface", min: 4.5, label: "body text on card" },
  { fg: "--foreground", bg: "--surface-muted", min: 4.5, label: "body text on muted surface" },
  { fg: "--muted-foreground", bg: "--background", min: 4.5, label: "muted text on canvas" },
  { fg: "--muted-foreground", bg: "--surface", min: 4.5, label: "muted text on card" },
  { fg: "--border-strong", bg: "--background", min: 3.0, label: "strong border on canvas (UI)" },
  { fg: "--border-strong", bg: "--surface", min: 3.0, label: "strong border on card (UI)" },
  { fg: "--success-foreground", bg: "--success-soft", min: 4.5, label: "success text on soft" },
  { fg: "--warning-foreground", bg: "--warning-soft", min: 4.5, label: "warning text on soft" },
  { fg: "--danger-foreground", bg: "--danger-soft", min: 4.5, label: "danger text on soft" },
  { fg: "--info-foreground", bg: "--info-soft", min: 4.5, label: "info text on soft" },
  { fg: "--danger", bg: "--surface", min: 3.0, label: "danger border/icon on card (UI)" },
];

const brandPairs = [
  { fg: "--primary-foreground", bg: "--primary", min: 4.5, label: "primary button text" },
  { fg: "--primary-foreground", bg: "--primary-hover", min: 4.5, label: "primary button hover text" },
  { fg: "--primary-soft-foreground", bg: "--primary-soft", min: 4.5, label: "soft button/badge text" },
  { fg: "--primary", bg: "--background", min: 3.0, label: "primary accent on canvas (UI)" },
  { fg: "--primary", bg: "--surface", min: 3.0, label: "primary accent on card (UI)" },
];

let checked = 0;
const failures = [];

function verify(scope, map, pair) {
  checked++;
  const fgHex = map.get(pair.fg);
  const bgHex = map.get(pair.bg);
  const ratio = contrastRatio(fgHex, bgHex);
  if (ratio < pair.min) {
    failures.push(
      `FAIL [${scope}] ${pair.label} (${pair.fg} ${fgHex} on ${pair.bg} ${bgHex}): ${ratio.toFixed(2)}:1 < ${pair.min}:1`
    );
  }
}

for (const mode of ["light", "dark"]) {
  const sharedMap = semanticMapFor("niwa", mode);
  for (const pair of sharedPairs) {
    verify(`shared/${mode}`, sharedMap, pair);
  }
  for (const brandId of Object.keys(tokens.semantic.brands)) {
    const brandMap = semanticMapFor(brandId, mode);
    for (const pair of brandPairs) {
      verify(`${brandId}/${mode}`, brandMap, pair);
    }
  }
}

if (failures.length > 0) {
  console.error(`Contrast check failed (${failures.length}/${checked} pairs):`);
  for (const line of failures) console.error(`  ${line}`);
  process.exit(1);
}

console.log(`OK: All ${checked} contrast pairs passed WCAG AA across 4 brands × 2 schemes.`);
