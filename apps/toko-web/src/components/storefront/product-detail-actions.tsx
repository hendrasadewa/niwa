"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Check, ShoppingBag, Tag } from "lucide-react";
import { Progress } from "@niwa/ui/components";
import { Badge, Button, Card, CardContent } from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  PreorderBatchDto,
  ProductDto,
  ProductVariantDto,
} from "@niwa/toko-validators";
import { formatDateShort, formatIdr } from "@/lib/format";
import { useCart } from "@/providers/cart-provider";

export function ProductDetailActions({
  storeSlug,
  product,
  preorderBatches,
}: {
  storeSlug: string;
  product: ProductDto;
  preorderBatches: PreorderBatchDto[];
}) {
  const { addReadyStockItem } = useCart();
  const { toast } = useToast();

  const activeVariants = React.useMemo(
    () => product.variants.filter((v) => v.is_active),
    [product.variants]
  );

  const defaultVariant = React.useMemo(
    () =>
      activeVariants.find((v) => v.is_default) ?? activeVariants[0] ?? null,
    [activeVariants]
  );

  const [selectedVariantId, setSelectedVariantId] = React.useState<string>(
    defaultVariant?.id ?? ""
  );
  const [selectedImage, setSelectedImage] = React.useState<string | null>(
    defaultVariant?.image_url ?? product.image_urls[0] ?? null
  );
  const [qty, setQty] = React.useState(1);

  const selectedVariant: ProductVariantDto | null = React.useMemo(
    () =>
      activeVariants.find((v) => v.id === selectedVariantId) ?? defaultVariant,
    [activeVariants, selectedVariantId, defaultVariant]
  );

  React.useEffect(() => {
    if (selectedVariant?.image_url) {
      setSelectedImage(selectedVariant.image_url);
    } else if (product.image_urls[0]) {
      setSelectedImage(product.image_urls[0]);
    }
    setQty(1);
  }, [selectedVariant?.id, selectedVariant?.image_url, product.image_urls]);

  // Distinct colors and sizes across variants for dedicated pickers
  const distinctColors = React.useMemo(() => {
    const map = new Map<string, { name: string; hex: string }>();
    for (const v of activeVariants) {
      if (v.color) {
        const key = `${v.color.name.toLowerCase()}|${v.color.hex.toLowerCase()}`;
        if (!map.has(key)) map.set(key, v.color);
      }
    }
    return Array.from(map.values());
  }, [activeVariants]);

  const distinctSizes = React.useMemo(() => {
    const set = new Set<string>();
    for (const v of activeVariants) {
      if (v.size) set.add(v.size);
    }
    return Array.from(set);
  }, [activeVariants]);

  const useStructuredPickers =
    activeVariants.length > 1 &&
    (distinctColors.length > 0 || distinctSizes.length > 0);

  const selectByColor = (hex: string) => {
    const currentSize = selectedVariant?.size ?? null;
    const exactMatch = activeVariants.find(
      (v) =>
        v.color?.hex.toLowerCase() === hex.toLowerCase() &&
        (currentSize ? v.size === currentSize : true)
    );
    const fallback = activeVariants.find(
      (v) => v.color?.hex.toLowerCase() === hex.toLowerCase()
    );
    const target = exactMatch ?? fallback;
    if (target) setSelectedVariantId(target.id);
  };

  const selectBySize = (size: string) => {
    const currentHex = selectedVariant?.color?.hex?.toLowerCase() ?? null;
    const exactMatch = activeVariants.find(
      (v) =>
        v.size === size &&
        (currentHex ? v.color?.hex.toLowerCase() === currentHex : true)
    );
    const fallback = activeVariants.find((v) => v.size === size);
    const target = exactMatch ?? fallback;
    if (target) setSelectedVariantId(target.id);
  };

  const basePrice = selectedVariant
    ? selectedVariant.current_price
    : product.current_price;
  const discountedPrice = selectedVariant
    ? selectedVariant.discounted_price
    : product.discounted_price;
  const effectivePrice = discountedPrice ?? basePrice;
  const hasDiscount =
    typeof discountedPrice === "number" && discountedPrice < basePrice;
  const availableStock = selectedVariant
    ? selectedVariant.stock_qty
    : product.stock_qty;

  const galleryImages = React.useMemo(() => {
    const urls = [...product.image_urls];
    if (selectedVariant?.image_url && !urls.includes(selectedVariant.image_url)) {
      urls.unshift(selectedVariant.image_url);
    }
    return urls;
  }, [product.image_urls, selectedVariant?.image_url]);

  const specRows = React.useMemo(() => {
    const rows: Array<{ label: string; value: string }> = [];
    if (product.product_code) {
      rows.push({ label: "Product Code", value: product.product_code });
    }
    if (selectedVariant?.sku) {
      rows.push({ label: "Variant SKU", value: selectedVariant.sku });
    }
    if (product.product_type) {
      rows.push({ label: "Product Type", value: product.product_type.name });
    }
    if (selectedVariant?.color) {
      rows.push({ label: "Color", value: selectedVariant.color.name });
    }
    if (selectedVariant?.size) {
      rows.push({ label: "Size", value: selectedVariant.size });
    }
    if (selectedVariant?.weight_kg != null) {
      rows.push({ label: "Weight", value: `${selectedVariant.weight_kg} kg` });
    }
    if (selectedVariant?.dimensions_cm) {
      const d = selectedVariant.dimensions_cm;
      rows.push({
        label: "Dimensions",
        value: `${d.length} × ${d.width} × ${d.height} cm`,
      });
    }
    for (const attr of selectedVariant?.custom_attributes ?? []) {
      rows.push({ label: attr.key, value: attr.value });
    }
    return rows;
  }, [product.product_code, product.product_type, selectedVariant]);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {/* Gallery Column */}
      <div className="space-y-3">
        <div className="overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-surface-muted aspect-square">
          {selectedImage ? (
            <img
              src={selectedImage}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground/40">
              <ShoppingBag className="h-12 w-12" />
            </div>
          )}
        </div>
        {galleryImages.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {galleryImages.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setSelectedImage(url)}
                className={`h-16 w-16 overflow-hidden rounded-[var(--radius-md)] border-2 transition-colors ${
                  selectedImage === url
                    ? "border-primary"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <img
                  src={url}
                  alt={`${product.name} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details & Actions Column */}
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {product.type === "ready_stock" ? "Ready Stock" : "Pre-order"}
            </Badge>
            {product.product_type && (
              <Badge variant="secondary">{product.product_type.name}</Badge>
            )}
            {product.active_discount_label && (
              <Badge>{product.active_discount_label}</Badge>
            )}
          </div>
          <h1 className="font-serif text-3xl font-medium leading-tight">
            {product.name}
          </h1>
          <div className="flex items-baseline gap-2.5 pt-1">
            <span className="font-serif text-2xl font-medium">
              {formatIdr(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-muted-foreground line-through">
                {formatIdr(basePrice)}
              </span>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
          {product.description || "Handcrafted with care."}
        </p>

        {/* Variant Pickers */}
        {activeVariants.length > 1 && (
          <div className="space-y-4 rounded-[var(--radius-xl)] border border-border bg-surface-muted/40 p-4">
            {useStructuredPickers ? (
              <>
                {distinctColors.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-muted-foreground">
                      Color:{" "}
                      <span className="text-foreground">
                        {selectedVariant?.color?.name ?? "Select"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {distinctColors.map((c) => {
                        const isSelected =
                          selectedVariant?.color?.hex.toLowerCase() ===
                          c.hex.toLowerCase();
                        return (
                          <button
                            key={`${c.name}-${c.hex}`}
                            type="button"
                            onClick={() => selectByColor(c.hex)}
                            title={c.name}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? "border-primary bg-primary-soft text-primary-soft-foreground"
                                : "border-border bg-surface hover:border-primary/60"
                            }`}
                          >
                            <span
                              className="flex h-4 w-4 items-center justify-center rounded-full border border-border/80"
                              style={{ backgroundColor: c.hex }}
                            >
                              {isSelected && (
                                <Check className="h-2.5 w-2.5 text-white drop-shadow" />
                              )}
                            </span>
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {distinctSizes.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-muted-foreground">
                      Size:{" "}
                      <span className="text-foreground">
                        {selectedVariant?.size ?? "Select"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {distinctSizes.map((sz) => {
                        const isSelected = selectedVariant?.size === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => selectBySize(sz)}
                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-surface hover:border-primary/60"
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Option:{" "}
                  <span className="text-foreground">
                    {selectedVariant?.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeVariants.map((v) => {
                    const isSelected = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface hover:border-primary/60"
                        }`}
                      >
                        {v.label}
                        {v.current_price !== product.min_price && (
                          <span className="ml-1.5 opacity-80">
                            ({formatIdr(v.discounted_price ?? v.current_price)})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ready Stock vs Pre-order Actions */}
        {product.type === "ready_stock" ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-border bg-surface-muted">
                <button
                  type="button"
                  className="px-3.5 py-1.5 text-sm font-medium"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <span className="min-w-[2.5rem] text-center text-sm font-medium">
                  {qty}
                </span>
                <button
                  type="button"
                  className="px-3.5 py-1.5 text-sm font-medium"
                  onClick={() =>
                    setQty((q) => Math.min(Math.max(1, availableStock), q + 1))
                  }
                >
                  +
                </button>
              </div>
              <span className="text-xs text-muted-foreground">
                {availableStock > 0
                  ? `${availableStock} available`
                  : "Out of stock"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                className="flex-1"
                disabled={availableStock <= 0}
                onClick={() => {
                  addReadyStockItem(storeSlug, product, qty, selectedVariant);
                  toast({
                    title: "Added to cart",
                    description: `${qty} × ${product.name}${
                      selectedVariant && selectedVariant.label !== "Default"
                        ? ` (${selectedVariant.label})`
                        : ""
                    } added to Ready Stock cart.`,
                  });
                }}
              >
                <ShoppingBag className="mr-2 h-4 w-4" />
                Add to Ready Stock Cart
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/store/${storeSlug}/checkout`}>Go to Checkout</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Open Pre-order Batches (Separate Pre-order Checkout)
            </div>
            {preorderBatches.length === 0 ? (
              <Card className="rounded-[var(--radius-lg)] border-border bg-surface-muted">
                <CardContent className="p-4 text-xs text-muted-foreground">
                  No open pre-order batch for this item right now. Check back
                  soon!
                </CardContent>
              </Card>
            ) : (
              preorderBatches.map((batch) => {
                const hasSlot =
                  batch.remaining_quota === null || batch.remaining_quota > 0;
                const pct =
                  batch.max_quota !== null && batch.max_quota > 0
                    ? Math.min(
                        100,
                        Math.round((batch.reserved_qty / batch.max_quota) * 100)
                      )
                    : 0;
                const checkoutHref = selectedVariant
                  ? `/store/${storeSlug}/checkout?batch=${batch.id}&variant=${selectedVariant.id}`
                  : `/store/${storeSlug}/checkout?batch=${batch.id}`;
                return (
                  <Card
                    key={batch.id}
                    className="rounded-[var(--radius-lg)] border-border bg-surface-muted"
                  >
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium text-sm">
                          {batch.batch_name}
                        </div>
                        {batch.allow_dp && (
                          <Badge variant="secondary">
                            DP {batch.dp_percentage ?? 50}%
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            {batch.max_quota === null
                              ? `${batch.reserved_qty} reserved · Unlimited`
                              : `${batch.remaining_quota} / ${batch.max_quota} slots left`}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3 w-3" />
                            Ships {batch.estimated_ship_date}
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Closes {formatDateShort(batch.close_at)}</span>
                        <Button
                          size="sm"
                          disabled={!hasSlot}
                          asChild={hasSlot}
                        >
                          {hasSlot ? (
                            <Link href={checkoutHref}>Pre-order This Batch</Link>
                          ) : (
                            <span>Quota Full</span>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* Specifications Table */}
        {specRows.length > 0 && (
          <div className="space-y-2 border-t border-border pt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Specifications
            </div>
            <dl className="divide-y divide-border/60 rounded-[var(--radius-lg)] border border-border bg-surface text-xs">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-3 gap-2 px-3.5 py-2"
                >
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="col-span-2 font-medium text-foreground">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Tags */}
        {product.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
            {product.tags.map((t) => (
              <Badge key={t} variant="outline" className="text-[11px]">
                #{t}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
