"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type { OrderDto, PaymentStage, StoreDto } from "@niwa/toko-validators";
import {
  apiClient,
  formatApiErrorMessage,
  uploadPublicPaymentProof,
} from "@/lib/api";
import {
  buildWhatsAppOrderLink,
  formatDateTime,
  formatIdr,
  ORDER_STATUS_META,
} from "@/lib/format";

export function OrderTrackerClient({
  store,
  initialOrder,
}: {
  store: StoreDto;
  initialOrder: OrderDto;
}) {
  const { toast } = useToast();
  const [order, setOrder] = React.useState<OrderDto>(initialOrder);
  const [uploading, setUploading] = React.useState(false);

  const statusMeta = ORDER_STATUS_META[order.status];
  const trackingUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://toko.hendrasadewa.com/store/${store.slug}/orders/${order.order_token}`;

  const nextPaymentStage: PaymentStage | null = React.useMemo(() => {
    if (order.status === "cancelled" || order.status === "completed") {
      return null;
    }
    if (order.payment_plan === "full") {
      const hasVerified = order.payments.some(
        (p) => p.payment_stage === "full" && p.status === "verified"
      );
      return hasVerified ? null : "full";
    }
    // DP + Settlement plan
    const dpVerified = order.payments.some(
      (p) => p.payment_stage === "dp" && p.status === "verified"
    );
    if (!dpVerified) return "dp";
    const settlementVerified = order.payments.some(
      (p) => p.payment_stage === "settlement" && p.status === "verified"
    );
    return settlementVerified ? null : "settlement";
  }, [order]);

  const amountDueForStage =
    nextPaymentStage === "dp"
      ? order.dp_amount_due
      : nextPaymentStage === "settlement"
        ? order.remaining_amount_due
        : order.total_amount;

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !nextPaymentStage) return;
    setUploading(true);
    try {
      const { url, compression } = await uploadPublicPaymentProof(
        store.slug,
        order.order_token,
        file
      );
      const res = await apiClient.post<{ order: OrderDto }>(
        `/api/v1/public/stores/${store.slug}/orders/${order.order_token}/payments`,
        {
          payment_stage: nextPaymentStage,
          proof_url: url,
          amount: amountDueForStage,
        }
      );
      setOrder(res.order);
      toast({
        title: "Payment proof uploaded",
        description: compression
          ? `Compressed (${compression.summary}). The store owner will verify your transfer shortly.`
          : "The store owner will verify your transfer shortly.",
      });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const whatsappUrl = buildWhatsAppOrderLink(store, order, trackingUrl);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="rounded-[var(--radius-2xl)] border-border bg-surface shadow-[var(--shadow-card)]">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Guest Order Tracking
              </p>
              <CardTitle className="mt-1 font-mono text-2xl">
                {order.order_number}
              </CardTitle>
              <CardDescription className="mt-1">
                Placed by {order.customer_name} on{" "}
                {formatDateTime(order.created_at)}
              </CardDescription>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" asChild>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="mr-1.5 h-4 w-4" />
              Confirm via WhatsApp
            </a>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              navigator.clipboard?.writeText(trackingUrl);
              toast({
                title: "Tracking link copied",
                description: "Bookmark or save this URL to check updates anytime.",
              });
            }}
          >
            <Copy className="mr-1.5 h-4 w-4" />
            Copy Tracking Link
          </Button>
          {(order.shipments?.length > 0 || order.tracking_number) && (
            <div className="mt-2 w-full space-y-2">
              {order.shipments && order.shipments.length > 0 ? (
                order.shipments.map((shp, idx) => (
                  <div
                    key={shp.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-xs ${
                      idx === 0 && shp.status !== "cancelled"
                        ? "border-primary/40 bg-surface-muted"
                        : "border-border/70 bg-surface-muted/50 opacity-75"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="capitalize">
                          {shp.method}
                        </Badge>
                        <span className="font-medium text-foreground">
                          {shp.courier}
                        </span>
                        {shp.tracking_number && (
                          <span className="font-mono font-semibold text-foreground">
                            · {shp.tracking_number}
                          </span>
                        )}
                        <Badge variant="outline" className="capitalize">
                          {shp.status}
                        </Badge>
                      </div>
                      {shp.notes && (
                        <div className="text-[11px] text-muted-foreground">
                          {shp.notes}
                        </div>
                      )}
                    </div>
                    {shp.tracking_number && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          navigator.clipboard?.writeText(shp.tracking_number!);
                          toast({ title: "Tracking number copied" });
                        }}
                      >
                        <Copy className="mr-1 h-3 w-3" />
                        Copy
                      </Button>
                    )}
                  </div>
                ))
              ) : order.tracking_number ? (
                <div className="flex w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted px-3 py-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">
                      {order.courier
                        ? `${order.courier} Tracking: `
                        : "Tracking Number: "}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {order.tracking_number}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      navigator.clipboard?.writeText(order.tracking_number!);
                      toast({ title: "Tracking number copied" });
                    }}
                  >
                    <Copy className="mr-1 h-3 w-3" />
                    Copy
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Instructions & Proof Upload */}
      {nextPaymentStage && (
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-serif text-xl font-medium">
                {nextPaymentStage === "dp"
                  ? "Step 1: Pay Down Payment (DP)"
                  : nextPaymentStage === "settlement"
                    ? "Step 2: Upload Settlement Payment Proof"
                    : "Complete Your Transfer"}
              </CardTitle>
              <Badge variant="secondary">{formatIdr(amountDueForStage)}</Badge>
            </div>
            <CardDescription>
              Transfer the exact amount below, then upload your receipt or
              confirm via WhatsApp.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {store.payment_instructions.bank_accounts.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {store.payment_instructions.bank_accounts.map((acc, idx) => (
                  <div
                    key={idx}
                    className="rounded-[var(--radius-md)] border border-border bg-surface-muted p-3 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CreditCard className="h-3.5 w-3.5 text-primary" />
                      {acc.bank_name}
                    </div>
                    <div className="mt-1 font-mono text-sm">
                      {acc.account_number}
                    </div>
                    <div className="text-muted-foreground">
                      a.n. {acc.account_holder}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {store.payment_instructions.qris_url && (
              <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted p-4 text-center">
                <img
                  src={store.payment_instructions.qris_url}
                  alt="Store QRIS"
                  className="mx-auto max-h-56 rounded-[var(--radius-md)]"
                />
              </div>
            )}

            {store.payment_instructions.notes && (
              <p className="text-xs text-muted-foreground">
                Note: {store.payment_instructions.notes}
              </p>
            )}

            <div className="pt-1">
              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-card)] hover:bg-primary-hover transition-colors">
                <Upload className="h-4 w-4" />
                {uploading
                  ? "Compressing & uploading proof..."
                  : `Upload ${nextPaymentStage.toUpperCase()} Transfer Proof`}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadProof}
                  disabled={uploading}
                />
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History Ledger */}
      <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="font-serif text-lg font-medium">
            Payment History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {order.payments.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No transfer proof submitted yet.
            </p>
          ) : (
            order.payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted p-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-medium">
                    <span className="uppercase">{pay.payment_stage}</span>
                    <span>· {formatIdr(pay.amount)}</span>
                    <Badge variant="outline" className="capitalize">
                      {pay.status.replace("_", " ")}
                    </Badge>
                  </div>
                  {pay.rejection_reason && (
                    <div className="text-destructive">
                      Rejected: {pay.rejection_reason} — please upload a new
                      proof above.
                    </div>
                  )}
                  {pay.status === "verified" && (
                    <div className="inline-flex items-center gap-1 text-success-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </div>
                  )}
                </div>
                {pay.proof_url && (
                  <a
                    href={pay.proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline"
                  >
                    View Proof
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Items Summary */}
      <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="font-serif text-lg font-medium">
            Order Items
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span>
                {item.product_name_snapshot} × {item.quantity}
              </span>
              <span className="font-medium">{formatIdr(item.line_total)}</span>
            </div>
          ))}
          {order.discount_amount > 0 && (
            <div className="flex justify-between text-success-foreground text-xs">
              <span>Voucher Discount</span>
              <span>−{formatIdr(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <span>Total</span>
            <span>{formatIdr(order.total_amount)}</span>
          </div>
          {order.payment_plan === "dp" && (
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Remaining Balance</span>
              <span>{formatIdr(order.remaining_amount_due)}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
