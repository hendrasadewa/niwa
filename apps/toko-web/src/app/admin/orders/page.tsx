"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Plus, Truck, X } from "lucide-react";
import { EmptyState, PageHeader, Skeleton, Switch } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  OrderDto,
  OrderPaymentDto,
  OrderShipmentDto,
  OrderStatus,
  ProductDto,
  ShipmentMethod,
  ShipmentStatus,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { formatDateTime, formatIdr, ORDER_STATUS_META } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AdminOrdersPage() {
  const { activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [rejectTarget, setRejectTarget] = React.useState<{
    payment: OrderPaymentDto;
    orderNumber: string;
  } | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [manualOpen, setManualOpen] = React.useState(false);

  // Offline/WhatsApp manual order form
  const [custName, setCustName] = React.useState("");
  const [custPhone, setCustPhone] = React.useState("");
  const [channel, setChannel] = React.useState<"whatsapp" | "offline">(
    "whatsapp"
  );
  const [selectedProdId, setSelectedProdId] = React.useState("");
  const [selectedVariantId, setSelectedVariantId] = React.useState("");
  const [qty, setQty] = React.useState("1");
  const [markAsPaid, setMarkAsPaid] = React.useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "admin-orders", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ orders: OrderDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/orders`
      ),
  });

  const { data: productsData } = useQuery({
    queryKey: ["toko", "admin-products", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ products: ProductDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products`
      ),
  });

  const verifyMutation = useMutation({
    mutationFn: (vars: {
      paymentId: string;
      decision: "verified" | "rejected";
      rejection_reason?: string;
    }) =>
      apiClient.post(
        `/api/v1/admin/stores/${activeStore!.id}/payments/${vars.paymentId}/verify`,
        {
          decision: vars.decision,
          ...(vars.rejection_reason
            ? { rejection_reason: vars.rejection_reason }
            : {}),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-orders", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "sales-report", activeStore?.id],
      });
      setRejectTarget(null);
      setRejectionReason("");
      toast({ title: "Payment updated" });
    },
    onError: (err) =>
      toast({
        title: "Verification failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const statusMutation = useMutation({
    mutationFn: (vars: {
      orderId: string;
      status: OrderStatus;
      tracking_number?: string | null;
      courier?: string | null;
    }) =>
      apiClient.patch(
        `/api/v1/admin/stores/${activeStore!.id}/orders/${vars.orderId}/status`,
        {
          status: vars.status,
          ...(vars.tracking_number !== undefined
            ? { tracking_number: vars.tracking_number }
            : {}),
          ...(vars.courier !== undefined ? { courier: vars.courier } : {}),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-orders", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "sales-report", activeStore?.id],
      });
      toast({ title: "Order status updated" });
    },
    onError: (err) =>
      toast({
        title: "Status update failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const createShipmentMutation = useMutation({
    mutationFn: (vars: {
      orderId: string;
      method: ShipmentMethod;
      courier: string;
      tracking_number: string | null;
      notes: string | null;
    }) =>
      apiClient.post(
        `/api/v1/admin/stores/${activeStore!.id}/orders/${vars.orderId}/shipments`,
        {
          method: vars.method,
          courier: vars.courier,
          tracking_number: vars.tracking_number,
          notes: vars.notes,
          replace_active_shipment: true,
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-orders", activeStore?.id],
      });
      toast({ title: "Shipment recorded" });
    },
    onError: (err) =>
      toast({
        title: "Failed to save shipment",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const updateShipmentMutation = useMutation({
    mutationFn: (vars: {
      shipmentId: string;
      status?: ShipmentStatus;
      tracking_number?: string | null;
      notes?: string | null;
    }) =>
      apiClient.patch(
        `/api/v1/admin/stores/${activeStore!.id}/shipments/${vars.shipmentId}`,
        {
          ...(vars.status !== undefined ? { status: vars.status } : {}),
          ...(vars.tracking_number !== undefined
            ? { tracking_number: vars.tracking_number }
            : {}),
          ...(vars.notes !== undefined ? { notes: vars.notes } : {}),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-orders", activeStore?.id],
      });
      toast({ title: "Shipment updated" });
    },
    onError: (err) =>
      toast({
        title: "Shipment update failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const manualOrderMutation = useMutation({
    mutationFn: () => {
      const prod = (productsData?.products ?? []).find(
        (p) => p.id === selectedProdId
      );
      return apiClient.post(`/api/v1/admin/stores/${activeStore!.id}/orders`, {
        customer: { name: custName, phone: custPhone },
        channel,
        order_type: prod?.type ?? "ready_stock",
        items: [
          {
            product_id: selectedProdId,
            ...(selectedVariantId ? { variant_id: selectedVariantId } : {}),
            quantity: Number(qty) || 1,
          },
        ],
        payment_plan: "full",
        mark_as_paid: markAsPaid,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-orders", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "sales-report", activeStore?.id],
      });
      setManualOpen(false);
      setCustName("");
      setCustPhone("");
      toast({ title: "Offline/WhatsApp order logged" });
    },
    onError: (err) =>
      toast({
        title: "Failed to log order",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const orders = data?.orders ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders & Payment Verification"
        description="Review manual transfer/QRIS proofs (Full, DP, Settlement), update fulfillment statuses, and log offline WhatsApp orders."
        actions={
          <Button size="sm" onClick={() => setManualOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Log Offline / WA Order
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64 rounded-[var(--radius-xl)]" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Guest orders from your storefront and manually logged WhatsApp/offline orders will appear here."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const statusMeta = ORDER_STATUS_META[ord.status];
            return (
              <Card
                key={ord.id}
                className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]"
              >
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="font-mono text-base">
                          {ord.order_number}
                        </CardTitle>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <Badge variant="outline" className="capitalize">
                          {ord.channel}
                        </Badge>
                        <Badge variant="secondary">
                          {ord.order_type === "preorder"
                            ? "Pre-order"
                            : "Ready Stock"}
                        </Badge>
                      </div>
                      <CardDescription className="mt-1">
                        {ord.customer_name} · {ord.customer_phone} ·{" "}
                        {formatDateTime(ord.created_at)}
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                      <Select
                        value={ord.status}
                        onValueChange={(val) =>
                          statusMutation.mutate({
                            orderId: ord.id,
                            status: val as OrderStatus,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 w-[165px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending_payment">
                            Pending Payment
                          </SelectItem>
                          <SelectItem value="dp_paid">DP Paid</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="in_production">
                            In Production
                          </SelectItem>
                          <SelectItem value="ready_to_ship">
                            Ready to Ship
                          </SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      {activeStore && (
                        <Button variant="ghost" size="sm" asChild>
                          <a
                            href={`/store/${activeStore.slug}/orders/${ord.order_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open guest tracking URL"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted p-3 text-sm">
                    <div className="space-y-1">
                      {ord.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span>
                            {item.product_name_snapshot}
                            {item.variant_label_snapshot &&
                            item.variant_label_snapshot !== "Default"
                              ? ` (${item.variant_label_snapshot})`
                              : ""}
                            {item.product_code_snapshot ? (
                              <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                                [{item.product_code_snapshot}]
                              </span>
                            ) : null}{" "}
                            × {item.quantity}
                          </span>
                          <span className="font-medium">
                            {formatIdr(item.line_total)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-sm font-semibold">
                      <span>
                        Total ({ord.payment_plan === "dp" ? "DP Plan" : "Full"})
                      </span>
                      <span>{formatIdr(ord.total_amount)}</span>
                    </div>
                    {ord.payment_plan === "dp" && (
                      <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span>DP: {formatIdr(ord.dp_amount_due)}</span>
                        <span>
                          Remaining Due: {formatIdr(ord.remaining_amount_due)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Multi-stage Payment Ledger */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Payment Ledger ({ord.payments.length})
                    </div>
                    {ord.payments.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No payment proof uploaded yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {ord.payments.map((pay) => (
                          <div
                            key={pay.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border p-3 text-xs"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2 font-medium">
                                <span className="uppercase">
                                  {pay.payment_stage}
                                </span>
                                <span>· {formatIdr(pay.amount)}</span>
                                <Badge variant="secondary" className="uppercase">
                                  {pay.payment_method.replace("_", " ")}
                                </Badge>
                                <Badge variant="outline" className="capitalize">
                                  {pay.status.replace("_", " ")}
                                </Badge>
                              </div>
                              {pay.payment_method === "cash" &&
                                pay.amount_tendered !== null && (
                                  <div className="text-[11px] text-muted-foreground">
                                    Cash: {formatIdr(pay.amount_tendered)} ·
                                    Change: {formatIdr(pay.change_amount ?? 0)}
                                  </div>
                                )}
                              {pay.rejection_reason && (
                                <div className="text-destructive">
                                  Rejected: {pay.rejection_reason}
                                </div>
                              )}
                              {pay.proof_url && (
                                <a
                                  href={pay.proof_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-primary underline"
                                >
                                  View Transfer Proof
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>

                            {pay.status === "pending_verification" && (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    verifyMutation.mutate({
                                      paymentId: pay.id,
                                      decision: "verified",
                                    })
                                  }
                                  disabled={verifyMutation.isPending}
                                >
                                  <Check className="mr-1 h-3.5 w-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() =>
                                    setRejectTarget({
                                      payment: pay,
                                      orderNumber: ord.order_number,
                                    })
                                  }
                                >
                                  <X className="mr-1 h-3.5 w-3.5" />
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {ord.status !== "cancelled" && (
                    <OrderShipmentHistoryPanel
                      order={ord}
                      isPending={
                        createShipmentMutation.isPending ||
                        updateShipmentMutation.isPending
                      }
                      onCreate={(payload) =>
                        createShipmentMutation.mutate({
                          orderId: ord.id,
                          ...payload,
                        })
                      }
                      onUpdateStatus={(shipmentId, status) =>
                        updateShipmentMutation.mutate({ shipmentId, status })
                      }
                    />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Reject Payment Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">
              Reject Payment — {rejectTarget?.orderNumber}
            </DialogTitle>
            <DialogDescription>
              The buyer will see this reason on their order tracking page and
              can upload a new transfer proof.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Rejection Reason</Label>
            <Input
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Transfer amount does not match or image is blurry"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={
                !rejectionReason.trim() || verifyMutation.isPending || !rejectTarget
              }
              onClick={() =>
                rejectTarget &&
                verifyMutation.mutate({
                  paymentId: rejectTarget.payment.id,
                  decision: "rejected",
                  rejection_reason: rejectionReason,
                })
              }
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Offline / WhatsApp Order Dialog */}
      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">
              Log Offline / WhatsApp Order
            </DialogTitle>
            <DialogDescription>
              Record manual orders into the same revenue & COGS snapshot ledger.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Customer Name</Label>
                <Input
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="Buyer name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp / Phone</Label>
                <Input
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="62812..."
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Channel</Label>
                <Select
                  value={channel}
                  onValueChange={(v) => setChannel(v as "whatsapp" | "offline")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="offline">Offline / Pop-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Product</Label>
              <Select
                value={selectedProdId}
                onValueChange={(val) => {
                  setSelectedProdId(val);
                  const prod = (productsData?.products ?? []).find(
                    (p) => p.id === val
                  );
                  const defVar =
                    prod?.variants.find((v) => v.is_default) ??
                    prod?.variants[0];
                  setSelectedVariantId(defVar?.id ?? "");
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose product" />
                </SelectTrigger>
                <SelectContent>
                  {(productsData?.products ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.product_code ? `[${p.product_code}] ` : ""}
                      {p.name} ({formatIdr(p.min_price)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(() => {
              const prod = (productsData?.products ?? []).find(
                (p) => p.id === selectedProdId
              );
              if (!prod || prod.variants.length <= 1) return null;
              return (
                <div className="space-y-1.5">
                  <Label>Variant</Label>
                  <Select
                    value={selectedVariantId}
                    onValueChange={setSelectedVariantId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose variant" />
                    </SelectTrigger>
                    <SelectContent>
                      {prod.variants.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.label} ({formatIdr(v.current_price)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })()}
            <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-border bg-surface-muted p-3">
              <div>
                <div className="text-sm font-medium">Mark as Paid</div>
                <div className="text-xs text-muted-foreground">
                  Immediately record verified payment for revenue reporting
                </div>
              </div>
              <Switch
                checked={markAsPaid}
                onChange={(e) => setMarkAsPaid(e.target.checked)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => manualOrderMutation.mutate()}
              disabled={
                manualOrderMutation.isPending ||
                !custName ||
                !custPhone ||
                !selectedProdId
              }
            >
              {manualOrderMutation.isPending ? "Saving..." : "Log Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderShipmentHistoryPanel({
  order,
  isPending,
  onCreate,
  onUpdateStatus,
}: {
  order: OrderDto;
  isPending: boolean;
  onCreate: (payload: {
    method: ShipmentMethod;
    courier: string;
    tracking_number: string | null;
    notes: string | null;
  }) => void;
  onUpdateStatus: (shipmentId: string, status: ShipmentStatus) => void;
}) {
  const [method, setMethod] = React.useState<ShipmentMethod>("courier");
  const [courier, setCourier] = React.useState("");
  const [trackingNumber, setTrackingNumber] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const shipments: OrderShipmentDto[] = order.shipments ?? [];
  const hasActive = shipments.some(
    (s) =>
      s.superseded_by_shipment_id === null &&
      (s.status === "preparing" || s.status === "shipped")
  );

  return (
    <div className="space-y-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Truck className="h-3.5 w-3.5" />
          Shipment History ({shipments.length})
        </div>
      </div>

      {shipments.length > 0 && (
        <div className="space-y-2">
          {shipments.map((shp) => {
            const isActive =
              shp.superseded_by_shipment_id === null &&
              (shp.status === "preparing" || shp.status === "shipped");
            return (
              <div
                key={shp.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border p-2.5 text-xs ${
                  isActive
                    ? "border-primary/40 bg-surface"
                    : "border-border/70 bg-surface/60 opacity-80"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <Badge variant="secondary" className="capitalize">
                      {shp.method}
                    </Badge>
                    <span>{shp.courier}</span>
                    {shp.tracking_number && (
                      <span className="font-mono text-foreground">
                        · {shp.tracking_number}
                      </span>
                    )}
                    <Badge variant="outline" className="capitalize">
                      {shp.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {formatDateTime(shp.created_at)}
                    {shp.notes ? ` · ${shp.notes}` : ""}
                  </div>
                </div>
                {isActive && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      disabled={isPending}
                      onClick={() => onUpdateStatus(shp.id, "delivered")}
                    >
                      Delivered
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-destructive"
                      disabled={isPending}
                      onClick={() => onUpdateStatus(shp.id, "failed")}
                    >
                      Failed
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-2 pt-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!courier.trim()) return;
          onCreate({
            method,
            courier: courier.trim(),
            tracking_number: trackingNumber.trim() || null,
            notes: notes.trim() || null,
          });
          setCourier("");
          setTrackingNumber("");
          setNotes("");
        }}
      >
        <div className="w-[125px] space-y-1">
          <Label className="text-[11px] text-muted-foreground">Method</Label>
          <Select
            value={method}
            onValueChange={(val) => setMethod(val as ShipmentMethod)}
          >
            <SelectTrigger className="h-8 bg-surface text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="courier">Courier</SelectItem>
              <SelectItem value="instant">Instant</SelectItem>
              <SelectItem value="pickup">Pickup</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[130px] flex-1 space-y-1">
          <Label className="text-[11px] text-muted-foreground">Courier</Label>
          <Input
            className="h-8 bg-surface text-xs"
            placeholder="JNE REG / Gojek Instant"
            value={courier}
            onChange={(e) => setCourier(e.target.value)}
          />
        </div>
        <div className="min-w-[150px] flex-1 space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Tracking / Resi
          </Label>
          <Input
            className="h-8 bg-surface font-mono text-xs"
            placeholder="Optional resi or link"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
          />
        </div>
        <div className="min-w-[140px] flex-1 space-y-1">
          <Label className="text-[11px] text-muted-foreground">Note</Label>
          <Input
            className="h-8 bg-surface text-xs"
            placeholder={hasActive ? "Reason for change" : "Optional note"}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          className="h-8"
          disabled={isPending || !courier.trim()}
        >
          {hasActive ? "Replace Shipment" : "Add Shipment"}
        </Button>
      </form>
    </div>
  );
}
