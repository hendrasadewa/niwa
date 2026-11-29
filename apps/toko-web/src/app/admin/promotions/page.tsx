"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { EmptyState, PageHeader, Skeleton } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  DiscountType,
  ProductDto,
  PromotionDto,
  PromotionType,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { formatDateShort, formatIdr } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AdminPromotionsPage() {
  const { activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<PromotionType>("voucher");
  const [code, setCode] = React.useState("");
  const [targetProductId, setTargetProductId] = React.useState("");
  const [discountType, setDiscountType] =
    React.useState<DiscountType>("percentage");
  const [discountValue, setDiscountValue] = React.useState("10");
  const [minOrder, setMinOrder] = React.useState("0");
  const [maxUses, setMaxUses] = React.useState("");
  const [startsAt, setStartsAt] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [endsAt, setEndsAt] = React.useState(() =>
    new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)
  );

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "admin-promotions", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ promotions: PromotionDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/promotions`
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

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/api/v1/admin/stores/${activeStore!.id}/promotions`, {
        type,
        code: type === "voucher" ? code.toUpperCase() : null,
        target_product_id: type === "item_discount" ? targetProductId : null,
        discount_type: discountType,
        discount_value: Number(discountValue) || 1,
        min_order_amount: Number(minOrder) || 0,
        max_uses: maxUses ? Number(maxUses) : null,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        is_active: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-promotions", activeStore?.id],
      });
      setOpen(false);
      setCode("");
      toast({ title: "Promotion created" });
    },
    onError: (err) =>
      toast({
        title: "Could not create promotion",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (promoId: string) =>
      apiClient.delete(
        `/api/v1/admin/stores/${activeStore!.id}/promotions/${promoId}`
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-promotions", activeStore?.id],
      });
      toast({ title: "Promotion deleted" });
    },
  });

  const promos = data?.promotions ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promotions & Vouchers"
        description="Create non-stackable voucher codes or automatic date-based item discounts."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Promotion
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-56 rounded-[var(--radius-xl)]" />
      ) : promos.length === 0 ? (
        <div className="space-y-3 text-center">
          <EmptyState
            title="No promotions yet"
            description="Create a voucher code like HEMAT10 or schedule an automatic item discount."
          />
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Promotion
          </Button>
        </div>
      ) : (
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Code / Target</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Badge variant="outline">
                        {p.type === "voucher" ? "Voucher" : "Item Discount"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {p.type === "voucher"
                        ? p.code
                        : (p.target_product_name ?? p.target_product_id)}
                    </TableCell>
                    <TableCell>
                      {p.discount_type === "percentage"
                        ? `${p.discount_value}%`
                        : formatIdr(p.discount_value)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.used_count} / {p.max_uses ?? "∞"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateShort(p.starts_at)} –{" "}
                      {formatDateShort(p.ends_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteMutation.mutate(p.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">Create Promotion</DialogTitle>
            <DialogDescription>
              Vouchers apply at checkout; item discounts display automatically
              on the product card.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Promotion Type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as PromotionType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="voucher">Voucher Code</SelectItem>
                  <SelectItem value="item_discount">
                    Date-Based Item Discount
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {type === "voucher" ? (
              <div className="space-y-1.5">
                <Label>Voucher Code</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="HEMAT10"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Target Product</Label>
                <Select
                  value={targetProductId}
                  onValueChange={setTargetProductId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose product" />
                  </SelectTrigger>
                  <SelectContent>
                    {(productsData?.products ?? []).map((prod) => (
                      <SelectItem key={prod.id} value={prod.id}>
                        {prod.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Discount Type</Label>
                <Select
                  value={discountType}
                  onValueChange={(v) => setDiscountType(v as DiscountType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (IDR)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value</Label>
                <Input
                  type="number"
                  min={1}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Min Order (IDR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Uses (optional)</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Starts At</Label>
                <Input
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At</Label>
                <Input
                  type="date"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Saving..." : "Create Promotion"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
