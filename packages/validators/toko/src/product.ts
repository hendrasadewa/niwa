import { z } from "zod";

export const ProductTypeSchema = z.enum(["ready_stock", "preorder"]);
export type ProductType = z.infer<typeof ProductTypeSchema>;

export const TSHIRT_SIZE_PRESETS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "3XL",
] as const;
export type TshirtSizePreset = (typeof TSHIRT_SIZE_PRESETS)[number];

export const VARIANT_COLOR_PRESETS = [
  { name: "Black", hex: "#1C1917" },
  { name: "White", hex: "#FAFAF9" },
  { name: "Natural", hex: "#E7E2D8" },
  { name: "Navy", hex: "#1E3A5F" },
  { name: "Indigo", hex: "#587496" },
  { name: "Sage", hex: "#6B7F6E" },
  { name: "Terracotta", hex: "#B85535" },
  { name: "Gold", hex: "#C89B3C" },
  { name: "Crimson", hex: "#B91C1C" },
  { name: "Blush", hex: "#D48C9E" },
] as const;

export const ProductSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Product slug may only contain lowercase letters, numbers, and hyphens"
  );

export const ProductCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "Product code must be at least 2 characters")
  .max(32, "Product code must be at most 32 characters")
  .regex(
    /^[A-Z0-9][A-Z0-9_-]*$/,
    "Product code may only contain letters, numbers, hyphens, and underscores"
  );

export const VariantSkuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, "SKU must be at least 2 characters")
  .max(48, "SKU must be at most 48 characters")
  .regex(
    /^[A-Z0-9][A-Z0-9_-]*$/,
    "SKU may only contain letters, numbers, hyphens, and underscores"
  );

export const ProductTagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(40)
  .regex(
    /^[a-z0-9][a-z0-9\s_-]*$/,
    "Tag may only contain letters, numbers, spaces, hyphens, and underscores"
  );

export const VariantColorSchema = z.object({
  name: z.string().trim().min(1, "Color name is required").max(40),
  hex: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color hex must be a valid 6-digit hex code"),
});
export type VariantColor = z.infer<typeof VariantColorSchema>;

export const VariantDimensionsSchema = z.object({
  length: z.number().min(0).max(10000),
  width: z.number().min(0).max(10000),
  height: z.number().min(0).max(10000),
});
export type VariantDimensions = z.infer<typeof VariantDimensionsSchema>;

export const CustomAttributeSchema = z.object({
  key: z.string().trim().min(1, "Attribute key is required").max(60),
  value: z.string().trim().min(1, "Attribute value is required").max(160),
});
export type CustomAttribute = z.infer<typeof CustomAttributeSchema>;

export const CreateProductVariantSchema = z.object({
  sku: VariantSkuSchema.nullable().optional().or(z.literal("")),
  label: z.string().trim().min(1, "Variant label is required").max(80).default("Default"),
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
  stock_qty: z.number().int().min(0).default(0),
  price: z.number().int().min(0),
  cost_price: z.number().int().min(0).default(0),
  color: VariantColorSchema.nullable().optional(),
  size: z.string().trim().max(40).nullable().optional().or(z.literal("")),
  weight_kg: z.number().min(0).max(10000).nullable().optional(),
  dimensions_cm: VariantDimensionsSchema.nullable().optional(),
  custom_attributes: z.array(CustomAttributeSchema).max(20).default([]),
  image_url: z.string().trim().max(500).nullable().optional().or(z.literal("")),
  sort_order: z.number().int().min(0).max(999).default(0),
});
export type CreateProductVariantInput = z.infer<typeof CreateProductVariantSchema>;

export const UpdateProductVariantSchema = z.object({
  sku: VariantSkuSchema.nullable().optional().or(z.literal("")),
  label: z.string().trim().min(1).max(80).optional(),
  is_default: z.boolean().optional(),
  is_active: z.boolean().optional(),
  stock_qty: z.number().int().min(0).optional(),
  price: z.number().int().min(0).optional(),
  cost_price: z.number().int().min(0).optional(),
  color: VariantColorSchema.nullable().optional(),
  size: z.string().trim().max(40).nullable().optional().or(z.literal("")),
  weight_kg: z.number().min(0).max(10000).nullable().optional(),
  dimensions_cm: VariantDimensionsSchema.nullable().optional(),
  custom_attributes: z.array(CustomAttributeSchema).max(20).optional(),
  image_url: z.string().trim().max(500).nullable().optional().or(z.literal("")),
  sort_order: z.number().int().min(0).max(999).optional(),
});
export type UpdateProductVariantInput = z.infer<typeof UpdateProductVariantSchema>;

export const CreateCatalogProductTypeSchema = z.object({
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2, "Type name is required").max(60),
  description: z.string().trim().max(240).default(""),
});
export type CreateCatalogProductTypeInput = z.infer<
  typeof CreateCatalogProductTypeSchema
>;

export const UpdateCatalogProductTypeSchema = z.object({
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).optional(),
});
export type UpdateCatalogProductTypeInput = z.infer<
  typeof UpdateCatalogProductTypeSchema
>;

export interface CatalogProductTypeDto {
  id: string;
  store_id: string | null;
  slug: string;
  name: string;
  description: string;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export const CreateProductSchema = z.object({
  product_code: ProductCodeSchema.optional().or(z.literal("")),
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  type: ProductTypeSchema,
  product_type_id: z.string().trim().min(1).nullable().optional(),
  stock_qty: z.number().int().min(0).default(0),
  image_urls: z.array(z.string().trim().min(1).max(500)).max(6).default([]),
  tags: z.array(ProductTagSchema).max(15).default([]),
  is_active: z.boolean().default(true),
  price: z.number().int().min(0).default(0),
  cost_price: z.number().int().min(0).default(0),
  variants: z.array(CreateProductVariantSchema).min(1).max(50).optional(),
});
export type CreateProductInput = z.infer<typeof CreateProductSchema>;

export const UpdateProductSchema = z.object({
  product_code: ProductCodeSchema.optional(),
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  type: ProductTypeSchema.optional(),
  product_type_id: z.string().trim().min(1).nullable().optional(),
  stock_qty: z.number().int().min(0).optional(),
  image_urls: z.array(z.string().trim().min(1).max(500)).max(6).optional(),
  tags: z.array(ProductTagSchema).max(15).optional(),
  is_active: z.boolean().optional(),
  price: z.number().int().min(0).optional(),
  cost_price: z.number().int().min(0).optional(),
});
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;

export const UpdateProductPriceSchema = z.object({
  price: z.number().int().min(0),
  cost_price: z.number().int().min(0),
});
export type UpdateProductPriceInput = z.infer<typeof UpdateProductPriceSchema>;

export const ProductAuditActionSchema = z.enum([
  "product.created",
  "product.updated",
  "product.deleted",
  "variant.created",
  "variant.updated",
  "variant.deleted",
  "variant.price_changed",
]);
export type ProductAuditAction = z.infer<typeof ProductAuditActionSchema>;

export interface ProductAuditFieldDiff {
  before: unknown;
  after: unknown;
}

export interface ProductAuditLogDto {
  id: string;
  store_id: string;
  product_id: string;
  product_code_snapshot: string;
  product_name_snapshot: string;
  variant_id: string | null;
  variant_label_snapshot: string | null;
  actor_user_id: string;
  actor_email: string;
  action: ProductAuditAction;
  changes: Record<string, ProductAuditFieldDiff>;
  created_at: string;
}

export interface ProductPriceDto {
  id: string;
  product_id: string;
  variant_id: string | null;
  price: number;
  cost_price: number;
  effective_from: string;
  effective_to: string | null;
}

export interface ProductVariantDto {
  id: string;
  product_id: string;
  store_id: string;
  sku: string | null;
  label: string;
  is_default: boolean;
  is_active: boolean;
  stock_qty: number;
  current_price: number;
  current_cost_price?: number;
  discounted_price?: number | null;
  active_discount_label?: string | null;
  color: VariantColor | null;
  size: string | null;
  weight_kg: number | null;
  dimensions_cm: VariantDimensions | null;
  custom_attributes: CustomAttribute[];
  image_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductDto {
  id: string;
  store_id: string;
  product_code: string;
  slug: string;
  name: string;
  description: string;
  type: ProductType;
  product_type_id: string | null;
  product_type: CatalogProductTypeDto | null;
  tags: string[];
  variants: ProductVariantDto[];
  stock_qty: number;
  total_stock: number;
  image_urls: string[];
  is_active: boolean;
  current_price: number;
  min_price: number;
  max_price: number;
  current_cost_price?: number;
  discounted_price?: number | null;
  active_discount_label?: string | null;
  created_at: string;
  updated_at: string;
}
