"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronUp,
  CloudOff,
  History,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  User,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { EmptyState, PageHeader, Skeleton } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  PaymentMethod,
  PaymentPlan,
  PreorderBatchDto,
  ProductDto,
  ProductVariantDto,
  PromotionDto,
} from "@niwa/toko-validators";
import { formatApiErrorMessage } from "@/lib/api";
import { formatDateTime, formatIdr } from "@/lib/format";
import {
  generateClientOrderId,
  generateLocalReceiptNumber,
  type PosReceiptData,
} from "@/lib/pos-offline";
import { usePosSync } from "@/hooks/use-pos-sync";
import { useAuth } from "@/providers/auth-provider";
import { PosPaymentDialog } from "@/components/admin/pos/pos-payment-dialog";
import {
  PAYMENT_METHOD_LABELS,
  PosReceiptDialog,
} from "@/components/admin/pos/pos-receipt";

interface PosCartLine {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  sku: string | null;
  baseUnitPrice: number;
  effectiveUnitPrice: number;
  quantity: number;
  maxStock: number;
}

function getActiveItemDiscountPrice(
  promotions: PromotionDto[],
  productId: string,
  basePrice: number,
  nowMs: number
): number {
  let best = basePrice;
  for (const promo of promotions) {
    if (!promo.is_active || promo.type !== "item_discount") continue;
    if (promo.target_product_id && promo.target_product_id !== productId) {
      continue;
    }
    const start = Date.parse(promo.starts_at);
    const end = Date.parse(promo.ends_at);
    if (Number.isFinite(start) && nowMs < start) continue;
    if (Number.isFinite(end) && nowMs > end) continue;
    const discount =
      promo.discount_type === "fixed"
        ? Math.min(basePrice, promo.discount_value)
        : Math.round((basePrice * promo.discount_value) / 100);
    const discounted = Math.max(0, basePrice - discount);
    if (discounted < best) best = discounted;
  }
  return best;
}

function evaluateVoucherOffline(
  promotions: PromotionDto[],
  code: string,
  subtotal: number
): { valid: boolean; discount: number; error?: string } {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { valid: false, discount: 0 };
  const nowMs = Date.now();
  const promo = promotions.find(
    (p) =>
      p.is_active &&
      p.type === "voucher" &&
      (p.code ?? "").toUpperCase() === normalized
  );
  if (!promo) {
    return { valid: false, discount: 0, error: "Voucher not found or inactive" };
  }
  const start = Date.parse(promo.starts_at);
  const end = Date.parse(promo.ends_at);
  if ((Number.isFinite(start) && nowMs < start) || (Number.isFinite(end) && nowMs > end)) {
    return { valid: false, discount: 0, error: "Voucher is outside its active period" };
  }
  if (promo.max_uses !== null && promo.used_count >= promo.max_uses) {
    return { valid: false, discount: 0, error: "Voucher usage limit reached" };
  }
  if (subtotal < promo.min_order_amount) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum order ${formatIdr(promo.min_order_amount)} required`,
    };
  }
  const discount =
    promo.discount_type === "fixed"
      ? Math.min(subtotal, promo.discount_value)
      : Math.round((subtotal * promo.discount_value) / 100);
  return { valid: true, discount };
}

export default function AdminPosPage() {
  const { activeStore } = useAuth();
  const { toast } = useToast();

  const {
    isOnline,
    store,
    products,
    promotions,
    preorderBatches,
    cachedAt,
    qrisSrc,
    pendingOrders,
    recentReceipts,
    pendingStockDeductions,
    isLoadingCatalog,
    isSyncing,
    refreshCatalog,
    syncPendingOrders,
    submitPosOrder,
  } = usePosSync(activeStore);

  const [posMode, setPosMode] = React.useState<"ready_stock" | "preorder">(
    "ready_stock"
  );
  const [activeBatchId, setActiveBatchId] = React.useState<string | null>(null);
  const [posPaymentPlan, setPosPaymentPlan] =
    React.useState<PaymentPlan>("full");
  const [search, setSearch] = React.useState("");
  const [activeTag, setActiveTag] = React.useState<string | null>(null);
  const [cart, setCart] = React.useState<PosCartLine[]>([]);
  const [variantPickerProduct, setVariantPickerProduct] =
    React.useState<ProductDto | null>(null);

  // Optional walk-in customer capture
  const [mobileCartExpanded, setMobileCartExpanded] = React.useState(false);
  const [showCustomerFields, setShowCustomerFields] = React.useState(false);
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [notes, setNotes] = React.useState("");

  // Optional voucher code
  const [voucherInput, setVoucherInput] = React.useState("");
  const [appliedVoucher, setAppliedVoucher] = React.useState<string | null>(
    null
  );

  // Dialogs
  const [paymentOpen, setPaymentOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [activeReceipt, setActiveReceipt] =
    React.useState<PosReceiptData | null>(null);
  const [receiptOpen, setReceiptOpen] = React.useState(false);
  const [queueOpen, setQueueOpen] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);

  // Ready-stock active products only
  const readyStockProducts = React.useMemo(
    () =>
      products.filter((p) => p.type === "ready_stock" && p.is_active),
    [products]
  );

  // Open pre-order batches paired with their active preorder product
  const openPreorderEntries = React.useMemo(() => {
    const productById = new Map(products.map((p) => [p.id, p]));
    return preorderBatches
      .filter((b) => b.status === "open")
      .map((batch) => ({
        batch,
        product: productById.get(batch.product_id) ?? null,
      }))
      .filter(
        (entry): entry is { batch: PreorderBatchDto; product: ProductDto } =>
          Boolean(entry.product && entry.product.is_active)
      );
  }, [preorderBatches, products]);

  const activeBatch = React.useMemo(
    () =>
      openPreorderEntries.find((e) => e.batch.id === activeBatchId)?.batch ??
      null,
    [openPreorderEntries, activeBatchId]
  );

  const activeCatalogProducts = React.useMemo(
    () =>
      posMode === "ready_stock"
        ? readyStockProducts
        : openPreorderEntries.map((e) => e.product),
    [posMode, readyStockProducts, openPreorderEntries]
  );

  const allTags = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of activeCatalogProducts) {
      for (const t of p.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [activeCatalogProducts]);

  const getAvailableStock = React.useCallback(
    (productId: string, variant: ProductVariantDto) => {
      if (posMode === "preorder") {
        const entry = openPreorderEntries.find(
          (e) => e.product.id === productId
        );
        if (!entry) return 0;
        if (entry.batch.max_quota === null) return 999;
        return Math.max(0, entry.batch.max_quota - entry.batch.reserved_qty);
      }
      const pendingQty =
        pendingStockDeductions.get(`${productId}:${variant.id}`) ?? 0;
      return Math.max(0, variant.stock_qty - pendingQty);
    },
    [posMode, openPreorderEntries, pendingStockDeductions]
  );

  const filteredProducts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCatalogProducts.filter((p) => {
      if (activeTag && !p.tags.includes(activeTag)) return false;
      if (!q) return true;
      if (p.name.toLowerCase().includes(q)) return true;
      if (p.product_code.toLowerCase().includes(q)) return true;
      return p.variants.some(
        (v) =>
          (v.sku ?? "").toLowerCase().includes(q) ||
          v.label.toLowerCase().includes(q)
      );
    });
  }, [activeCatalogProducts, search, activeTag]);

  const addVariantToCart = React.useCallback(
    (product: ProductDto, variant: ProductVariantDto) => {
      if (posMode === "preorder") {
        const entry = openPreorderEntries.find(
          (e) => e.product.id === product.id
        );
        if (!entry) return;
        if (activeBatchId && activeBatchId !== entry.batch.id && cart.length > 0) {
          toast({
            title: "One pre-order batch per order",
            description:
              "Clear the current pre-order cart before switching to another batch.",
            variant: "destructive",
          });
          return;
        }
        setActiveBatchId(entry.batch.id);
        if (!entry.batch.allow_dp) setPosPaymentPlan("full");
      }

      const available = getAvailableStock(product.id, variant);
      if (available <= 0) {
        toast({
          title: posMode === "preorder" ? "Quota full" : "Out of stock",
          description: `${product.name} (${variant.label}) has no remaining availability.`,
          variant: "destructive",
        });
        return;
      }

      const nowMs = Date.now();
      const baseUnitPrice = variant.current_price;
      const effectiveUnitPrice = getActiveItemDiscountPrice(
        promotions,
        product.id,
        baseUnitPrice,
        nowMs
      );

      setCart((prev) => {
        const existing = prev.find(
          (line) =>
            line.productId === product.id && line.variantId === variant.id
        );
        if (existing) {
          if (existing.quantity >= available) {
            toast({
              title: "Stock limit reached",
              description: `Only ${available} left for ${product.name} (${variant.label}).`,
              variant: "destructive",
            });
            return prev;
          }
          return prev.map((line) =>
            line.productId === product.id && line.variantId === variant.id
              ? { ...line, quantity: line.quantity + 1, maxStock: available }
              : line
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId: variant.id,
            productName: product.name,
            variantLabel: variant.label,
            sku: variant.sku,
            baseUnitPrice,
            effectiveUnitPrice,
            quantity: 1,
            maxStock: available,
          },
        ];
      });
    },
    [
      posMode,
      openPreorderEntries,
      activeBatchId,
      cart.length,
      getAvailableStock,
      promotions,
      toast,
    ]
  );

  const handleProductClick = (product: ProductDto) => {
    const activeVariants = product.variants.filter((v) => v.is_active);
    if (activeVariants.length === 0) return;
    if (activeVariants.length === 1) {
      addVariantToCart(product, activeVariants[0]!);
      return;
    }
    setVariantPickerProduct(product);
  };

  // Barcode / SKU Enter-to-add shortcut
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const q = search.trim().toLowerCase();
    if (!q) return;

    for (const p of readyStockProducts) {
      const exactVariant = p.variants.find(
        (v) => v.is_active && (v.sku ?? "").toLowerCase() === q
      );
      if (exactVariant) {
        addVariantToCart(p, exactVariant);
        setSearch("");
        return;
      }
      if (p.product_code.toLowerCase() === q) {
        const def =
          p.variants.find((v) => v.is_default && v.is_active) ??
          p.variants.find((v) => v.is_active);
        if (def) {
          addVariantToCart(p, def);
          setSearch("");
          return;
        }
      }
    }
  };

  const updateCartQty = (
    productId: string,
    variantId: string,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.productId !== productId || line.variantId !== variantId) {
            return line;
          }
          const next = line.quantity + delta;
          if (next <= 0) return null;
          if (next > line.maxStock) {
            toast({
              title: "Stock limit reached",
              description: `Only ${line.maxStock} available.`,
              variant: "destructive",
            });
            return line;
          }
          return { ...line, quantity: next };
        })
        .filter((l): l is PosCartLine => l !== null)
    );
  };

  const removeCartLine = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter(
        (line) =>
          !(line.productId === productId && line.variantId === variantId)
      )
    );
  };

  // Non-stackable discount calculation matching domain rules:
  // If a voucher is applied, base unit prices are used; otherwise item_discount prices apply.
  const subtotal = React.useMemo(
    () =>
      cart.reduce(
        (sum, line) =>
          sum +
          (appliedVoucher ? line.baseUnitPrice : line.effectiveUnitPrice) *
            line.quantity,
        0
      ),
    [cart, appliedVoucher]
  );

  const voucherEval = React.useMemo(() => {
    if (!appliedVoucher) return { valid: false, discount: 0 };
    return evaluateVoucherOffline(promotions, appliedVoucher, subtotal);
  }, [appliedVoucher, promotions, subtotal]);

  const discountAmount = voucherEval.valid ? voucherEval.discount : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const effectivePaymentPlan: PaymentPlan =
    posMode === "preorder" && activeBatch?.allow_dp ? posPaymentPlan : "full";
  const amountDueNow =
    posMode === "preorder" && effectivePaymentPlan === "dp" && activeBatch
      ? Math.round((totalAmount * (activeBatch.dp_percentage ?? 50)) / 100)
      : totalAmount;
  const remainingDue = Math.max(0, totalAmount - amountDueNow);
  const totalItemCount = cart.reduce((sum, l) => sum + l.quantity, 0);

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    const result = evaluateVoucherOffline(promotions, code, subtotal);
    if (!result.valid) {
      toast({
        title: "Invalid voucher",
        description: result.error ?? "Cannot apply voucher code",
        variant: "destructive",
      });
      return;
    }
    setAppliedVoucher(code);
    toast({
      title: `Voucher ${code} applied`,
      description: `Discount ${formatIdr(result.discount)}`,
    });
  };

  const resetSale = () => {
    setCart([]);
    setActiveBatchId(null);
    setPosPaymentPlan("full");
    setCustomerName("");
    setCustomerPhone("");
    setShowCustomerFields(false);
    setMobileCartExpanded(false);
    setNotes("");
    setVoucherInput("");
    setAppliedVoucher(null);
  };

  const handleConfirmPayment = async ({
    paymentMethod,
    amountTendered,
  }: {
    paymentMethod: PaymentMethod;
    amountTendered: number | null;
  }) => {
    if (!store || cart.length === 0) return;
    setIsSubmitting(true);

    const soldAt = new Date().toISOString();
    const clientOrderId = generateClientOrderId();
    const localReceiptNumber = generateLocalReceiptNumber(new Date(soldAt));

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const changeAmount =
      paymentMethod === "cash" && amountTendered !== null
        ? Math.max(0, amountTendered - amountDueNow)
        : 0;

    const receiptDraft: PosReceiptData = {
      clientOrderId,
      storeId: store.id,
      storeName: store.name,
      storeWhatsapp: store.whatsapp_number,
      orderNumber: localReceiptNumber,
      orderType: posMode,
      paymentPlan: effectivePaymentPlan,
      amountPaidNow: amountDueNow,
      remainingDue,
      trackingUrl: null,
      soldAt,
      customerName: trimmedName || "Walk-in Customer",
      customerPhone: trimmedPhone || null,
      items: cart.map((line) => {
        const unitPrice = appliedVoucher
          ? line.baseUnitPrice
          : line.effectiveUnitPrice;
        return {
          productName: line.productName,
          variantLabel: line.variantLabel,
          sku: line.sku,
          unitPrice,
          quantity: line.quantity,
          lineTotal: unitPrice * line.quantity,
        };
      }),
      subtotal,
      discountAmount,
      voucherCode: appliedVoucher,
      totalAmount,
      paymentMethod,
      amountTendered:
        paymentMethod === "cash"
          ? (amountTendered ?? amountDueNow)
          : amountDueNow,
      changeAmount,
      notes: notes.trim() || null,
      synced: false,
    };

    try {
      const res = await submitPosOrder(
        {
          client_order_id: clientOrderId,
          sold_at: soldAt,
          offline_queued: !isOnline,
          order_type: posMode,
          ...(posMode === "preorder" && activeBatchId
            ? {
                preorder_batch_id: activeBatchId,
                payment_plan: effectivePaymentPlan,
              }
            : { payment_plan: "full" }),
          ...(trimmedName || trimmedPhone
            ? {
                customer: {
                  name: trimmedName,
                  phone: trimmedPhone,
                },
              }
            : {}),
          items: cart.map((line) => ({
            product_id: line.productId,
            variant_id: line.variantId,
            quantity: line.quantity,
          })),
          payment_method: paymentMethod,
          amount_tendered:
            paymentMethod === "cash"
              ? (amountTendered ?? amountDueNow)
              : amountDueNow,
          voucher_code: appliedVoucher ?? "",
          notes: notes.trim(),
        },
        receiptDraft
      );

      setPaymentOpen(false);
      setActiveReceipt(res.receipt);
      setReceiptOpen(true);
      resetSale();

      if (res.mode === "offline") {
        toast({
          title: "Saved offline",
          description: "Receipt ready. Order will sync once back online.",
        });
      } else {
        toast({
          title: "Sale recorded",
          description: `Order ${res.receipt.orderNumber} completed.`,
        });
      }
    } catch (err) {
      toast({
        title: "Checkout failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Point of Sale (POS)"
        description="In-person & pop-up booth cashier. Works offline and syncs automatically when reconnected."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={`gap-1.5 px-2.5 py-1 text-xs ${
                isOnline
                  ? "border-success-border bg-success-soft text-success-foreground"
                  : "border-warning-border bg-warning-soft text-warning-foreground"
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              {isOnline ? "Online" : "Offline Mode"}
            </Badge>

            {pendingOrders.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setQueueOpen(true)}
              >
                <CloudOff className="mr-1.5 h-3.5 w-3.5" />
                {pendingOrders.length} Pending Sync
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() => setHistoryOpen(true)}
            >
              <History className="mr-1.5 h-3.5 w-3.5" />
              Receipts
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => void refreshCatalog()}
              disabled={!isOnline || isLoadingCatalog}
              title={
                cachedAt
                  ? `Last cached: ${formatDateTime(cachedAt)}`
                  : "Refresh catalog cache"
              }
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${isLoadingCatalog ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Catalog Picker (below sticky Current Sale on mobile/tablet, left on desktop) */}
        <div className="order-2 space-y-4 lg:order-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={posMode === "ready_stock" ? "default" : "outline"}
              className="h-8 rounded-full px-3.5 text-xs"
              onClick={() => {
                if (posMode === "ready_stock") return;
                resetSale();
                setActiveTag(null);
                setPosMode("ready_stock");
              }}
            >
              Ready Stock ({readyStockProducts.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={posMode === "preorder" ? "default" : "outline"}
              className="h-8 rounded-full px-3.5 text-xs"
              onClick={() => {
                if (posMode === "preorder") return;
                resetSale();
                setActiveTag(null);
                setShowCustomerFields(true);
                setPosMode("preorder");
              }}
            >
              Pre-order ({openPreorderEntries.length})
            </Button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search product, SKU, or scan barcode (Enter to add)..."
                className="pl-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={activeTag === null ? "default" : "outline"}
                className="h-7 rounded-full px-3 text-xs"
                onClick={() => setActiveTag(null)}
              >
                All
              </Button>
              {allTags.map((tag) => (
                <Button
                  key={tag}
                  type="button"
                  size="sm"
                  variant={activeTag === tag ? "default" : "outline"}
                  className="h-7 rounded-full px-3 text-xs"
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                >
                  {tag}
                </Button>
              ))}
            </div>
          )}

          {isLoadingCatalog && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-[var(--radius-lg)]" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              title={
                posMode === "preorder"
                  ? "No open pre-order batches"
                  : "No ready-stock products found"
              }
              description={
                posMode === "preorder"
                  ? "Open a pre-order batch in Pre-orders to accept offline pre-order payments at the POS."
                  : readyStockProducts.length === 0
                    ? "Add active ready-stock products in Products to sell them at the POS."
                    : "Try a different search term or tag filter."
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredProducts.map((product) => {
                const activeVariants = product.variants.filter(
                  (v) => v.is_active
                );
                const totalStock = activeVariants.reduce(
                  (sum, v) => sum + getAvailableStock(product.id, v),
                  0
                );
                const inCartQty = cart
                  .filter((c) => c.productId === product.id)
                  .reduce((sum, c) => sum + c.quantity, 0);
                const singleVariant =
                  activeVariants.length === 1 ? activeVariants[0]! : null;
                const outOfStock = totalStock <= 0;
                const thumb = product.image_urls[0] ?? null;

                return (
                  <div
                    key={product.id}
                    className={`group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border text-left transition-all ${
                      outOfStock
                        ? "border-border/60 bg-surface-muted/50 opacity-60"
                        : inCartQty > 0
                          ? "border-primary/60 bg-surface shadow-[var(--shadow-card)]"
                          : "border-border bg-surface shadow-[var(--shadow-card)] hover:border-primary/50"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleProductClick(product)}
                      className="flex flex-1 flex-col text-left disabled:cursor-not-allowed"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt={product.name}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <Package className="h-7 w-7 opacity-40" />
                          </div>
                        )}
                        {inCartQty > 0 && (
                          <span className="absolute right-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-xs font-bold text-primary-foreground shadow">
                            {inCartQty}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-3 pb-2">
                        <div>
                          <div className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
                            {product.name}
                          </div>
                          {activeVariants.length > 1 && (
                            <div className="mt-0.5 text-[11px] text-muted-foreground">
                              {activeVariants.length} variants
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="font-mono text-sm font-semibold text-foreground">
                            {formatIdr(product.min_price)}
                          </span>
                          <Badge
                            variant={outOfStock ? "destructive" : "secondary"}
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {outOfStock ? "Sold out" : `${totalStock} left`}
                          </Badge>
                        </div>
                      </div>
                    </button>

                    {/* Quick Add / +/- Stepper Controls */}
                    <div className="px-3 pb-3 pt-1">
                      {singleVariant ? (
                        inCartQty > 0 ? (
                          <div className="flex items-center justify-between gap-1 rounded-[var(--radius-md)] border border-primary/40 bg-primary-soft/50 p-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 bg-surface hover:bg-surface-muted"
                              onClick={() =>
                                updateCartQty(product.id, singleVariant.id, -1)
                              }
                              aria-label={`Decrease ${product.name}`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <span className="font-mono text-xs font-bold text-foreground">
                              {inCartQty}
                            </span>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 bg-surface hover:bg-surface-muted"
                              disabled={inCartQty >= totalStock}
                              onClick={() =>
                                addVariantToCart(product, singleVariant)
                              }
                              aria-label={`Increase ${product.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 w-full text-xs font-medium"
                            disabled={outOfStock}
                            onClick={() =>
                              addVariantToCart(product, singleVariant)
                            }
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Add
                          </Button>
                        )
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant={inCartQty > 0 ? "default" : "outline"}
                          className="h-8 w-full text-xs font-medium"
                          disabled={outOfStock}
                          onClick={() => setVariantPickerProduct(product)}
                        >
                          <Plus className="mr-1 h-3.5 w-3.5" />
                          {inCartQty > 0
                            ? `Variants (${inCartQty})`
                            : "Choose Variant"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Cart & Checkout (sticky above catalog on mobile/tablet, right sidebar on desktop) */}
        <Card className="sticky top-[4.25rem] z-20 order-1 flex h-fit flex-col rounded-[var(--radius-xl)] border-border bg-surface/95 shadow-[var(--shadow-card)] backdrop-blur supports-[backdrop-filter]:bg-surface/90 lg:top-24 lg:order-2 lg:bg-surface">
          <CardHeader className={mobileCartExpanded ? "pb-3" : "py-3 lg:pb-3 lg:pt-6"}>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileCartExpanded((v) => !v)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left lg:pointer-events-none"
                aria-expanded={mobileCartExpanded}
              >
                <CardTitle className="flex items-center gap-2 font-serif text-base lg:text-lg">
                  <ShoppingBag className="h-4 w-4 shrink-0 text-primary" />
                  <span>Current Sale</span>
                  {totalItemCount > 0 && (
                    <Badge variant="secondary" className="font-mono text-xs">
                      {totalItemCount}
                    </Badge>
                  )}
                </CardTitle>
                {!mobileCartExpanded && (
                  <span className="ml-auto font-mono text-sm font-bold text-foreground lg:hidden">
                    {formatIdr(totalAmount)}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-1.5">
                {!mobileCartExpanded && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3 text-xs font-semibold lg:hidden"
                    disabled={cart.length === 0}
                    onClick={() => setPaymentOpen(true)}
                  >
                    Charge
                  </Button>
                )}

                {cart.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className={`h-7 px-2 text-xs text-muted-foreground ${
                      mobileCartExpanded ? "inline-flex" : "hidden lg:inline-flex"
                    }`}
                    onClick={resetSale}
                  >
                    Clear
                  </Button>
                )}

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 lg:hidden"
                  onClick={() => setMobileCartExpanded((v) => !v)}
                  aria-label={
                    mobileCartExpanded
                      ? "Collapse current sale"
                      : "Expand current sale"
                  }
                >
                  {mobileCartExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent
            className={`space-y-4 ${
              mobileCartExpanded
                ? "max-h-[65vh] overflow-y-auto lg:max-h-none lg:overflow-visible"
                : "hidden lg:block"
            }`}
          >
            {/* Walk-in Customer Toggle */}
            <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-medium">
                    {customerName.trim() || "Walk-in Customer"}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[11px]"
                  onClick={() => setShowCustomerFields((v) => !v)}
                >
                  {showCustomerFields ? "Hide" : "Add Buyer Info"}
                </Button>
              </div>
              {showCustomerFields && (
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Name (optional)"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="WA / Phone (optional)"
                    className="h-8 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Cart Lines */}
            {cart.length === 0 ? (
              <div className="rounded-[var(--radius-md)] border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
                Tap products to add them to the sale.
              </div>
            ) : (
              <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                {cart.map((line) => {
                  const unitPrice = appliedVoucher
                    ? line.baseUnitPrice
                    : line.effectiveUnitPrice;
                  return (
                    <div
                      key={`${line.productId}:${line.variantId}`}
                      className="flex items-start justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted/40 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-foreground">
                          {line.productName}
                        </div>
                        {line.variantLabel !== "Default" && (
                          <div className="text-[11px] text-muted-foreground">
                            {line.variantLabel}
                          </div>
                        )}
                        <div className="mt-1 font-mono text-xs text-muted-foreground">
                          {formatIdr(unitPrice)} × {line.quantity} ={" "}
                          <strong className="text-foreground">
                            {formatIdr(unitPrice * line.quantity)}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() =>
                            updateCartQty(line.productId, line.variantId, -1)
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center font-mono text-xs font-semibold">
                          {line.quantity}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() =>
                            updateCartQty(line.productId, line.variantId, 1)
                          }
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() =>
                            removeCartLine(line.productId, line.variantId)
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Voucher & Notes */}
            {cart.length > 0 && (
              <div className="space-y-2 border-t border-border pt-3">
                {appliedVoucher ? (
                  <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-success-border bg-success-soft px-2.5 py-1.5 text-xs text-success-foreground">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Tag className="h-3.5 w-3.5" />
                      {appliedVoucher} (-{formatIdr(discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherInput("");
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <Input
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      placeholder="Voucher code (optional)"
                      className="h-8 text-xs uppercase"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={handleApplyVoucher}
                      disabled={!voucherInput.trim()}
                    >
                      Apply
                    </Button>
                  </div>
                )}

                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Receipt note (optional)"
                  className="h-8 text-xs"
                />
              </div>
            )}

            {/* Totals & Charge CTA */}
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono">{formatIdr(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-xs text-success-foreground">
                  <span>Discount</span>
                  <span className="font-mono">
                    -{formatIdr(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-bold">
                <span>Total</span>
                <span className="font-mono">{formatIdr(totalAmount)}</span>
              </div>

              {posMode === "preorder" && activeBatch?.allow_dp && cart.length > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-2 text-xs">
                  <span className="font-medium">Payment Plan</span>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={posPaymentPlan === "full" ? "default" : "outline"}
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => setPosPaymentPlan("full")}
                    >
                      Full
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={posPaymentPlan === "dp" ? "default" : "outline"}
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => setPosPaymentPlan("dp")}
                    >
                      DP {activeBatch.dp_percentage ?? 50}%
                    </Button>
                  </div>
                </div>
              )}

              {posMode === "preorder" && cart.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Pre-order fulfillment stays undecided — buyer chooses Pickup
                  or Shipping via the tracking link on their receipt.
                </p>
              )}

              <Button
                type="button"
                size="lg"
                className="mt-2 w-full font-semibold"
                disabled={cart.length === 0}
                onClick={() => setPaymentOpen(true)}
              >
                {posMode === "preorder" && effectivePaymentPlan === "dp"
                  ? `Charge DP ${formatIdr(amountDueNow)}`
                  : `Charge ${formatIdr(amountDueNow)}`}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Multi-variant Picker Dialog */}
      <Dialog
        open={Boolean(variantPickerProduct)}
        onOpenChange={(open) => !open && setVariantPickerProduct(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {variantPickerProduct?.name}
            </DialogTitle>
            <DialogDescription>Select a variant to add to cart.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(variantPickerProduct?.variants ?? [])
              .filter((v) => v.is_active)
              .map((variant) => {
                const avail = variantPickerProduct
                  ? getAvailableStock(variantPickerProduct.id, variant)
                  : 0;
                const variantInCart = variantPickerProduct
                  ? (cart.find(
                      (c) =>
                        c.productId === variantPickerProduct.id &&
                        c.variantId === variant.id
                    )?.quantity ?? 0)
                  : 0;

                return (
                  <div
                    key={variant.id}
                    className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border p-3 text-sm ${
                      avail <= 0
                        ? "border-border/60 bg-surface-muted opacity-50"
                        : variantInCart > 0
                          ? "border-primary/60 bg-primary-soft/30"
                          : "border-border bg-surface"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{variant.label}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground">
                          {formatIdr(variant.current_price)}
                        </span>
                        <span>· {avail > 0 ? `${avail} left` : "Sold out"}</span>
                        {variant.sku && (
                          <span className="font-mono">· {variant.sku}</span>
                        )}
                      </div>
                    </div>

                    {variantInCart > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() =>
                            variantPickerProduct &&
                            updateCartQty(
                              variantPickerProduct.id,
                              variant.id,
                              -1
                            )
                          }
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="w-6 text-center font-mono text-xs font-bold">
                          {variantInCart}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          disabled={variantInCart >= avail}
                          onClick={() =>
                            variantPickerProduct &&
                            addVariantToCart(variantPickerProduct, variant)
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs"
                        disabled={avail <= 0}
                        onClick={() =>
                          variantPickerProduct &&
                          addVariantToCart(variantPickerProduct, variant)
                        }
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Add
                      </Button>
                    )}
                  </div>
                );
              })}
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => setVariantPickerProduct(null)}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <PosPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        totalAmount={amountDueNow}
        store={store}
        qrisSrc={qrisSrc}
        isSubmitting={isSubmitting}
        onConfirm={handleConfirmPayment}
      />

      {/* Printable Receipt Dialog */}
      <PosReceiptDialog
        receipt={activeReceipt}
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
      />

      {/* Pending Offline Sync Queue Dialog */}
      <Dialog open={queueOpen} onOpenChange={setQueueOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Pending Offline Orders ({pendingOrders.length})
            </DialogTitle>
            <DialogDescription>
              Orders recorded offline are stored safely on this device and sync
              automatically once internet is restored.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[50vh] space-y-2 overflow-y-auto">
            {pendingOrders.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                All POS orders are synced.
              </p>
            ) : (
              pendingOrders.map((item) => (
                <div
                  key={item.clientOrderId}
                  className="flex items-start justify-between gap-3 rounded-[var(--radius-md)] border border-border p-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 font-mono font-semibold">
                      <span>{item.localReceiptNumber}</span>
                      <Badge
                        variant={
                          item.status === "failed" ? "destructive" : "secondary"
                        }
                        className="capitalize"
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {formatDateTime(item.createdAt)} ·{" "}
                      {PAYMENT_METHOD_LABELS[item.receipt.paymentMethod]} ·{" "}
                      {formatIdr(item.receipt.totalAmount)}
                    </div>
                    {item.error && (
                      <div className="text-destructive">{item.error}</div>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setActiveReceipt(item.receipt);
                      setQueueOpen(false);
                      setReceiptOpen(true);
                    }}
                  >
                    Receipt
                  </Button>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setQueueOpen(false)}>
              Close
            </Button>
            <Button
              disabled={!isOnline || isSyncing || pendingOrders.length === 0}
              onClick={async () => {
                const res = await syncPendingOrders();
                toast({
                  title: "Sync finished",
                  description: `${res.synced} synced${res.failed > 0 ? `, ${res.failed} failed` : ""}.`,
                });
              }}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
              />
              {isSyncing ? "Syncing..." : "Sync Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recent Receipts History Dialog (for Reprinting) */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">Recent POS Receipts</DialogTitle>
            <DialogDescription>
              Stored locally on this device so you can reprint any booth receipt
              even while offline.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[55vh] space-y-2 overflow-y-auto">
            {recentReceipts.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No POS receipts recorded on this device yet.
              </p>
            ) : (
              recentReceipts.map((r) => (
                <div
                  key={r.clientOrderId}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border p-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 font-mono font-semibold">
                      <span>{r.orderNumber}</span>
                      <Badge
                        variant={r.synced ? "outline" : "secondary"}
                        className="text-[10px]"
                      >
                        {r.synced ? "Synced" : "Offline"}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {formatDateTime(r.soldAt)} · {r.customerName} ·{" "}
                      {PAYMENT_METHOD_LABELS[r.paymentMethod]}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">
                      {formatIdr(r.totalAmount)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => {
                        setActiveReceipt(r);
                        setHistoryOpen(false);
                        setReceiptOpen(true);
                      }}
                    >
                      View / Print
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
