import { z } from "zod";
import type { OrderChannel } from "./order";

export const SalesReportQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});
export type SalesReportQuery = z.infer<typeof SalesReportQuerySchema>;

export interface ChannelBreakdownDto {
  channel: OrderChannel;
  order_count: number;
  gross_revenue: number;
  total_cogs: number;
  gross_margin: number;
}

export interface ProductSalesBreakdownDto {
  product_id: string;
  product_name: string;
  units_sold: number;
  gross_revenue: number;
  total_cogs: number;
  gross_margin: number;
}

export interface SalesReportDto {
  total_orders: number;
  verified_orders: number;
  pending_verification_payments: number;
  gross_revenue: number;
  total_cogs: number;
  gross_margin: number;
  margin_percentage: number;
  by_channel: ChannelBreakdownDto[];
  by_product: ProductSalesBreakdownDto[];
}
