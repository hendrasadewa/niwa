import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StorefrontView } from "@/components/storefront/storefront-view";
import { getStorefrontBySlug, PUBLIC_SITE_URL } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}): Promise<Metadata> {
  const { storeSlug } = await params;
  const payload = await getStorefrontBySlug(storeSlug);
  if (!payload) return { title: "Store Not Found" };

  const { store } = payload;
  const canonicalUrl = `${PUBLIC_SITE_URL}/store/${store.slug}`;
  const description =
    store.bio || `Shop ready-stock & pre-order items from ${store.name}.`;

  return {
    title: store.name,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: store.name,
      description,
      url: canonicalUrl,
      type: "website",
      ...(store.banner_url ? { images: [{ url: store.banner_url }] } : {}),
    },
  };
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const payload = await getStorefrontBySlug(storeSlug);
  if (!payload) notFound();

  const { store } = payload;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: store.name,
    description: store.bio,
    url: `${PUBLIC_SITE_URL}/store/${store.slug}`,
    ...(store.banner_url ? { image: store.banner_url } : {}),
    telephone: store.whatsapp_number,
    ...(store.social_links?.length
      ? { sameAs: store.social_links.map((l) => l.url) }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontView
        store={payload.store}
        readyStockProducts={payload.ready_stock_products}
        preorderBatches={payload.preorder_batches}
        activePromos={payload.active_promos}
        productTypes={payload.product_types ?? []}
        tags={payload.tags ?? []}
      />
    </>
  );
}
