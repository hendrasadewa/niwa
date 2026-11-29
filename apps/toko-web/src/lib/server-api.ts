import { getCloudflareContext } from "@opennextjs/cloudflare";
import type {
  CatalogProductTypeDto,
  OrderDto,
  PreorderBatchDto,
  ProductDto,
  PromotionDto,
  StoreDto,
} from "@niwa/toko-validators";

const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8792";

export const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://toko.hendrasadewa.com";

interface CloudflareEnvWithTokoApi {
  TOKO_API?: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

async function fetchTokoApi<T>(path: string): Promise<T | null> {
  let response: Response | null = null;

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx.env as unknown as CloudflareEnvWithTokoApi;
    if (env?.TOKO_API) {
      response = await env.TOKO_API.fetch(`https://toko-api.internal${path}`, {
        headers: { Accept: "application/json" },
      });
    }
  } catch {
    // Not inside Cloudflare Worker runtime (next dev / build) — use HTTP fallback
  }

  if (!response) {
    try {
      response = await fetch(`${DEFAULT_API_URL}${path}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
    } catch {
      return null;
    }
  }

  if (response.status === 404 || !response.ok) return null;

  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface StorefrontPayload {
  store: StoreDto;
  ready_stock_products: ProductDto[];
  preorder_batches: PreorderBatchDto[];
  active_promos: PromotionDto[];
  product_types?: CatalogProductTypeDto[];
  tags?: string[];
}

export interface ProductDetailPayload {
  store: StoreDto;
  product: ProductDto;
  preorder_batches: PreorderBatchDto[];
}

export interface OrderTrackingPayload {
  store: StoreDto;
  order: OrderDto;
}

export async function getPublicStores(): Promise<StoreDto[]> {
  const data = await fetchTokoApi<{ stores: StoreDto[] }>(
    "/api/v1/public/stores"
  );
  return data?.stores ?? [];
}

export async function getStorefrontBySlug(
  slug: string
): Promise<StorefrontPayload | null> {
  return fetchTokoApi<StorefrontPayload>(
    `/api/v1/public/stores/${encodeURIComponent(slug)}`
  );
}

export async function getProductDetail(
  storeSlug: string,
  productSlug: string
): Promise<ProductDetailPayload | null> {
  return fetchTokoApi<ProductDetailPayload>(
    `/api/v1/public/stores/${encodeURIComponent(storeSlug)}/products/${encodeURIComponent(productSlug)}`
  );
}

export async function getPublicOrder(
  storeSlug: string,
  orderToken: string
): Promise<OrderTrackingPayload | null> {
  return fetchTokoApi<OrderTrackingPayload>(
    `/api/v1/public/stores/${encodeURIComponent(storeSlug)}/orders/${encodeURIComponent(orderToken)}`
  );
}
