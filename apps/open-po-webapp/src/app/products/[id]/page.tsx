"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Package,
  Star,
} from "lucide-react";
import { EmptyState } from "@niwa/ui/components";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Badge,
} from "@niwa/ui/primitives";
import { BackLink, DetailSplitLayout } from "@niwa/ui/templates";
import { apiClient, getProductImageUrl } from "@/lib/api";
import type { Product, ProductReview, ReviewSummary } from "@/types/api";
import { formatCurrencyIDR, formatUnixDate } from "@/lib/utils";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const { data: productData, isLoading: productLoading } = useQuery({
    queryKey: ["product-detail", productId],
    queryFn: () =>
      apiClient.get<{ product: Product }>(
        `/api/v1/products/${encodeURIComponent(productId)}`
      ),
    enabled: Boolean(productId),
  });

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: () =>
      apiClient.get<{
        product_id: string;
        summary: ReviewSummary;
        reviews: ProductReview[];
      }>(`/api/v1/products/${encodeURIComponent(productId)}/reviews`),
    enabled: Boolean(productId),
  });

  if (productLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const product = productData?.product;
  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="Product Not Found"
          action={
            <Button variant="outline" asChild>
              <Link href="/">Back to Explore</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const summary = reviewsData?.summary ??
    product.review_summary ?? { average_rating: 0, total_reviews: 0 };
  const reviews = reviewsData?.reviews ?? [];

  return (
    <DetailSplitLayout
      maxWidth="5xl"
      ratio="1:1"
      className="px-4 py-8 sm:px-6 lg:px-8"
      topBar={
        <BackLink variant="ghost" asChild>
          <Link href={`/stores/${product.store_id}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Storefront
          </Link>
        </BackLink>
      }
      primary={
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border bg-muted">
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getProductImageUrl(product.id, product.image_url)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Package className="h-16 w-16 text-muted-foreground" />
          )}
        </div>
      }
      secondary={
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Master Catalog Item</Badge>
            {product.is_archived && <Badge variant="outline">Archived</Badge>}
          </div>

          <h1 className="font-serif text-2xl font-medium tracking-[-0.015em] sm:text-3xl">
            {product.name}
          </h1>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-warning">
              <Star className="h-4 w-4 fill-current" />
              <span className="text-sm font-bold text-foreground">
                {summary.average_rating.toFixed(1)}
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              ({summary.total_reviews} verified{" "}
              {summary.total_reviews === 1 ? "review" : "reviews"})
            </span>
          </div>

          <div className="pt-2">
            <p className="text-xs text-muted-foreground">Base Catalog Price</p>
            <p className="text-2xl font-bold">
              {formatCurrencyIDR(product.base_price)}
            </p>
          </div>

          <div className="rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed">
            {product.description}
          </div>

          <Button className="w-full" asChild>
            <Link href={`/stores/${product.store_id}`}>
              View Active Pre-Order Waves for This Store
            </Link>
          </Button>
        </div>
      }
      footer={
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquare className="h-5 w-5" />
              Verified Post-Delivery Customer Reviews ({summary.total_reviews})
            </CardTitle>
            <CardDescription>
              Reviews can only be submitted by members after their pre-order is
              marked as &ldquo;Received by Customer&rdquo;.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reviewsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : reviews.length === 0 ? (
              <EmptyState
                title="No reviews yet"
                description="No reviews submitted for this product yet."
              />
            ) : (
              <div className="divide-y">
                {reviews.map((rev) => (
                  <div key={rev.id} className="space-y-1.5 py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {rev.customer_name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatUnixDate(rev.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-warning">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < rev.rating
                              ? "fill-current"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="pt-1 text-sm text-foreground/90">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      }
    />
  );
}
