"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, ImagePlus, Plus, Trash2 } from "lucide-react";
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
  Textarea,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  ProductDto,
  ProductPriceDto,
  ProductType,
} from "@niwa/toko-validators";
import {
  apiClient,
  formatApiErrorMessage,
  uploadStoreAsset,
} from "@/lib/api";
import { formatDateTime, formatIdr } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AdminProductsPage() {
  const { activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [priceHistoryProduct, setPriceHistoryProduct] =
    React.useState<ProductDto | null>(null);

  // Create form state
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState<ProductType>("ready_stock");
  const [stockQty, setStockQty] = React.useState("10");
  const [price, setPrice] = React.useState("");
  const [costPrice, setCostPrice] = React.useState("");
  const [imageUrls, setImageUrls] = React.useState<string[]>([]);
  const [uploading, setUploading] = React.useState(false);

  // Price rotation state
  const [newPrice, setNewPrice] = React.useState("");
  const [newCost, setNewCost] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "admin-products", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ products: ProductDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products`
      ),
  });

  const { data: priceHistoryData, isLoading: loadingHistory } = useQuery({
    queryKey: [
      "toko",
      "price-history",
      activeStore?.id,
      priceHistoryProduct?.id,
    ],
    enabled: Boolean(activeStore?.id && priceHistoryProduct?.id),
    queryFn: () =>
      apiClient.get<{ prices: ProductPriceDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products/${priceHistoryProduct!.id}/prices`
      ),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/api/v1/admin/stores/${activeStore!.id}/products`, {
        name,
        description,
        type,
        stock_qty: type === "ready_stock" ? Number(stockQty) || 0 : 0,
        price: Number(price) || 0,
        cost_price: Number(costPrice) || 0,
        image_urls: imageUrls,
        is_active: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      setCreateOpen(false);
      setName("");
      setDescription("");
      setPrice("");
      setCostPrice("");
      setImageUrls([]);
      toast({ title: "Product created" });
    },
    onError: (err) =>
      toast({
        title: "Failed to create product",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const rotatePriceMutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        `/api/v1/admin/stores/${activeStore!.id}/products/${priceHistoryProduct!.id}/prices`,
        {
          price: Number(newPrice) || 0,
          cost_price: Number(newCost) || 0,
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "toko",
          "price-history",
          activeStore?.id,
          priceHistoryProduct?.id,
        ],
      });
      toast({
        title: "Price updated",
        description: "Previous price closed and new active price logged.",
      });
    },
    onError: (err) =>
      toast({
        title: "Could not update price",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (productId: string) =>
      apiClient.delete(
        `/api/v1/admin/stores/${activeStore!.id}/products/${productId}`
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      toast({ title: "Product deleted" });
    },
    onError: (err) =>
      toast({
        title: "Could not delete product",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeStore) return;
    setUploading(true);
    try {
      const { url } = await uploadStoreAsset(activeStore.id, file, "products");
      setImageUrls((prev) => [...prev, url]);
    } catch (err) {
      toast({
        title: "Image upload failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const products = data?.products ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products & Price History"
        description="Manage ready-stock and pre-order items. Every price edit appends an immutable audit record."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Product
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64 rounded-[var(--radius-xl)]" />
      ) : products.length === 0 ? (
        <div className="space-y-3 text-center">
          <EmptyState
            title="No products yet"
            description="Add your first ready-stock or pre-order product to populate your storefront."
          />
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Product
          </Button>
        </div>
      ) : (
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">COGS</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        /{p.slug}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {p.type === "ready_stock" ? "Ready Stock" : "Pre-order"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatIdr(p.current_price)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatIdr(p.current_cost_price ?? 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {p.type === "ready_stock" ? p.stock_qty : "Batch quota"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPriceHistoryProduct(p);
                            setNewPrice(String(p.current_price));
                            setNewCost(String(p.current_cost_price ?? 0));
                          }}
                        >
                          <History className="mr-1 h-3.5 w-3.5" />
                          Prices
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(p.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Product Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">Add Product</DialogTitle>
            <DialogDescription>
              Create a ready-stock or pre-order item with initial selling price
              and COGS.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Product Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aceh Gayo Honey 250g"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={type}
                  onValueChange={(v) => setType(v as ProductType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ready_stock">Ready Stock</SelectItem>
                    <SelectItem value="preorder">Pre-order</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {type === "ready_stock" && (
                <div className="space-y-1.5">
                  <Label>Initial Stock</Label>
                  <Input
                    type="number"
                    min={0}
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Selling Price (IDR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="125000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>COGS / Cost Price (IDR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="70000"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Product Photo (WebP compressed to R2)</Label>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-muted">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploading ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                </label>
                <span className="text-xs text-muted-foreground">
                  {imageUrls.length} image(s) attached
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !name || !price}
            >
              {createMutation.isPending ? "Saving..." : "Save Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Price History Audit Dialog */}
      <Dialog
        open={Boolean(priceHistoryProduct)}
        onOpenChange={(open) => !open && setPriceHistoryProduct(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Price & COGS Audit Log — {priceHistoryProduct?.name}
            </DialogTitle>
            <DialogDescription>
              Updating price closes the current active record and inserts a new
              effective entry so past orders keep their historical margin.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-md)] border border-border bg-surface-muted p-3">
            <div className="space-y-1">
              <Label className="text-xs">New Selling Price (IDR)</Label>
              <Input
                type="number"
                min={0}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">New COGS (IDR)</Label>
              <Input
                type="number"
                min={0}
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <Button
                size="sm"
                className="w-full"
                onClick={() => rotatePriceMutation.mutate()}
                disabled={rotatePriceMutation.isPending}
              >
                {rotatePriceMutation.isPending
                  ? "Rotating price..."
                  : "Record New Active Price"}
              </Button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {loadingHistory ? (
              <Skeleton className="h-24" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Selling Price</TableHead>
                    <TableHead>COGS</TableHead>
                    <TableHead>Effective Window</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(priceHistoryData?.prices ?? []).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        {formatIdr(row.price)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatIdr(row.cost_price)}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>From: {formatDateTime(row.effective_from)}</div>
                        {row.effective_to ? (
                          <div className="text-muted-foreground">
                            To: {formatDateTime(row.effective_to)}
                          </div>
                        ) : (
                          <Badge className="mt-1" variant="secondary">
                            Active
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
