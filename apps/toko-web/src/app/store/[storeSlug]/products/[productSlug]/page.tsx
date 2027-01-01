import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@niwa/ui/primitives";
import { ProductDetailActions } from "@/components/storefront/product-detail-actions";
import { getProductDetail, PUBLIC_SITE_URL } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; productSlug: string }>;
}): Promise<Metadata> {
  const { storeSlug, productSlug } = await params;
  const payload = await getProductDetail(storeSlug, productSlug);
  if (!payload) return { title: "Product Not Found" };

  const { store, product } = payload;
  const canonicalUrl = `${PUBLIC_SITE_URL}/store/${store.slug}/products/${product.slug}`;
  const description =
    product.description || `${product.name} from ${store.name}.`;

  return {
    title: `${product.name} — ${store.name}`,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${product.name} — ${store.name}`,
      description,
      url: canonicalUrl,
      ...(product.image_urls[0]
        ? { images: [{ url: product.image_urls[0] }] }
        : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ storeSlug: string; productSlug: string }>;
}) {
  const { storeSlug, productSlug } = await params;
  const payload = await getProductDetail(storeSlug, productSlug);
  if (!payload) notFound();

  const { store, product, preorder_batches } = payload;
  const effectivePrice = product.discounted_price ?? product.min_price;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    sku: product.product_code || undefined,
    name: product.name,
    description: product.description,
    ...(product.image_urls[0] ? { image: product.image_urls } : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: effectivePrice,
      availability:
        product.type === "ready_stock"
          ? product.total_stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock"
          : preorder_batches.some(
                (b) => b.remaining_quota === null || b.remaining_quota > 0
              )
            ? "https://schema.org/PreOrder"
            : "https://schema.org/SoldOut",
      url: `${PUBLIC_SITE_URL}/store/${store.slug}/products/${product.slug}`,
    },
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Button variant="ghost" size="sm" asChild>
        <Link href={`/store/${store.slug}`}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to {store.name}
        </Link>
      </Button>

      <ProductDetailActions
        storeSlug={store.slug}
        product={product}
        preorderBatches={preorder_batches}
      />
    </div>
  );
}
