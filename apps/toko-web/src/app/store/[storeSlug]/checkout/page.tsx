import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/storefront/checkout-client";
import { getProductDetail, getStorefrontBySlug } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function StoreCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ batch?: string; variant?: string }>;
}) {
  const { storeSlug } = await params;
  const { batch, variant } = await searchParams;
  const payload = await getStorefrontBySlug(storeSlug);
  if (!payload) notFound();

  const selectedBatch = batch
    ? (payload.preorder_batches.find((b) => b.id === batch) ?? null)
    : null;

  let batchProduct = null;
  if (selectedBatch?.product_slug) {
    const detail = await getProductDetail(
      storeSlug,
      selectedBatch.product_slug
    );
    batchProduct = detail?.product ?? null;
  }

  return (
    <CheckoutClient
      store={payload.store}
      selectedBatch={selectedBatch}
      batchProduct={batchProduct}
      initialVariantId={variant ?? null}
    />
  );
}
