import type { ProductAuditFieldDiff } from "@niwa/toko-validators";

function stableEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return a === b;
  if (typeof a !== typeof b) return false;
  if (typeof a === "object") {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
}

export function computeFieldDiff(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  keys: string[]
): Record<string, ProductAuditFieldDiff> {
  const diff: Record<string, ProductAuditFieldDiff> = {};
  for (const key of keys) {
    const prev = before[key] ?? null;
    const next = after[key] ?? null;
    if (!stableEqual(prev, next)) {
      diff[key] = { before: prev, after: next };
    }
  }
  return diff;
}
