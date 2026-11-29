"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  History,
  Layers,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { EmptyState, PageHeader, Skeleton } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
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
  CatalogProductTypeDto,
  ProductAuditLogDto,
  ProductDto,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { formatIdr } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import { ProductAuditLogList } from "@/components/admin/audit-log-list";
import { ProductTypesDialog } from "@/components/admin/product-types-dialog";

export default function AdminProductsPage() {
  const { user, activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterFulfillment, setFilterFulfillment] = React.useState<string>("all");
  const [filterProductType, setFilterProductType] = React.useState<string>("all");
  const [filterTag, setFilterTag] = React.useState<string>("all");

  const [typesDialogOpen, setTypesDialogOpen] = React.useState(false);
  const [auditDialogOpen, setAuditDialogOpen] = React.useState(false);
  const [auditActionFilter, setAuditActionFilter] = React.useState<string>("all");

  const isStoreOwner = Boolean(
    user && activeStore && user.id === activeStore.owner_user_id
  );

  const queryParams = React.useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (filterFulfillment !== "all") params.set("type", filterFulfillment);
    if (filterProductType !== "all")
      params.set("productTypeId", filterProductType);
    if (filterTag !== "all") params.set("tag", filterTag);
    const str = params.toString();
    return str ? `?${str}` : "";
  }, [searchQuery, filterFulfillment, filterProductType, filterTag]);

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "admin-products", activeStore?.id, queryParams],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ products: ProductDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products${queryParams}`
      ),
  });

  const { data: productTypesData } = useQuery({
    queryKey: ["toko", "product-types", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ product_types: CatalogProductTypeDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/product-types`
      ),
  });

  const { data: storeTagsData } = useQuery({
    queryKey: ["toko", "product-tags", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ tags: string[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/product-tags`
      ),
  });

  const { data: storeAuditData, isLoading: loadingStoreAudit } = useQuery({
    queryKey: [
      "toko",
      "store-product-audit",
      activeStore?.id,
      auditActionFilter,
    ],
    enabled: Boolean(activeStore?.id && auditDialogOpen),
    queryFn: () => {
      const qs =
        auditActionFilter !== "all"
          ? `?action=${encodeURIComponent(auditActionFilter)}`
          : "";
      return apiClient.get<{ audit_logs: ProductAuditLogDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/product-audit-logs${qs}`
      );
    },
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
      queryClient.invalidateQueries({
        queryKey: ["toko", "store-product-audit", activeStore?.id],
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

  const products = data?.products ?? [];
  const productTypes = productTypesData?.product_types ?? [];
  const storeTags = storeTagsData?.tags ?? [];

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterFulfillment !== "all" ||
    filterProductType !== "all" ||
    filterTag !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products & Variants"
        description="Manage product details, product codes, variants, pricing history, tags, and audit logs."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setTypesDialogOpen(true)}
            >
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              Product Types
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAuditDialogOpen(true)}
            >
              <History className="mr-1.5 h-3.5 w-3.5" />
              Audit Log
            </Button>
            <Button size="sm" asChild>
              <Link href="/admin/products/new">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Product
              </Link>
            </Button>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
        <CardContent className="flex flex-wrap items-center gap-3 p-3.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-8 text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, product code, or slug..."
            />
          </div>
          <Select
            value={filterProductType}
            onValueChange={setFilterProductType}
          >
            <SelectTrigger className="h-9 w-[170px] text-xs">
              <SelectValue placeholder="Product Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Product Types</SelectItem>
              {productTypes.map((pt) => (
                <SelectItem key={pt.id} value={pt.id}>
                  {pt.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filterFulfillment}
            onValueChange={setFilterFulfillment}
          >
            <SelectTrigger className="h-9 w-[145px] text-xs">
              <SelectValue placeholder="Fulfillment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modes</SelectItem>
              <SelectItem value="ready_stock">Ready Stock</SelectItem>
              <SelectItem value="preorder">Pre-order</SelectItem>
            </SelectContent>
          </Select>
          {storeTags.length > 0 && (
            <Select value={filterTag} onValueChange={setFilterTag}>
              <SelectTrigger className="h-9 w-[145px] text-xs">
                <SelectValue placeholder="Tag" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tags</SelectItem>
                {storeTags.map((t) => (
                  <SelectItem key={t} value={t}>
                    #{t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {hasActiveFilters && (
            <Button
              size="sm"
              variant="ghost"
              className="h-9 text-xs"
              onClick={() => {
                setSearchQuery("");
                setFilterFulfillment("all");
                setFilterProductType("all");
                setFilterTag("all");
              }}
            >
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 rounded-[var(--radius-xl)]" />
      ) : products.length === 0 ? (
        <div className="space-y-3 text-center">
          <EmptyState
            title={
              hasActiveFilters
                ? "No matching products"
                : "No products yet"
            }
            description={
              hasActiveFilters
                ? "Try clearing or adjusting your search and filter criteria."
                : "Add your first ready-stock or pre-order product to populate your storefront."
            }
          />
          {!hasActiveFilters && (
            <Button size="sm" asChild>
              <Link href="/admin/products/new">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Product
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Code & Type</TableHead>
                  <TableHead>Variants</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const priceLabel =
                    p.min_price !== p.max_price
                      ? `${formatIdr(p.min_price)} – ${formatIdr(p.max_price)}`
                      : formatIdr(p.current_price);
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface-muted">
                            {p.image_urls[0] ? (
                              <img
                                src={p.image_urls[0]}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ShoppingBag className="h-4 w-4 text-muted-foreground/50" />
                            )}
                          </div>
                          <div>
                            <Link
                              href={`/admin/products/${p.id}`}
                              className="font-medium hover:underline"
                            >
                              {p.name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              <span>/{p.slug}</span>
                              {p.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px]"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-xs font-medium">
                          {p.product_code || "—"}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <Badge variant="outline" className="text-[10px]">
                            {p.type === "ready_stock"
                              ? "Ready Stock"
                              : "Pre-order"}
                          </Badge>
                          {p.product_type && (
                            <Badge variant="secondary" className="text-[10px]">
                              {p.product_type.name}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-medium">
                          {p.variants.length}{" "}
                          {p.variants.length === 1 ? "variant" : "variants"}
                        </div>
                        {p.variants.some((v) => v.color) && (
                          <div className="mt-1 flex items-center gap-1">
                            {p.variants
                              .filter((v) => v.color)
                              .slice(0, 5)
                              .map((v) => (
                                <span
                                  key={v.id}
                                  title={v.color!.name}
                                  className="h-3 w-3 rounded-full border border-border"
                                  style={{ backgroundColor: v.color!.hex }}
                                />
                              ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium text-sm">
                        {priceLabel}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {p.type === "ready_stock"
                          ? p.total_stock
                          : "Batch quota"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={p.is_active ? "default" : "outline"}
                          className="text-[11px]"
                        >
                          {p.is_active ? "Active" : "Draft"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/admin/products/${p.id}`}>
                              <Pencil className="mr-1 h-3.5 w-3.5" />
                              Manage
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete "${p.name}" (${p.product_code})? This action will be recorded in the audit log.`
                                )
                              ) {
                                deleteMutation.mutate(p.id);
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Product Types Manager Dialog */}
      {activeStore && (
        <ProductTypesDialog
          open={typesDialogOpen}
          onOpenChange={setTypesDialogOpen}
          storeId={activeStore.id}
          isStoreOwner={isStoreOwner}
        />
      )}

      {/* Store-wide Product Audit Log Dialog */}
      <Dialog open={auditDialogOpen} onOpenChange={setAuditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Product Activity & Audit Log
            </DialogTitle>
            <DialogDescription>
              Full store-wide history of product creations, edits, variant
              updates, price rotations, and deletions (retained even after a
              product is deleted).
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2">
            <Select
              value={auditActionFilter}
              onValueChange={setAuditActionFilter}
            >
              <SelectTrigger className="h-9 w-[220px] text-xs">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="product.created">Product Created</SelectItem>
                <SelectItem value="product.updated">Product Updated</SelectItem>
                <SelectItem value="product.deleted">Product Deleted</SelectItem>
                <SelectItem value="variant.created">Variant Added</SelectItem>
                <SelectItem value="variant.updated">Variant Updated</SelectItem>
                <SelectItem value="variant.deleted">Variant Deleted</SelectItem>
                <SelectItem value="variant.price_changed">
                  Price Changed
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <ProductAuditLogList
            logs={storeAuditData?.audit_logs ?? []}
            isLoading={loadingStoreAudit}
            showProductHeader
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
