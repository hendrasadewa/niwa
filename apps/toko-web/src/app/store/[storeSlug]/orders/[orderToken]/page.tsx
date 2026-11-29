import { notFound } from "next/navigation";
import { OrderTrackerClient } from "@/components/storefront/order-tracker-client";
import { getPublicOrder } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function PublicOrderTrackingPage({
  params,
}: {
  params: Promise<{ storeSlug: string; orderToken: string }>;
}) {
  const { storeSlug, orderToken } = await params;
  const payload = await getPublicOrder(storeSlug, orderToken);
  if (!payload) notFound();

  return (
    <OrderTrackerClient store={payload.store} initialOrder={payload.order} />
  );
}
