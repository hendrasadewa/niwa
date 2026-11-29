#!/usr/bin/env node
/**
 * Ensures @niwa/ui components, patterns, primitives, and templates contain
 * zero raw hex color literals (#RGB/#RRGGBB/#RRGGBBAA) and zero direct --niwa-* primitive references.
 * Usage: node scripts/check-no-raw-hex.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, "..");
const scanDirs = [
  "src/components",
  "src/patterns",
  "src/primitives",
  "src/templates",
];

const HEX_OR_PRIMITIVE_RE = /#[0-9a-fA-F]{3,8}\b|--niwa-[a-z0-9-]+/g;

const violations = [];
let filesScanned = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      filesScanned++;
      const lines = readFileSync(full, "utf8").split("\n");
      lines.forEach((line, idx) => {
        const matches = line.match(HEX_OR_PRIMITIVE_RE);
        if (matches) {
          violations.push(
            `${relative(pkgRoot, full)}:${idx + 1}: disallowed raw color/primitive (${matches.join(", ")})`
          );
        }
      });
    }
  }
}

for (const dir of scanDirs) {
  walk(resolve(pkgRoot, dir));
}

if (violations.length > 0) {
  console.error(`Raw hex / primitive token lint failed (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}

console.log(`OK: Scanned ${filesScanned} component/pattern/primitive/template files — zero raw hex or --niwa-* references.`);
