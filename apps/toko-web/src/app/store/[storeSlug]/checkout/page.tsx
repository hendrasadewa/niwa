import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/storefront/checkout-client";
import { getStorefrontBySlug } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function StoreCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ batch?: string }>;
}) {
  const { storeSlug } = await params;
  const { batch } = await searchParams;
  const payload = await getStorefrontBySlug(storeSlug);
  if (!payload) notFound();

  const selectedBatch = batch
    ? (payload.preorder_batches.find((b) => b.id === batch) ?? null)
    : null;

  return (
    <CheckoutClient store={payload.store} selectedBatch={selectedBatch} />
  );
}
