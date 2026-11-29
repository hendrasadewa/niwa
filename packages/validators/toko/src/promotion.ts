import { z } from "zod";

export const PromotionTypeSchema = z.enum(["voucher", "item_discount"]);
export type PromotionType = z.infer<typeof PromotionTypeSchema>;

export const DiscountTypeSchema = z.enum(["fixed", "percentage"]);
export type DiscountType = z.infer<typeof DiscountTypeSchema>;

export const CreatePromotionSchema = z
  .object({
    type: PromotionTypeSchema,
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3)
      .max(32)
      .regex(/^[A-Z0-9_-]+$/, "Voucher code must be uppercase letters, numbers, _ or -")
      .nullable()
      .optional(),
    target_product_id: z.string().trim().min(1).nullable().optional(),
    discount_type: DiscountTypeSchema,
    discount_value: z.number().int().min(1),
    min_order_amount: z.number().int().min(0).default(0),
    max_uses: z.number().int().min(1).nullable().optional(),
    starts_at: z.string().min(10),
    ends_at: z.string().min(10),
    is_active: z.boolean().default(true),
  })
  .refine(
    (val) => val.type !== "voucher" || Boolean(val.code && val.code.length >= 3),
    { message: "Voucher code is required for voucher promotions", path: ["code"] }
  )
  .refine(
    (val) => val.type !== "item_discount" || Boolean(val.target_product_id),
    {
      message: "Target product is required for item discounts",
      path: ["target_product_id"],
    }
  )
  .refine(
    (val) => val.discount_type !== "percentage" || val.discount_value <= 100,
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["discount_value"],
    }
  );
export type CreatePromotionInput = z.infer<typeof CreatePromotionSchema>;

export const UpdatePromotionSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9_-]+$/)
    .nullable()
    .optional(),
  target_product_id: z.string().trim().min(1).nullable().optional(),
  discount_type: DiscountTypeSchema.optional(),
  discount_value: z.number().int().min(1).optional(),
  min_order_amount: z.number().int().min(0).optional(),
  max_uses: z.number().int().min(1).nullable().optional(),
  starts_at: z.string().min(10).optional(),
  ends_at: z.string().min(10).optional(),
  is_active: z.boolean().optional(),
});
export type UpdatePromotionInput = z.infer<typeof UpdatePromotionSchema>;

export const ValidateVoucherSchema = z.object({
  code: z.string().trim().toUpperCase().min(1).max(32),
  subtotal: z.number().int().min(0),
});
export type ValidateVoucherInput = z.infer<typeof ValidateVoucherSchema>;

export interface PromotionDto {
  id: string;
  store_id: string;
  type: PromotionType;
  code: string | null;
  target_product_id: string | null;
  target_product_name?: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}
