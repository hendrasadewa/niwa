import { z } from "zod";

export const ShipmentMethodSchema = z.enum(["courier", "instant", "pickup"]);
export type ShipmentMethod = z.infer<typeof ShipmentMethodSchema>;

export const ShipmentStatusSchema = z.enum([
  "preparing",
  "shipped",
  "delivered",
  "failed",
  "cancelled",
]);
export type ShipmentStatus = z.infer<typeof ShipmentStatusSchema>;

export const CreateShipmentSchema = z
  .object({
    method: ShipmentMethodSchema.default("courier"),
    courier: z.string().trim().max(80).default(""),
    tracking_number: z.string().trim().max(120).nullable().optional(),
    status: ShipmentStatusSchema.default("shipped"),
    notes: z.string().trim().max(300).nullable().optional(),
    replace_active_shipment: z.boolean().default(true),
    replace_reason: z.string().trim().max(200).nullable().optional(),
  })
  .refine(
    (val) => val.method === "pickup" || val.courier.trim().length >= 1,
    {
      message: "Courier name is required",
      path: ["courier"],
    }
  );
export type CreateShipmentInput = z.infer<typeof CreateShipmentSchema>;

export const UpdateShipmentSchema = z.object({
  method: ShipmentMethodSchema.optional(),
  courier: z.string().trim().min(1).max(80).optional(),
  tracking_number: z.string().trim().max(120).nullable().optional(),
  status: ShipmentStatusSchema.optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});
export type UpdateShipmentInput = z.infer<typeof UpdateShipmentSchema>;

export interface OrderShipmentDto {
  id: string;
  order_id: string;
  store_id: string;
  method: ShipmentMethod;
  courier: string;
  tracking_number: string | null;
  status: ShipmentStatus;
  notes: string | null;
  superseded_by_shipment_id: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}
