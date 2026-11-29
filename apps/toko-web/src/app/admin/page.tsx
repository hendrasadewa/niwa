"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Coins,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Alert, PageHeader, Skeleton } from "@niwa/ui/components";
import { StatCard, StatGrid } from "@niwa/ui/templates";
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
        <Alert
          variant="warning"
          action={
            <Button size="sm" variant="outline" asChild>
              <Link href="/admin/orders">Review Now</Link>
            </Button>
          }
        >
          <strong>{report.pending_verification_payments}</strong> payment
          proof(s) waiting for manual verification.
        </Alert>
      )}

      <StatGrid columns={4}>
        <StatCard
          loading={isLoading || !report}
          label="Gross Revenue"
          icon={<Wallet className="h-4 w-4 text-primary" />}
          value={report ? formatIdr(report.gross_revenue) : ""}
          description={
            report
              ? `From ${report.verified_orders} paid/fulfilled orders`
              : undefined
          }
        />
        <StatCard
          loading={isLoading || !report}
          label="Total COGS"
          icon={<Coins className="h-4 w-4 text-muted-foreground" />}
          value={report ? formatIdr(report.total_cogs) : ""}
          description="Snapshot cost of goods sold"
        />
        <StatCard
          loading={isLoading || !report}
          label="Gross Margin"
          icon={<TrendingUp className="h-4 w-4 text-success" />}
          value={
            report ? (
              <span className="text-success-foreground">
                {formatIdr(report.gross_margin)}
              </span>
            ) : (
              ""
            )
          }
          description={
            report ? `${report.margin_percentage}% margin rate` : undefined
          }
        />
        <StatCard
          loading={isLoading || !report}
          label="Total Orders"
          icon={<Receipt className="h-4 w-4 text-primary" />}
          value={report ? report.total_orders : ""}
          description="Online microsite + WhatsApp/offline"
        />
      </StatGrid>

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
