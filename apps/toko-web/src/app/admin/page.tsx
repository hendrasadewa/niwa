"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Coins,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader, Skeleton } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@niwa/ui/primitives";
import type { SalesReportDto } from "@niwa/toko-validators";
import { apiClient } from "@/lib/api";
import { formatIdr } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AdminOverviewPage() {
  const { activeStore } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "sales-report", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ report: SalesReportDto }>(
        `/api/v1/admin/stores/${activeStore!.id}/reports/sales`
      ),
  });

  const report = data?.report;

  return (
    <div className="space-y-6">
      <PageHeader
        title={activeStore?.name ?? "Store Overview"}
        description="Revenue, COGS, and gross margin calculated strictly from immutable order_items price snapshots."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/orders">
              Verification Queue
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        }
      />

      {report && report.pending_verification_payments > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-warning-border bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              <strong>{report.pending_verification_payments}</strong> payment
              proof(s) waiting for manual verification.
            </span>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/orders">Review Now</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !report ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-[var(--radius-xl)]" />
          ))
        ) : (
          <>
            <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Gross Revenue</CardDescription>
                <Wallet className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-serif text-2xl font-medium">
                  {formatIdr(report.gross_revenue)}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  From {report.verified_orders} paid/fulfilled orders
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Total COGS</CardDescription>
                <Coins className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="font-serif text-2xl font-medium">
                  {formatIdr(report.total_cogs)}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Snapshot cost of goods sold
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Gross Margin</CardDescription>
                <TrendingUp className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="font-serif text-2xl font-medium text-success-foreground">
                  {formatIdr(report.gross_margin)}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {report.margin_percentage}% margin rate
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Total Orders</CardDescription>
                <Receipt className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-serif text-2xl font-medium">
                  {report.total_orders}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Online microsite + WhatsApp/offline
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="font-serif text-lg font-medium">
              Breakdown by Sales Channel
            </CardTitle>
            <CardDescription>
              Microsite guest orders vs. manual WhatsApp & offline ledger
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Channel</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report && report.by_channel.length > 0 ? (
                  report.by_channel.map((ch) => (
                    <TableRow key={ch.channel}>
                      <TableCell className="capitalize font-medium">
                        <Badge variant="outline">{ch.channel}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {ch.order_count}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatIdr(ch.gross_revenue)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-success-foreground">
                        {formatIdr(ch.gross_margin)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-sm text-muted-foreground py-6"
                    >
                      No verified sales recorded yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="font-serif text-lg font-medium">
              Top Products by Revenue
            </CardTitle>
            <CardDescription>
              Historical snapshot pricing & COGS per product
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report && report.by_product.length > 0 ? (
                  report.by_product.map((p) => (
                    <TableRow key={p.product_id}>
                      <TableCell className="font-medium max-w-[180px] truncate">
                        {p.product_name}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.units_sold}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatIdr(p.gross_revenue)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-success-foreground">
                        {formatIdr(p.gross_margin)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-sm text-muted-foreground py-6"
                    >
                      No product sales yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
