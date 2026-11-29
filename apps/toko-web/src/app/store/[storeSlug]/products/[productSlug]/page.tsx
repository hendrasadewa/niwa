import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Badge, Button } from "@niwa/ui/primitives";
import { ProductDetailActions } from "@/components/storefront/product-detail-actions";
import { formatIdr } from "@/lib/format";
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
  const effectivePrice = product.discounted_price ?? product.current_price;
  const hasDiscount =
    typeof product.discounted_price === "number" &&
    product.discounted_price < product.current_price;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    ...(product.image_urls[0] ? { image: product.image_urls } : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: effectivePrice,
      availability:
        product.type === "ready_stock"
          ? product.stock_qty > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock"
          : preorder_batches.some((b) => b.remaining_quota > 0)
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

      <div className="grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-surface-muted aspect-square">
          {product.image_urls[0] ? (
            <img
              src={product.image_urls[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground/40">
              <ShoppingBag className="h-12 w-12" />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {product.type === "ready_stock" ? "Ready Stock" : "Pre-order"}
              </Badge>
              {product.active_discount_label && (
                <Badge>{product.active_discount_label}</Badge>
              )}
            </div>
            <h1 className="font-serif text-3xl font-medium leading-tight">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-2.5 pt-1">
              <span className="font-serif text-2xl font-medium">
                {formatIdr(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-muted-foreground line-through">
                  {formatIdr(product.current_price)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
            {product.description || "Handcrafted with care."}
          </p>

          <ProductDetailActions
            storeSlug={store.slug}
            product={product}
            preorderBatches={preorder_batches}
          />
        </div>
      </div>
    </div>
  );
}
