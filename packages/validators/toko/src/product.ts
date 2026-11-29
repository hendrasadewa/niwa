import { z } from "zod";

export const ProductTypeSchema = z.enum(["ready_stock", "preorder"]);
export type ProductType = z.infer<typeof ProductTypeSchema>;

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

export const CreateProductSchema = z.object({
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  type: ProductTypeSchema,
  stock_qty: z.number().int().min(0).default(0),
  image_urls: z.array(z.string().trim().min(1).max(500)).max(6).default([]),
  is_active: z.boolean().default(true),
  price: z.number().int().min(0),
  cost_price: z.number().int().min(0).default(0),
});
export type CreateProductInput = z.infer<typeof CreateProductSchema>;

export const UpdateProductSchema = z.object({
  slug: ProductSlugSchema.optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  type: ProductTypeSchema.optional(),
  stock_qty: z.number().int().min(0).optional(),
  image_urls: z.array(z.string().trim().min(1).max(500)).max(6).optional(),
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

export interface ProductPriceDto {
  id: string;
  product_id: string;
  price: number;
  cost_price: number;
  effective_from: string;
  effective_to: string | null;
}

export interface ProductDto {
  id: string;
  store_id: string;
  slug: string;
  name: string;
  description: string;
  type: ProductType;
  stock_qty: number;
  image_urls: string[];
  is_active: boolean;
  current_price: number;
  current_cost_price?: number;
  discounted_price?: number | null;
  active_discount_label?: string | null;
  created_at: string;
  updated_at: string;
}
