import { z } from "zod";

export const PreorderBatchStatusSchema = z.enum([
  "draft",
  "open",
  "closed",
  "completed",
]);
export type PreorderBatchStatus = z.infer<typeof PreorderBatchStatusSchema>;

export const CreatePreorderBatchSchema = z
  .object({
    product_id: z.string().trim().min(1),
    batch_name: z.string().trim().min(2).max(100),
    open_at: z.string().datetime({ offset: true }).or(z.string().min(10)),
    close_at: z.string().datetime({ offset: true }).or(z.string().min(10)),
    max_quota: z.number().int().min(1).max(100000).nullable(),
    estimated_ship_date: z.string().trim().min(4).max(40),
    allow_dp: z.boolean().default(false),
    dp_percentage: z.number().int().min(10).max(90).nullable().optional(),
    status: PreorderBatchStatusSchema.default("open"),
  })
  .refine(
    (val) => !val.allow_dp || (typeof val.dp_percentage === "number" && val.dp_percentage >= 10 && val.dp_percentage <= 90),
    {
      message: "DP percentage (10-90%) is required when DP is enabled",
      path: ["dp_percentage"],
    }
  );
export type CreatePreorderBatchInput = z.infer<typeof CreatePreorderBatchSchema>;

export const UpdatePreorderBatchSchema = z.object({
  batch_name: z.string().trim().min(2).max(100).optional(),
  open_at: z.string().min(10).optional(),
  close_at: z.string().min(10).optional(),
  max_quota: z.number().int().min(1).max(100000).nullable().optional(),
  estimated_ship_date: z.string().trim().min(4).max(40).optional(),
  allow_dp: z.boolean().optional(),
  dp_percentage: z.number().int().min(10).max(90).nullable().optional(),
  status: PreorderBatchStatusSchema.optional(),
});
export type UpdatePreorderBatchInput = z.infer<typeof UpdatePreorderBatchSchema>;

export interface PreorderBatchDto {
  id: string;
  store_id: string;
  product_id: string;
  product_name?: string;
  product_slug?: string;
  product_image_url?: string | null;
  product_price?: number;
  discounted_price?: number | null;
  batch_name: string;
  open_at: string;
  close_at: string;
  max_quota: number | null;
  reserved_qty: number;
  remaining_quota: number | null;
  estimated_ship_date: string;
  allow_dp: boolean;
  dp_percentage: number | null;
  status: PreorderBatchStatus;
}
