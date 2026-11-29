"use client";

import * as React from "react";
import { EmptyState, Skeleton } from "@niwa/ui/components";
import { Badge } from "@niwa/ui/primitives";
import type { ProductAuditAction, ProductAuditLogDto } from "@niwa/toko-validators";
import { formatDateTime } from "@/lib/format";

const ACTION_META: Record<
  ProductAuditAction,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  "product.created": { label: "Product Created", variant: "default" },
  "product.updated": { label: "Product Updated", variant: "secondary" },
  "product.deleted": { label: "Product Deleted", variant: "destructive" },
  "variant.created": { label: "Variant Added", variant: "default" },
  "variant.updated": { label: "Variant Updated", variant: "secondary" },
  "variant.deleted": { label: "Variant Deleted", variant: "destructive" },
  "variant.price_changed": { label: "Price Changed", variant: "outline" },
};

function formatDiffValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return val.toLocaleString("id-ID");
  if (typeof val === "string") return val;
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    return val
      .map((item) =>
        typeof item === "object" && item !== null
          ? JSON.stringify(item)
          : String(item)
      )
      .join(", ");
  }
  return JSON.stringify(val);
}

export function ProductAuditLogList({
  logs,
  isLoading,
  showProductHeader = false,
}: {
  logs: ProductAuditLogDto[];
  isLoading: boolean;
  showProductHeader?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 rounded-[var(--radius-lg)]" />
        <Skeleton className="h-20 rounded-[var(--radius-lg)]" />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        title="No audit events yet"
        description="Creations, edits, variant price rotations, and deletions will appear here automatically."
      />
    );
  }

  return (
    <div className="space-y-3">
      {logs.map((entry) => {
        const meta = ACTION_META[entry.action] ?? {
          label: entry.action,
          variant: "outline" as const,
        };
        const changeEntries = Object.entries(entry.changes ?? {});

        return (
          <div
            key={entry.id}
            className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={meta.variant}>{meta.label}</Badge>
                {showProductHeader && (
                  <span className="text-sm font-medium">
                    {entry.product_name_snapshot}
                    {entry.product_code_snapshot && (
                      <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                        {entry.product_code_snapshot}
                      </span>
                    )}
                  </span>
                )}
                {entry.variant_label_snapshot && (
                  <Badge variant="outline" className="text-[11px]">
                    Variant: {entry.variant_label_snapshot}
                  </Badge>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                <span>{entry.actor_email || entry.actor_user_id}</span>
                <span className="mx-1.5">·</span>
                <span>{formatDateTime(entry.created_at)}</span>
              </div>
            </div>

            {changeEntries.length > 0 && (
              <div className="overflow-x-auto rounded-[var(--radius-md)] border border-border/70 bg-surface-muted/60">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/60 text-left text-muted-foreground">
                      <th className="px-2.5 py-1.5 font-medium">Field</th>
                      <th className="px-2.5 py-1.5 font-medium">Before</th>
                      <th className="px-2.5 py-1.5 font-medium">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {changeEntries.map(([field, diff]) => (
                      <tr key={field}>
                        <td className="px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
                          {field}
                        </td>
                        <td className="px-2.5 py-1.5 text-muted-foreground break-all max-w-[240px]">
                          {formatDiffValue(diff.before)}
                        </td>
                        <td className="px-2.5 py-1.5 font-medium break-all max-w-[240px]">
                          {formatDiffValue(diff.after)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
