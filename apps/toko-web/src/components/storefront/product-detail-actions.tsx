"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, ShoppingBag } from "lucide-react";
import { Progress } from "@niwa/ui/components";
import { Badge, Button, Card, CardContent } from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type { PreorderBatchDto, ProductDto } from "@niwa/toko-validators";
import { formatDateShort } from "@/lib/format";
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
  const [qty, setQty] = React.useState(1);

  if (product.type === "ready_stock") {
    return (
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
                setQty((q) => Math.min(Math.max(1, product.stock_qty), q + 1))
              }
            >
              +
            </button>
          </div>
          <span className="text-xs text-muted-foreground">
            {product.stock_qty > 0
              ? `${product.stock_qty} available`
              : "Out of stock"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            className="flex-1"
            disabled={product.stock_qty <= 0}
            onClick={() => {
              addReadyStockItem(storeSlug, product, qty);
              toast({
                title: "Added to cart",
                description: `${qty} × ${product.name} added to Ready Stock cart.`,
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
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Open Pre-order Batches (Separate Pre-order Checkout)
      </div>
      {preorderBatches.length === 0 ? (
        <Card className="rounded-[var(--radius-lg)] border-border bg-surface-muted">
          <CardContent className="p-4 text-xs text-muted-foreground">
            No open pre-order batch for this item right now. Check back soon!
          </CardContent>
        </Card>
      ) : (
        preorderBatches.map((batch) => {
          const pct =
            batch.max_quota > 0
              ? Math.min(
                  100,
                  Math.round((batch.reserved_qty / batch.max_quota) * 100)
                )
              : 0;
          return (
            <Card
              key={batch.id}
              className="rounded-[var(--radius-lg)] border-border bg-surface-muted"
            >
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-sm">{batch.batch_name}</div>
                  {batch.allow_dp && (
                    <Badge variant="secondary">
                      DP {batch.dp_percentage ?? 50}%
                    </Badge>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      {batch.remaining_quota} / {batch.max_quota} slots left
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
                    disabled={batch.remaining_quota <= 0}
                    asChild={batch.remaining_quota > 0}
                  >
                    {batch.remaining_quota > 0 ? (
                      <Link
                        href={`/store/${storeSlug}/checkout?batch=${batch.id}`}
                      >
                        Pre-order This Batch
                      </Link>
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
  );
}
