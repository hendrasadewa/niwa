"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Copy,
  History,
  ImagePlus,
  Plus,
  Save,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader, Skeleton, Switch } from "@niwa/ui/components";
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
import {
  TSHIRT_SIZE_PRESETS,
  VARIANT_COLOR_PRESETS,
  type CatalogProductTypeDto,
  type CustomAttribute,
  type ProductAuditLogDto,
  type ProductDto,
  type ProductPriceDto,
  type ProductType,
  type ProductVariantDto,
} from "@niwa/toko-validators";
import {
  apiClient,
  formatApiErrorMessage,
  uploadStoreAsset,
} from "@/lib/api";
import { formatDateTime, formatIdr } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import { ProductAuditLogList } from "./audit-log-list";

interface VariantDraft {
  localId: string;
  id?: string; // present when persisted on server
  label: string;
  sku: string;
  is_default: boolean;
  is_active: boolean;
  stock_qty: string;
  price: string;
  cost_price: string;
  hasColor: boolean;
  color_name: string;
  color_hex: string;
  size: string;
  weight_kg: string;
  dim_length: string;
  dim_width: string;
  dim_height: string;
  custom_attributes: CustomAttribute[];
  image_url: string;
}

function makeEmptyVariantDraft(overrides?: Partial<VariantDraft>): VariantDraft {
  return {
    localId: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    label: "Default",
    sku: "",
    is_default: true,
    is_active: true,
    stock_qty: "10",
    price: "",
    cost_price: "0",
    hasColor: false,
    color_name: "Black",
    color_hex: "#1C1917",
    size: "",
    weight_kg: "",
    dim_length: "",
    dim_width: "",
    dim_height: "",
    custom_attributes: [],
    image_url: "",
    ...overrides,
  };
}

function variantDtoToDraft(v: ProductVariantDto): VariantDraft {
  return {
    localId: v.id,
    id: v.id,
    label: v.label,
    sku: v.sku ?? "",
    is_default: v.is_default,
    is_active: v.is_active,
    stock_qty: String(v.stock_qty),
    price: String(v.current_price),
    cost_price: String(v.current_cost_price ?? 0),
    hasColor: Boolean(v.color),
    color_name: v.color?.name ?? "Black",
    color_hex: v.color?.hex ?? "#1C1917",
    size: v.size ?? "",
    weight_kg: v.weight_kg != null ? String(v.weight_kg) : "",
    dim_length:
      v.dimensions_cm?.length != null ? String(v.dimensions_cm.length) : "",
    dim_width:
      v.dimensions_cm?.width != null ? String(v.dimensions_cm.width) : "",
    dim_height:
      v.dimensions_cm?.height != null ? String(v.dimensions_cm.height) : "",
    custom_attributes: v.custom_attributes ?? [],
    image_url: v.image_url ?? "",
  };
}

function draftToVariantPayload(draft: VariantDraft, sortOrder: number) {
  const hasAnyDim =
    draft.dim_length.trim() !== "" ||
    draft.dim_width.trim() !== "" ||
    draft.dim_height.trim() !== "";

  return {
    sku: draft.sku.trim() ? draft.sku.trim().toUpperCase() : null,
    label: draft.label.trim() || "Default",
    is_default: draft.is_default,
    is_active: draft.is_active,
    stock_qty: Math.max(0, Math.floor(Number(draft.stock_qty) || 0)),
    price: Math.max(0, Math.floor(Number(draft.price) || 0)),
    cost_price: Math.max(0, Math.floor(Number(draft.cost_price) || 0)),
    color:
      draft.hasColor && draft.color_name.trim()
        ? { name: draft.color_name.trim(), hex: draft.color_hex || "#1C1917" }
        : null,
    size: draft.size.trim() || null,
    weight_kg:
      draft.weight_kg.trim() !== ""
        ? Math.max(0, Number(draft.weight_kg) || 0)
        : null,
    dimensions_cm: hasAnyDim
      ? {
          length: Math.max(0, Number(draft.dim_length) || 0),
          width: Math.max(0, Number(draft.dim_width) || 0),
          height: Math.max(0, Number(draft.dim_height) || 0),
        }
      : null,
    custom_attributes: draft.custom_attributes
      .map((a) => ({ key: a.key.trim(), value: a.value.trim() }))
      .filter((a) => a.key && a.value),
    image_url: draft.image_url.trim() || null,
    sort_order: sortOrder,
  };
}

export function ProductEditor({ productId }: { productId?: string }) {
  const isEditMode = Boolean(productId);
  const router = useRouter();
  const { activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = React.useState<"details" | "audit">(
    "details"
  );

  // Product fields
  const [name, setName] = React.useState("");
  const [productCode, setProductCode] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState<ProductType>("ready_stock");
  const [productTypeId, setProductTypeId] = React.useState<string>("__none__");
  const [isActive, setIsActive] = React.useState(true);
  const [imageUrls, setImageUrls] = React.useState<string[]>([]);
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState("");
  const [uploadingGallery, setUploadingGallery] = React.useState(false);

  // Variants
  const [variants, setVariants] = React.useState<VariantDraft[]>([
    makeEmptyVariantDraft(),
  ]);
  const [uploadingVariantLocalId, setUploadingVariantLocalId] = React.useState<
    string | null
  >(null);
  const [savingVariantLocalId, setSavingVariantLocalId] = React.useState<
    string | null
  >(null);

  // Price history dialog for a persisted variant
  const [priceHistoryVariant, setPriceHistoryVariant] = React.useState<{
    id: string;
    label: string;
    price: number;
    cost: number;
  } | null>(null);
  const [rotatePriceVal, setRotatePriceVal] = React.useState("");
  const [rotateCostVal, setRotateCostVal] = React.useState("");

  // Queries
  const { data: productData, isLoading: loadingProduct } = useQuery({
    queryKey: ["toko", "admin-product", activeStore?.id, productId],
    enabled: Boolean(activeStore?.id && productId),
    queryFn: () =>
      apiClient.get<{ product: ProductDto }>(
        `/api/v1/admin/stores/${activeStore!.id}/products/${productId}`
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

  const { data: auditData, isLoading: loadingAudit } = useQuery({
    queryKey: ["toko", "product-audit", activeStore?.id, productId],
    enabled: Boolean(activeStore?.id && productId && activeTab === "audit"),
    queryFn: () =>
      apiClient.get<{ audit_logs: ProductAuditLogDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products/${productId}/audit-logs`
      ),
  });

  const { data: variantPriceHistoryData, isLoading: loadingPriceHistory } =
    useQuery({
      queryKey: [
        "toko",
        "variant-price-history",
        activeStore?.id,
        productId,
        priceHistoryVariant?.id,
      ],
      enabled: Boolean(
        activeStore?.id && productId && priceHistoryVariant?.id
      ),
      queryFn: () =>
        apiClient.get<{ prices: ProductPriceDto[] }>(
          `/api/v1/admin/stores/${activeStore!.id}/products/${productId}/variants/${priceHistoryVariant!.id}/prices`
        ),
    });

  // Hydrate form when product loads
  React.useEffect(() => {
    const p = productData?.product;
    if (!p) return;
    setName(p.name);
    setProductCode(p.product_code);
    setSlug(p.slug);
    setDescription(p.description);
    setType(p.type);
    setProductTypeId(p.product_type_id ?? "__none__");
    setIsActive(p.is_active);
    setImageUrls(p.image_urls ?? []);
    setTags(p.tags ?? []);
    if (p.variants.length > 0) {
      setVariants(p.variants.map(variantDtoToDraft));
    }
  }, [productData?.product]);

  // Mutations
  const createProductMutation = useMutation({
    mutationFn: () => {
      const payloadVariants = variants.map((v, idx) =>
        draftToVariantPayload(v, idx)
      );
      const defaultVar =
        payloadVariants.find((v) => v.is_default) ?? payloadVariants[0]!;
      return apiClient.post<{ product: ProductDto }>(
        `/api/v1/admin/stores/${activeStore!.id}/products`,
        {
          ...(productCode.trim()
            ? { product_code: productCode.trim().toUpperCase() }
            : {}),
          ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
          name: name.trim(),
          description: description.trim(),
          type,
          product_type_id:
            productTypeId === "__none__" ? null : productTypeId,
          stock_qty: type === "ready_stock" ? defaultVar.stock_qty : 0,
          price: defaultVar.price,
          cost_price: defaultVar.cost_price,
          image_urls: imageUrls,
          tags,
          is_active: isActive,
          variants: payloadVariants,
        }
      );
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-tags", activeStore?.id],
      });
      toast({ title: "Product created" });
      router.push(`/admin/products/${res.product.id}`);
    },
    onError: (err) =>
      toast({
        title: "Failed to create product",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const updateProductMutation = useMutation({
    mutationFn: () =>
      apiClient.patch<{ product: ProductDto }>(
        `/api/v1/admin/stores/${activeStore!.id}/products/${productId}`,
        {
          product_code: productCode.trim().toUpperCase(),
          ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
          name: name.trim(),
          description: description.trim(),
          type,
          product_type_id:
            productTypeId === "__none__" ? null : productTypeId,
          image_urls: imageUrls,
          tags,
          is_active: isActive,
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-product", activeStore?.id, productId],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-tags", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-audit", activeStore?.id, productId],
      });
      toast({ title: "Product details saved" });
    },
    onError: (err) =>
      toast({
        title: "Failed to save product",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const rotateVariantPriceMutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        `/api/v1/admin/stores/${activeStore!.id}/products/${productId}/variants/${priceHistoryVariant!.id}/prices`,
        {
          price: Math.max(0, Math.floor(Number(rotatePriceVal) || 0)),
          cost_price: Math.max(0, Math.floor(Number(rotateCostVal) || 0)),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [
          "toko",
          "variant-price-history",
          activeStore?.id,
          productId,
          priceHistoryVariant?.id,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-product", activeStore?.id, productId],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore?.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-audit", activeStore?.id, productId],
      });
      toast({
        title: "Variant price updated",
        description: "Previous active price closed and new record logged.",
      });
    },
    onError: (err) =>
      toast({
        title: "Failed to update price",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeStore) return;
    setUploadingGallery(true);
    try {
      const { url, compression } = await uploadStoreAsset(
        activeStore.id,
        file,
        "products"
      );
      setImageUrls((prev) => [...prev.slice(0, 5), url]);
      if (compression) {
        toast({
          title: "Product image uploaded",
          description: compression.summary,
        });
      }
    } catch (err) {
      toast({
        title: "Image upload failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploadingGallery(false);
      e.target.value = "";
    }
  };

  const handleVariantImageUpload = async (
    localId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeStore) return;
    setUploadingVariantLocalId(localId);
    try {
      const { url, compression } = await uploadStoreAsset(
        activeStore.id,
        file,
        "products"
      );
      updateVariantLocal(localId, { image_url: url });
      if (compression) {
        toast({
          title: "Variant image uploaded",
          description: compression.summary,
        });
      }
    } catch (err) {
      toast({
        title: "Variant image upload failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploadingVariantLocalId(null);
      e.target.value = "";
    }
  };

  const addTag = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned || tags.includes(cleaned) || tags.length >= 15) return;
    setTags((prev) => [...prev, cleaned]);
    setTagInput("");
  };

  const removeTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const updateVariantLocal = (
    localId: string,
    patch: Partial<VariantDraft>
  ) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (patch.is_default === true) {
          return v.localId === localId
            ? { ...v, ...patch, is_default: true }
            : { ...v, is_default: false };
        }
        return v.localId === localId ? { ...v, ...patch } : v;
      })
    );
  };

  const addVariantDraft = () => {
    setVariants((prev) => [
      ...prev,
      makeEmptyVariantDraft({
        label: `Variant ${prev.length + 1}`,
        is_default: prev.length === 0,
        price: prev[0]?.price ?? "",
        cost_price: prev[0]?.cost_price ?? "0",
      }),
    ]);
  };

  const duplicateVariantDraft = (source: VariantDraft) => {
    setVariants((prev) => [
      ...prev,
      {
        ...source,
        localId: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        id: undefined,
        sku: "",
        label: `${source.label} (Copy)`,
        is_default: false,
        custom_attributes: source.custom_attributes.map((a) => ({ ...a })),
      },
    ]);
  };

  const handleSaveVariant = async (draft: VariantDraft, idx: number) => {
    if (!activeStore || !productId) return;
    setSavingVariantLocalId(draft.localId);
    try {
      const payload = draftToVariantPayload(draft, idx);
      if (draft.id) {
        await apiClient.patch(
          `/api/v1/admin/stores/${activeStore.id}/products/${productId}/variants/${draft.id}`,
          payload
        );
        toast({ title: `Variant "${payload.label}" updated` });
      } else {
        await apiClient.post(
          `/api/v1/admin/stores/${activeStore.id}/products/${productId}/variants`,
          payload
        );
        toast({ title: `Variant "${payload.label}" added` });
      }
      await queryClient.invalidateQueries({
        queryKey: ["toko", "admin-product", activeStore.id, productId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["toko", "product-audit", activeStore.id, productId],
      });
    } catch (err) {
      toast({
        title: "Could not save variant",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setSavingVariantLocalId(null);
    }
  };

  const handleDeleteVariant = async (draft: VariantDraft) => {
    if (variants.length <= 1) {
      toast({
        title: "Cannot remove last variant",
        description: "Every product must have at least one variant.",
        variant: "destructive",
      });
      return;
    }

    if (!draft.id || !productId || !activeStore) {
      setVariants((prev) => {
        const remaining = prev.filter((v) => v.localId !== draft.localId);
        if (draft.is_default && remaining[0]) {
          remaining[0] = { ...remaining[0], is_default: true };
        }
        return remaining;
      });
      return;
    }

    try {
      await apiClient.delete(
        `/api/v1/admin/stores/${activeStore.id}/products/${productId}/variants/${draft.id}`
      );
      toast({ title: `Variant "${draft.label}" deleted` });
      await queryClient.invalidateQueries({
        queryKey: ["toko", "admin-product", activeStore.id, productId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["toko", "admin-products", activeStore.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["toko", "product-audit", activeStore.id, productId],
      });
    } catch (err) {
      toast({
        title: "Could not delete variant",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    }
  };

  const suggestedTags = (storeTagsData?.tags ?? []).filter(
    (t) =>
      !tags.includes(t) &&
      (tagInput.trim() === "" || t.includes(tagInput.trim().toLowerCase()))
  );

  if (isEditMode && loadingProduct) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64 rounded-[var(--radius-lg)]" />
        <Skeleton className="h-72 rounded-[var(--radius-xl)]" />
        <Skeleton className="h-72 rounded-[var(--radius-xl)]" />
      </div>
    );
  }

  const productTypes = productTypesData?.product_types ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/products">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Products
          </Link>
        </Button>
      </div>

      <PageHeader
        title={isEditMode ? name || "Edit Product" : "Add New Product"}
        description={
          isEditMode
            ? `Code: ${productCode || "—"} · Manage product details, variants, pricing, and audit history.`
            : "Create a product with a unique product code, product type, tags, and customizable variants."
        }
        actions={
          isEditMode ? (
            <div className="flex items-center gap-2">
              <Button
                variant={activeTab === "details" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("details")}
              >
                Product & Variants
              </Button>
              <Button
                variant={activeTab === "audit" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("audit")}
              >
                <History className="mr-1.5 h-3.5 w-3.5" />
                Audit Log
              </Button>
            </div>
          ) : undefined
        }
      />

      {activeTab === "audit" && isEditMode ? (
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="font-serif text-lg">
              Product Audit Log
            </CardTitle>
            <CardDescription>
              Append-only history of creations, field updates, variant changes,
              and price rotations for this product.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductAuditLogList
              logs={auditData?.audit_logs ?? []}
              isLoading={loadingAudit}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Product Details Card */}
          <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="font-serif text-lg">
                  Product Details
                </CardTitle>
                <CardDescription>
                  Core catalog identity, fulfillment mode, product type, tags,
                  and gallery photos.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {isActive ? "Active" : "Draft"}
                </span>
                <Switch
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Product Name *</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Heavyweight Cotton Tee"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Product Code</Label>
                  <Input
                    value={productCode}
                    onChange={(e) =>
                      setProductCode(e.target.value.toUpperCase())
                    }
                    placeholder="Auto-generated (e.g. PRD-0001) if blank"
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>URL Slug</Label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    placeholder="Auto-generated from name"
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Fulfillment Mode</Label>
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
                <div className="space-y-1.5">
                  <Label>Product Type</Label>
                  <Select
                    value={productTypeId}
                    onValueChange={setProductTypeId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Uncategorized</SelectItem>
                      {productTypes.map((pt) => (
                        <SelectItem key={pt.id} value={pt.id}>
                          {pt.name}
                          {!pt.is_system ? " (Custom)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Material, sizing notes, origin, care instructions..."
                />
              </div>

              {/* Tags Input */}
              <div className="space-y-2">
                <Label className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  Tags ({tags.length}/15)
                </Label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {tags.map((t) => (
                    <Badge
                      key={t}
                      variant="secondary"
                      className="gap-1 pl-2.5 pr-1.5 py-0.5"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => removeTag(t)}
                        className="rounded-full p-0.5 hover:bg-surface-muted"
                        aria-label={`Remove tag ${t}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <Input
                      className="h-8 w-44 text-xs"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addTag(tagInput);
                        }
                      }}
                      placeholder="Add tag & press Enter"
                    />
                    {tagInput.trim() && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => addTag(tagInput)}
                      >
                        Add
                      </Button>
                    )}
                  </div>
                </div>
                {suggestedTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    <span>Store tags:</span>
                    {suggestedTags.slice(0, 8).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => addTag(st)}
                        className="rounded-full border border-border px-2 py-0.5 text-[11px] hover:bg-surface-muted"
                      >
                        + {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Gallery Upload */}
              <div className="space-y-2">
                <Label>Product Gallery ({imageUrls.length}/6)</Label>
                <div className="flex flex-wrap items-center gap-3">
                  {imageUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative h-20 w-20 overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface-muted"
                    >
                      <img
                        src={url}
                        alt={`Product photo ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImageUrls((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="absolute right-1 top-1 rounded-full bg-background/85 p-1 text-foreground opacity-90 hover:bg-destructive hover:text-destructive-foreground"
                        aria-label="Remove image"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {imageUrls.length < 6 && (
                    <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-dashed border-border text-xs text-muted-foreground hover:bg-surface-muted">
                      <ImagePlus className="h-4 w-4" />
                      <span className="text-[10px]">
                        {uploadingGallery ? "..." : "Upload"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleGalleryUpload}
                        disabled={uploadingGallery}
                      />
                    </label>
                  )}
                </div>
              </div>

              {isEditMode && (
                <div className="flex justify-end pt-2">
                  <Button
                    onClick={() => updateProductMutation.mutate()}
                    disabled={
                      updateProductMutation.isPending ||
                      !name.trim() ||
                      !productCode.trim()
                    }
                  >
                    <Save className="mr-1.5 h-4 w-4" />
                    {updateProductMutation.isPending
                      ? "Saving..."
                      : "Save Product Details"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Variants Card */}
          <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="font-serif text-lg">
                  Product Variants ({variants.length})
                </CardTitle>
                <CardDescription>
                  Every product has at least 1 default variant. Set different
                  prices, COGS, stock, colors, sizes, dimensions, weight, or
                  custom attributes per variant.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addVariantDraft}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Variant
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {variants.map((v, idx) => (
                <div
                  key={v.localId}
                  className="rounded-[var(--radius-lg)] border border-border bg-surface-muted/35 p-4 space-y-4"
                >
                  {/* Variant Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {v.label || `Variant #${idx + 1}`}
                      </span>
                      {v.is_default && (
                        <Badge variant="secondary" className="gap-1 text-[11px]">
                          <Star className="h-3 w-3" />
                          Default
                        </Badge>
                      )}
                      {!v.is_active && (
                        <Badge variant="outline" className="text-[11px]">
                          Inactive
                        </Badge>
                      )}
                      {!v.id && isEditMode && (
                        <Badge variant="outline" className="text-[11px]">
                          Unsaved
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!v.is_default && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            updateVariantLocal(v.localId, { is_default: true })
                          }
                        >
                          Set Default
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => duplicateVariantDraft(v)}
                        title="Duplicate variant"
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        Duplicate
                      </Button>
                      {isEditMode && v.id && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPriceHistoryVariant({
                              id: v.id!,
                              label: v.label,
                              price: Number(v.price) || 0,
                              cost: Number(v.cost_price) || 0,
                            });
                            setRotatePriceVal(v.price);
                            setRotateCostVal(v.cost_price);
                          }}
                        >
                          <History className="mr-1 h-3.5 w-3.5" />
                          Price History
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={variants.length <= 1}
                        onClick={() => handleDeleteVariant(v)}
                        title="Delete variant"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  {/* Row 1: Label, SKU, Price, COGS, Stock */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="space-y-1">
                      <Label className="text-xs">Variant Label *</Label>
                      <Input
                        value={v.label}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            label: e.target.value,
                          })
                        }
                        placeholder="e.g. Gold / XL"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">SKU (optional)</Label>
                      <Input
                        value={v.sku}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            sku: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="e.g. TSH-01-XL"
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Selling Price (IDR) *</Label>
                      <Input
                        type="number"
                        min={0}
                        value={v.price}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            price: e.target.value,
                          })
                        }
                        placeholder="150000"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">COGS (IDR)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={v.cost_price}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            cost_price: e.target.value,
                          })
                        }
                        placeholder="75000"
                      />
                    </div>
                    {type === "ready_stock" ? (
                      <div className="space-y-1">
                        <Label className="text-xs">Stock Qty</Label>
                        <Input
                          type="number"
                          min={0}
                          value={v.stock_qty}
                          onChange={(e) =>
                            updateVariantLocal(v.localId, {
                              stock_qty: e.target.value,
                            })
                          }
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label className="text-xs">Status</Label>
                        <div className="flex h-9 items-center gap-2">
                          <Switch
                            checked={v.is_active}
                            onChange={(e) =>
                              updateVariantLocal(v.localId, {
                                is_active: e.target.checked,
                              })
                            }
                          />
                          <span className="text-xs text-muted-foreground">
                            {v.is_active ? "Active" : "Hidden"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Row 2: Dedicated Color Picker & Size Picker */}
                  <div className="grid gap-4 lg:grid-cols-2">
                    {/* Color Picker */}
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-surface p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">
                          Color (optional)
                        </Label>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-muted-foreground">
                            {v.hasColor ? "Enabled" : "Off"}
                          </span>
                          <Switch
                            checked={v.hasColor}
                            onChange={(e) =>
                              updateVariantLocal(v.localId, {
                                hasColor: e.target.checked,
                              })
                            }
                          />
                        </div>
                      </div>
                      {v.hasColor && (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {VARIANT_COLOR_PRESETS.map((preset) => (
                              <button
                                key={preset.hex}
                                type="button"
                                onClick={() =>
                                  updateVariantLocal(v.localId, {
                                    color_name: preset.name,
                                    color_hex: preset.hex,
                                  })
                                }
                                title={preset.name}
                                className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                                  v.color_hex.toLowerCase() ===
                                  preset.hex.toLowerCase()
                                    ? "border-primary ring-2 ring-primary/30"
                                    : "border-border"
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={v.color_hex}
                              onChange={(e) =>
                                updateVariantLocal(v.localId, {
                                  color_hex: e.target.value,
                                })
                              }
                              className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-0.5"
                              aria-label="Pick custom color hex"
                            />
                            <Input
                              className="h-8 flex-1 text-xs"
                              value={v.color_name}
                              onChange={(e) =>
                                updateVariantLocal(v.localId, {
                                  color_name: e.target.value,
                                })
                              }
                              placeholder="Color name (e.g. Gold)"
                            />
                            <Input
                              className="h-8 w-24 font-mono text-xs"
                              value={v.color_hex}
                              onChange={(e) =>
                                updateVariantLocal(v.localId, {
                                  color_hex: e.target.value,
                                })
                              }
                              placeholder="#C89B3C"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Size Picker */}
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-surface p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">
                          Size (optional — T-shirt presets or custom)
                        </Label>
                        {v.size && (
                          <button
                            type="button"
                            onClick={() =>
                              updateVariantLocal(v.localId, { size: "" })
                            }
                            className="text-[11px] text-muted-foreground hover:text-foreground"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TSHIRT_SIZE_PRESETS.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() =>
                              updateVariantLocal(v.localId, {
                                size: v.size === sz ? "" : sz,
                              })
                            }
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                              v.size === sz
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-surface-muted/60 hover:bg-surface-muted"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                      <Input
                        className="h-8 text-xs"
                        value={v.size}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            size: e.target.value,
                          })
                        }
                        placeholder="Or enter custom size (e.g. 42, 250g, One Size)"
                      />
                    </div>
                  </div>

                  {/* Row 3: Weight, Dimensions, Variant Image */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="space-y-1">
                      <Label className="text-xs">Weight (kg)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={v.weight_kg}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            weight_kg: e.target.value,
                          })
                        }
                        placeholder="0.35"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Length (cm)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        value={v.dim_length}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            dim_length: e.target.value,
                          })
                        }
                        placeholder="20"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Width (cm)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        value={v.dim_width}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            dim_width: e.target.value,
                          })
                        }
                        placeholder="15"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Height (cm)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        value={v.dim_height}
                        onChange={(e) =>
                          updateVariantLocal(v.localId, {
                            dim_height: e.target.value,
                          })
                        }
                        placeholder="5"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Variant Image</Label>
                      <div className="flex items-center gap-2">
                        {v.image_url ? (
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded border border-border">
                            <img
                              src={v.image_url}
                              alt={v.label}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateVariantLocal(v.localId, { image_url: "" })
                              }
                              className="absolute inset-0 flex items-center justify-center bg-background/70 opacity-0 hover:opacity-100"
                              aria-label="Remove variant image"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : null}
                        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-surface px-2.5 text-xs hover:bg-surface-muted">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>
                            {uploadingVariantLocalId === v.localId
                              ? "..."
                              : v.image_url
                                ? "Replace"
                                : "Upload"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleVariantImageUpload(v.localId, e)
                            }
                            disabled={uploadingVariantLocalId === v.localId}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Custom Key-Value Attributes */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium">
                        Custom Attributes (Key–Value)
                      </Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateVariantLocal(v.localId, {
                            custom_attributes: [
                              ...v.custom_attributes,
                              { key: "", value: "" },
                            ],
                          })
                        }
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        Add Attribute
                      </Button>
                    </div>
                    {v.custom_attributes.length > 0 && (
                      <div className="space-y-2">
                        {v.custom_attributes.map((attr, attrIdx) => (
                          <div
                            key={attrIdx}
                            className="flex items-center gap-2"
                          >
                            <Input
                              className="h-8 flex-1 text-xs"
                              value={attr.key}
                              onChange={(e) => {
                                const next = [...v.custom_attributes];
                                next[attrIdx] = {
                                  ...attr,
                                  key: e.target.value,
                                };
                                updateVariantLocal(v.localId, {
                                  custom_attributes: next,
                                });
                              }}
                              placeholder="Attribute (e.g. Material)"
                            />
                            <Input
                              className="h-8 flex-1 text-xs"
                              value={attr.value}
                              onChange={(e) => {
                                const next = [...v.custom_attributes];
                                next[attrIdx] = {
                                  ...attr,
                                  value: e.target.value,
                                };
                                updateVariantLocal(v.localId, {
                                  custom_attributes: next,
                                });
                              }}
                              placeholder="Value (e.g. 100% Organic Cotton)"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() =>
                                updateVariantLocal(v.localId, {
                                  custom_attributes: v.custom_attributes.filter(
                                    (_, i) => i !== attrIdx
                                  ),
                                })
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Per-variant footer in edit mode */}
                  {isEditMode && (
                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      {type === "ready_stock" ? (
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={v.is_active}
                            onChange={(e) =>
                              updateVariantLocal(v.localId, {
                                is_active: e.target.checked,
                              })
                            }
                          />
                          <span className="text-xs text-muted-foreground">
                            {v.is_active ? "Visible to buyers" : "Hidden"}
                          </span>
                        </div>
                      ) : (
                        <div />
                      )}
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveVariant(v, idx)}
                        disabled={
                          savingVariantLocalId === v.localId ||
                          !v.label.trim() ||
                          v.price === ""
                        }
                      >
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                        {savingVariantLocalId === v.localId
                          ? "Saving..."
                          : v.id
                            ? "Save Variant"
                            : "Create Variant"}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {!isEditMode && (
            <div className="flex items-center justify-end gap-3">
              <Button variant="outline" asChild>
                <Link href="/admin/products">Cancel</Link>
              </Button>
              <Button
                onClick={() => createProductMutation.mutate()}
                disabled={
                  createProductMutation.isPending ||
                  !name.trim() ||
                  variants.some((v) => !v.label.trim() || v.price === "")
                }
              >
                <Save className="mr-1.5 h-4 w-4" />
                {createProductMutation.isPending
                  ? "Creating Product..."
                  : "Create Product"}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Per-Variant Price History Dialog */}
      <Dialog
        open={Boolean(priceHistoryVariant)}
        onOpenChange={(open) => !open && setPriceHistoryVariant(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Price & COGS Log — {priceHistoryVariant?.label}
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
                value={rotatePriceVal}
                onChange={(e) => setRotatePriceVal(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">New COGS (IDR)</Label>
              <Input
                type="number"
                min={0}
                value={rotateCostVal}
                onChange={(e) => setRotateCostVal(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <Button
                size="sm"
                className="w-full"
                onClick={() => rotateVariantPriceMutation.mutate()}
                disabled={rotateVariantPriceMutation.isPending}
              >
                {rotateVariantPriceMutation.isPending
                  ? "Rotating price..."
                  : "Record New Active Price"}
              </Button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {loadingPriceHistory ? (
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
                  {(variantPriceHistoryData?.prices ?? []).map((row) => (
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
