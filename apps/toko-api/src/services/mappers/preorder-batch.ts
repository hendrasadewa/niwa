import type {
  PreorderBatchDto,
  PreorderBatchStatus,
  ProductDto,
} from "@niwa/toko-validators";
import type { PreorderBatchRow } from "../../db/schema";

export function toPreorderBatchDto(
  row: PreorderBatchRow,
  product?: ProductDto | null
): PreorderBatchDto {
  return {
    id: row.id,
    store_id: row.store_id,
    product_id: row.product_id,
    product_name: product?.name,
    product_slug: product?.slug,
    product_image_url: product?.image_urls[0] ?? null,
    product_price: product?.min_price ?? product?.current_price,
    discounted_price: product?.discounted_price ?? null,
    batch_name: row.batch_name,
    open_at: row.open_at,
    close_at: row.close_at,
    max_quota: row.max_quota,
    reserved_qty: row.reserved_qty,
    remaining_quota:
      row.max_quota === null
        ? null
        : Math.max(0, row.max_quota - row.reserved_qty),
    estimated_ship_date: row.estimated_ship_date,
    allow_dp: row.allow_dp,
    dp_percentage: row.dp_percentage,
    status: row.status as PreorderBatchStatus,
  };
}
