"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarClock, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { EmptyState } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import { BackLink } from "@niwa/ui/templates";
import type {
  OrderDto,
  PaymentPlan,
  PreorderBatchDto,
  ProductDto,
  StoreDto,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { formatIdr } from "@/lib/format";
import { useCart } from "@/providers/cart-provider";

export function CheckoutClient({
  store,
  selectedBatch,
  batchProduct = null,
  initialVariantId = null,
}: {
  store: StoreDto;
  selectedBatch: PreorderBatchDto | null;
  batchProduct?: ProductDto | null;
  initialVariantId?: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { getItems, updateQuantity, removeItem, clearStoreCart } = useCart();

  const isPreorder = Boolean(selectedBatch);
  const cartItems = getItems(store.slug);

  const batchActiveVariants = React.useMemo(
    () => (batchProduct?.variants ?? []).filter((v) => v.is_active),
    [batchProduct?.variants]
  );

  const [selectedPoVariantId, setSelectedPoVariantId] = React.useState<string>(
    () => {
      if (
        initialVariantId &&
        batchActiveVariants.some((v) => v.id === initialVariantId)
      ) {
        return initialVariantId;
      }
      return (
        batchActiveVariants.find((v) => v.is_default)?.id ??
        batchActiveVariants[0]?.id ??
        ""
      );
    }
  );

  const selectedPoVariant = React.useMemo(
    () =>
      batchActiveVariants.find((v) => v.id === selectedPoVariantId) ??
      batchActiveVariants[0] ??
      null,
    [batchActiveVariants, selectedPoVariantId]
  );

  const [poQty, setPoQty] = React.useState(1);
  const [paymentPlan, setPaymentPlan] = React.useState<PaymentPlan>("full");
  const [voucherCode, setVoucherCode] = React.useState("");
  const [appliedVoucher, setAppliedVoucher] = React.useState<{
    code: string;
    discount_amount: number;
  } | null>(null);
  const [validatingVoucher, setValidatingVoucher] = React.useState(false);

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const preorderUnitPrice = selectedPoVariant
    ? (selectedPoVariant.discounted_price ?? selectedPoVariant.current_price)
    : (selectedBatch?.discounted_price ?? selectedBatch?.product_price ?? 0);

  const subtotal = isPreorder
    ? preorderUnitPrice * poQty
    : cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const discount = appliedVoucher?.discount_amount ?? 0;
  const total = Math.max(0, subtotal - discount);
  const dpAmount =
    isPreorder && paymentPlan === "dp" && selectedBatch?.allow_dp
      ? Math.round((total * (selectedBatch.dp_percentage ?? 50)) / 100)
      : 0;

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setValidatingVoucher(true);
    try {
      const res = await apiClient.post<{
        promotion: { code: string };
        discount_amount: number;
      }>(`/api/v1/public/stores/${store.slug}/vouchers/validate`, {
        code: voucherCode.trim().toUpperCase(),
        subtotal,
      });
      setAppliedVoucher({
        code: res.promotion.code,
        discount_amount: res.discount_amount,
      });
      toast({
        title: "Voucher applied",
        description: `Saved ${formatIdr(res.discount_amount)}`,
      });
    } catch (err) {
      setAppliedVoucher(null);
      toast({
        title: "Voucher invalid",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setValidatingVoucher(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let res: { order: OrderDto };
      if (isPreorder && selectedBatch) {
        res = await apiClient.post<{ order: OrderDto }>(
          `/api/v1/public/stores/${store.slug}/checkout/preorder`,
          {
            customer: { name, phone, email, address },
            preorder_batch_id: selectedBatch.id,
            ...(selectedPoVariant ? { variant_id: selectedPoVariant.id } : {}),
            quantity: poQty,
            payment_plan: paymentPlan,
            voucher_code: appliedVoucher?.code || undefined,
            notes,
          }
        );
      } else {
        res = await apiClient.post<{ order: OrderDto }>(
          `/api/v1/public/stores/${store.slug}/checkout/ready-stock`,
          {
            customer: { name, phone, email, address },
            items: cartItems.map((i) => ({
              product_id: i.productId,
              ...(i.variantId ? { variant_id: i.variantId } : {}),
              quantity: i.quantity,
            })),
            voucher_code: appliedVoucher?.code || undefined,
            notes,
          }
        );
        clearStoreCart(store.slug);
      }

      toast({
        title: "Order placed!",
        description: `Order ${res.order.order_number} created. Redirecting to payment & tracking...`,
      });
      router.push(`/store/${store.slug}/orders/${res.order.order_token}`);
    } catch (err) {
      toast({
        title: "Checkout failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isPreorder && cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your Ready Stock cart is empty"
          description={`Add ready-stock products from ${store.name}, or pick an open pre-order batch directly from the storefront.`}
          action={
            <Button asChild>
              <Link href={`/store/${store.slug}`}>Browse {store.name}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <BackLink variant="ghost" asChild>
          <Link href={`/store/${store.slug}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to {store.name}
          </Link>
        </BackLink>
        <Badge variant="secondary">
          {isPreorder ? "Pre-order Batch Checkout" : "Ready Stock Cart Checkout"}
        </Badge>
      </div>

      <form onSubmit={handleCheckout} className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {/* Items Summary */}
          <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl font-medium">
                {isPreorder ? "Pre-order Reservation" : "Ready Stock Cart"}
              </CardTitle>
              <CardDescription>
                {isPreorder
                  ? "Pre-order items are checked out separately per batch."
                  : "100% upfront payment; ships immediately after verification."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isPreorder && selectedBatch ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">
                        {selectedBatch.product_name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {selectedBatch.batch_name} · Est. Ship{" "}
                        {selectedBatch.estimated_ship_date}
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-xs text-primary">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {selectedBatch.remaining_quota === null
                          ? "Unlimited slots"
                          : `${selectedBatch.remaining_quota} slot(s) remaining`}
                      </div>
                    </div>
                    <div className="font-semibold">
                      {formatIdr(
                        selectedBatch.discounted_price ??
                          selectedBatch.product_price ??
                          0
                      )}
                    </div>
                  </div>

                  {batchActiveVariants.length > 1 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <Label className="text-xs">Selected Variant</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {batchActiveVariants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedPoVariantId(v.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                              selectedPoVariant?.id === v.id
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-surface hover:border-primary/60"
                            }`}
                          >
                            {v.color && (
                              <span
                                className="h-3 w-3 rounded-full border border-border/80"
                                style={{ backgroundColor: v.color.hex }}
                              />
                            )}
                            {v.label} ({formatIdr(v.discounted_price ?? v.current_price)})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <Label className="text-xs">Quantity</Label>
                    <div className="inline-flex items-center rounded-full border border-border bg-surface-muted">
                      <button
                        type="button"
                        className="px-3 py-1 text-sm"
                        onClick={() => setPoQty((q) => Math.max(1, q - 1))}
                      >
                        −
                      </button>
                      <span className="min-w-[2rem] text-center text-sm font-medium">
                        {poQty}
                      </span>
                      <button
                        type="button"
                        className="px-3 py-1 text-sm"
                        onClick={() =>
                          setPoQty((q) =>
                            Math.min(selectedBatch.remaining_quota ?? 100, q + 1)
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {selectedBatch.allow_dp && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <Label className="text-xs">Payment Option</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentPlan("full")}
                          className={`rounded-[var(--radius-md)] border p-3 text-left text-xs transition-colors ${
                            paymentPlan === "full"
                              ? "border-primary bg-primary-soft text-primary-soft-foreground"
                              : "border-border bg-surface-muted"
                          }`}
                        >
                          <div className="font-semibold">Pay 100% Upfront</div>
                          <div className="opacity-80">{formatIdr(total)}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentPlan("dp")}
                          className={`rounded-[var(--radius-md)] border p-3 text-left text-xs transition-colors ${
                            paymentPlan === "dp"
                              ? "border-primary bg-primary-soft text-primary-soft-foreground"
                              : "border-border bg-surface-muted"
                          }`}
                        >
                          <div className="font-semibold">
                            Pay {selectedBatch.dp_percentage ?? 50}% DP Now
                          </div>
                          <div className="opacity-80">
                            {formatIdr(
                              Math.round(
                                (total * (selectedBatch.dp_percentage ?? 50)) /
                                  100
                              )
                            )}{" "}
                            now
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {cartItems.map((item) => {
                    const itemKey = item.key ?? item.productId;
                    return (
                      <div
                        key={itemKey}
                        className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">
                            {item.name}
                          </div>
                          {item.variantLabel && (
                            <div className="text-xs text-muted-foreground">
                              Option: {item.variantLabel}
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {formatIdr(item.price)} each
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-full border border-border bg-surface-muted text-xs">
                            <button
                              type="button"
                              className="px-2.5 py-1"
                              onClick={() =>
                                updateQuantity(
                                  store.slug,
                                  itemKey,
                                  item.quantity - 1
                                )
                              }
                            >
                              −
                            </button>
                            <span className="px-2 font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              className="px-2.5 py-1"
                              onClick={() =>
                                updateQuantity(
                                  store.slug,
                                  itemKey,
                                  item.quantity + 1
                                )
                              }
                            >
                              +
                            </button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removeItem(store.slug, itemKey)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Guest Details */}
          <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl font-medium">
                Guest Buyer Details
              </CardTitle>
              <CardDescription>
                No account required. You&apos;ll receive a unique tracking link
                right after submitting.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="guest-name">Full Name</Label>
                  <Input
                    id="guest-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="guest-phone">WhatsApp Number</Label>
                  <Input
                    id="guest-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812..."
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="guest-email">Email (optional)</Label>
                <Input
                  id="guest-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="guest-address">Shipping Address</Label>
                <Textarea
                  id="guest-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address, district, city, postal code"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="guest-notes">Order Notes (optional)</Label>
                <Input
                  id="guest-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Grind size, gift note, delivery preference..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary & Voucher */}
        <div className="lg:col-span-2">
          <Card className="sticky top-20 rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl font-medium">
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Voucher Code (optional)</Label>
                <div className="flex gap-2">
                  <Input
                    value={voucherCode}
                    onChange={(e) =>
                      setVoucherCode(e.target.value.toUpperCase())
                    }
                    placeholder="e.g. SENJA10"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleApplyVoucher}
                    disabled={validatingVoucher || !voucherCode.trim()}
                  >
                    <Tag className="mr-1 h-3.5 w-3.5" />
                    Apply
                  </Button>
                </div>
                {appliedVoucher && (
                  <p className="text-xs text-success-foreground">
                    Applied <strong>{appliedVoucher.code}</strong> (−
                    {formatIdr(appliedVoucher.discount_amount)})
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-border pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatIdr(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-success-foreground">
                    <span>Voucher Discount</span>
                    <span>−{formatIdr(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 font-semibold text-base">
                  <span>Total</span>
                  <span>{formatIdr(total)}</span>
                </div>
                {dpAmount > 0 && (
                  <div className="rounded-[var(--radius-md)] bg-primary-soft p-2.5 text-xs text-primary-soft-foreground">
                    <div className="flex justify-between font-semibold">
                      <span>Due Now (DP)</span>
                      <span>{formatIdr(dpAmount)}</span>
                    </div>
                    <div className="mt-0.5 flex justify-between opacity-80">
                      <span>Remaining Settlement</span>
                      <span>{formatIdr(total - dpAmount)}</span>
                    </div>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Placing Order..." : "Place Guest Order"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
