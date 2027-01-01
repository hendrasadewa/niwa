"use client";

import * as React from "react";
import { CheckCircle2, CloudOff, Copy, Printer, RotateCcw } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type { PaymentMethod } from "@niwa/toko-validators";
import { formatDateTime, formatIdr } from "@/lib/format";
import type { PosReceiptData } from "@/lib/pos-offline";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  qris: "QRIS",
  bank_transfer: "Bank Transfer",
  card: "Card / EDC",
  other: "Other",
};

export function PosReceiptPaper({ receipt }: { receipt: PosReceiptData }) {
  return (
    <div className="pos-receipt-printable mx-auto w-full max-w-[320px] rounded-[var(--radius-md)] border border-border bg-white p-5 font-mono text-xs text-black shadow-sm">
      <div className="text-center">
        <div className="text-sm font-bold uppercase tracking-wide">
          {receipt.storeName}
        </div>
        {receipt.storeWhatsapp ? (
          <div className="mt-0.5 text-[11px] text-neutral-600">
            WA: {receipt.storeWhatsapp}
          </div>
        ) : null}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-0.5 text-[11px]">
        <div className="flex justify-between gap-2">
          <span>Receipt</span>
          <span className="font-semibold">{receipt.orderNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Date</span>
          <span>{formatDateTime(receipt.soldAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Customer</span>
          <span className="truncate">{receipt.customerName}</span>
        </div>
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-2">
        {receipt.items.map((item, idx) => (
          <div key={`${item.productName}-${idx}`} className="space-y-0.5">
            <div className="font-medium leading-tight">
              {item.productName}
              {item.variantLabel && item.variantLabel !== "Default"
                ? ` (${item.variantLabel})`
                : ""}
            </div>
            <div className="flex justify-between text-[11px] text-neutral-700">
              <span>
                {item.quantity} × {formatIdr(item.unitPrice)}
              </span>
              <span className="font-semibold text-black">
                {formatIdr(item.lineTotal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatIdr(receipt.subtotal)}</span>
        </div>
        {receipt.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>
              Discount{receipt.voucherCode ? ` (${receipt.voucherCode})` : ""}
            </span>
            <span>-{formatIdr(receipt.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 text-sm font-bold">
          <span>TOTAL</span>
          <span>{formatIdr(receipt.totalAmount)}</span>
        </div>
        {receipt.orderType === "preorder" && receipt.paymentPlan === "dp" && (
          <>
            <div className="flex justify-between text-[11px] font-semibold">
              <span>DP Paid Now</span>
              <span>{formatIdr(receipt.amountPaidNow ?? receipt.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-neutral-700">
              <span>Remaining Due</span>
              <span>{formatIdr(receipt.remainingDue ?? 0)}</span>
            </div>
          </>
        )}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span>Payment</span>
          <span className="font-semibold">
            {PAYMENT_METHOD_LABELS[receipt.paymentMethod]}
          </span>
        </div>
        {receipt.paymentMethod === "cash" && receipt.amountTendered !== null && (
          <>
            <div className="flex justify-between">
              <span>Cash Tendered</span>
              <span>{formatIdr(receipt.amountTendered)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Change</span>
              <span>{formatIdr(receipt.changeAmount ?? 0)}</span>
            </div>
          </>
        )}
      </div>

      {receipt.notes ? (
        <>
          <div className="my-3 border-t border-dashed border-neutral-400" />
          <div className="text-[11px] text-neutral-700">
            Note: {receipt.notes}
          </div>
        </>
      ) : null}

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="text-center text-[11px] text-neutral-600">
        {receipt.orderType === "preorder"
          ? "Pre-order recorded! Use your tracking link to choose Self-Pickup or Shipping when ready."
          : "Thank you for your purchase!"}
      </div>
    </div>
  );
}

export function PosReceiptDialog({
  receipt,
  open,
  onOpenChange,
  onNewSale,
}: {
  receipt: PosReceiptData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNewSale?: () => void;
}) {
  const { toast } = useToast();
  if (!receipt) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="font-serif">
              {receipt.orderType === "preorder"
                ? "Pre-order Recorded"
                : "Sale Complete"}
            </DialogTitle>
            {receipt.synced ? (
              <Badge variant="outline" className="gap-1 text-xs">
                <CheckCircle2 className="h-3 w-3 text-success" />
                Synced
              </Badge>
            ) : (
              <Badge variant="secondary" className="gap-1 text-xs">
                <CloudOff className="h-3 w-3" />
                Queued Offline
              </Badge>
            )}
          </div>
          <DialogDescription>
            {receipt.orderType === "preorder"
              ? "Share the tracking link with the buyer so they can choose Self-Pickup or Shipping once ready."
              : receipt.synced
                ? "Order recorded and stock updated."
                : "Saved locally on this device. Will sync automatically when back online."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto py-2">
          <PosReceiptPaper receipt={receipt} />
        </div>

        {receipt.orderType === "preorder" && receipt.trackingUrl && (
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted p-2.5 text-xs">
            <span className="truncate font-mono text-[11px] text-muted-foreground">
              {receipt.trackingUrl}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 shrink-0 text-xs"
              onClick={() => {
                navigator.clipboard?.writeText(receipt.trackingUrl!);
                toast({ title: "Tracking link copied" });
              }}
            >
              <Copy className="mr-1 h-3 w-3" />
              Copy Link
            </Button>
          </div>
        )}

        <DialogFooter className="flex-row justify-between gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="mr-1.5 h-4 w-4" />
            Print Receipt
          </Button>
          <Button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onNewSale?.();
            }}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" />
            New Sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
