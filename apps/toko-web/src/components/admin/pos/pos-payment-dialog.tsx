"use client";

import * as React from "react";
import { Banknote, Building2, CreditCard, QrCode } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from "@niwa/ui/primitives";
import type { PaymentMethod, StoreDto } from "@niwa/toko-validators";
import { formatIdr } from "@/lib/format";

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "qris", label: "QRIS", icon: QrCode },
  { id: "bank_transfer", label: "Transfer", icon: Building2 },
  { id: "card", label: "Card / EDC", icon: CreditCard },
];

function getQuickCashAmounts(total: number): number[] {
  const candidates = new Set<number>([total]);
  const presets = [10_000, 20_000, 50_000, 100_000, 150_000, 200_000, 500_000];
  for (const p of presets) {
    if (p > total) candidates.add(p);
  }
  const next50k = Math.ceil(total / 50_000) * 50_000;
  if (next50k > total) candidates.add(next50k);
  return Array.from(candidates)
    .sort((a, b) => a - b)
    .slice(0, 5);
}

export function PosPaymentDialog({
  open,
  onOpenChange,
  totalAmount,
  store,
  qrisSrc,
  isSubmitting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totalAmount: number;
  store: StoreDto | null;
  qrisSrc: string | null;
  isSubmitting: boolean;
  onConfirm: (params: {
    paymentMethod: PaymentMethod;
    amountTendered: number | null;
  }) => void;
}) {
  const [method, setMethod] = React.useState<PaymentMethod>("cash");
  const [tenderedInput, setTenderedInput] = React.useState<string>(() =>
    String(totalAmount)
  );
  const [prevOpen, setPrevOpen] = React.useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setMethod("cash");
      setTenderedInput(String(totalAmount));
    }
  }

  const parsedTendered = React.useMemo(() => {
    const cleaned = tenderedInput.replace(/\D+/g, "");
    if (!cleaned) return 0;
    return Number.parseInt(cleaned, 10) || 0;
  }, [tenderedInput]);

  const changeAmount = parsedTendered - totalAmount;
  const canConfirmCash = parsedTendered >= totalAmount;
  const canConfirm = method === "cash" ? canConfirmCash : true;
  const quickAmounts = React.useMemo(
    () => getQuickCashAmounts(totalAmount),
    [totalAmount]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif">Collect Payment</DialogTitle>
          <DialogDescription>
            Choose payment method and confirm payment received at the booth.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Total Banner */}
          <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-surface-muted px-4 py-3">
            <span className="text-sm font-medium text-muted-foreground">
              Total Due
            </span>
            <span className="font-mono text-2xl font-bold text-foreground">
              {formatIdr(totalAmount)}
            </span>
          </div>

          {/* Payment Method Grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PAYMENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = method === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-3 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cash Calculator */}
          {method === "cash" && (
            <div className="space-y-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-4">
              <div className="space-y-1.5">
                <Label htmlFor="pos-cash-tendered">Cash Received (IDR)</Label>
                <Input
                  id="pos-cash-tendered"
                  inputMode="numeric"
                  className="font-mono text-lg"
                  value={tenderedInput}
                  onChange={(e) => setTenderedInput(e.target.value)}
                  placeholder={String(totalAmount)}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {quickAmounts.map((amt) => (
                  <Button
                    key={amt}
                    type="button"
                    size="sm"
                    variant={parsedTendered === amt ? "default" : "outline"}
                    className="h-8 font-mono text-xs"
                    onClick={() => setTenderedInput(String(amt))}
                  >
                    {amt === totalAmount ? "Exact" : formatIdr(amt)}
                  </Button>
                ))}
              </div>

              <div
                className={`flex items-center justify-between rounded-[var(--radius-md)] border px-3.5 py-2.5 text-sm ${
                  canConfirmCash
                    ? "border-success-border bg-success-soft text-success-foreground"
                    : "border-danger-border bg-danger-soft text-danger-foreground"
                }`}
              >
                <span className="font-medium">
                  {canConfirmCash ? "Change Due" : "Short By"}
                </span>
                <span className="font-mono text-lg font-bold">
                  {formatIdr(Math.abs(changeAmount))}
                </span>
              </div>
            </div>
          )}

          {/* QRIS Display */}
          {method === "qris" && (
            <div className="flex flex-col items-center space-y-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-4 text-center">
              {qrisSrc ? (
                <>
                  <div className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrisSrc}
                      alt={`${store?.name ?? "Store"} QRIS`}
                      className="h-56 w-56 object-contain"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Ask buyer to scan QRIS and pay{" "}
                    <strong className="font-mono text-foreground">
                      {formatIdr(totalAmount)}
                    </strong>
                    , then confirm below.
                  </p>
                </>
              ) : (
                <div className="py-6 text-xs text-muted-foreground">
                  No QRIS image uploaded yet. Upload your static QRIS in{" "}
                  <strong>Admin → Settings</strong> to display it here
                  (including offline). You can still record a QRIS payment now.
                </div>
              )}
            </div>
          )}

          {/* Bank Transfer Info */}
          {method === "bank_transfer" && (
            <div className="space-y-2 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-4 text-xs">
              {(store?.payment_instructions?.bank_accounts ?? []).length > 0 ? (
                <div className="space-y-1.5">
                  <div className="font-medium text-foreground">
                    Store Bank Accounts
                  </div>
                  {store!.payment_instructions.bank_accounts.map((acc, i) => (
                    <div
                      key={`${acc.bank_name}-${i}`}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] border border-border bg-surface px-3 py-2"
                    >
                      <span className="font-semibold">{acc.bank_name}</span>
                      <span className="font-mono">
                        {acc.account_number} · {acc.account_holder}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Confirm once you have verified the incoming bank transfer of{" "}
                  <strong className="font-mono text-foreground">
                    {formatIdr(totalAmount)}
                  </strong>
                  .
                </p>
              )}
            </div>
          )}

          {/* Card / EDC */}
          {method === "card" && (
            <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-4 text-xs text-muted-foreground">
              Process{" "}
              <strong className="font-mono text-foreground">
                {formatIdr(totalAmount)}
              </strong>{" "}
              on your EDC / card terminal, then confirm payment received.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!canConfirm || isSubmitting}
            onClick={() =>
              onConfirm({
                paymentMethod: method,
                amountTendered: method === "cash" ? parsedTendered : totalAmount,
              })
            }
          >
            {isSubmitting
              ? "Recording..."
              : `Confirm ${formatIdr(totalAmount)}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
