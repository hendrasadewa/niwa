"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  CreditCard,
  ExternalLink,
  Globe,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Store as StoreIcon,
  Tag,
} from "lucide-react";
import { Progress } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  PreorderBatchDto,
  ProductDto,
  PromotionDto,
  StoreDto,
  StoreSectionId,
} from "@niwa/toko-validators";
import { formatDateShort, formatIdr, STORE_LINK_PLATFORMS } from "@/lib/format";
import { useCart } from "@/providers/cart-provider";

export function StorefrontView({
  store,
  readyStockProducts,
  preorderBatches,
  activePromos,
}: {
  store: StoreDto;
  readyStockProducts: ProductDto[];
  preorderBatches: PreorderBatchDto[];
  activePromos: PromotionDto[];
}) {
  const { addReadyStockItem } = useCart();
  const { toast } = useToast();

  const enabledSections = [...store.layout_config]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const handleAddToCart = (product: ProductDto) => {
    addReadyStockItem(store.slug, product, 1);
    toast({
      title: "Added to Ready Stock cart",
      description: `${product.name} added to your cart.`,
    });
  };

  const renderSection = (id: StoreSectionId) => {
    switch (id) {
      case "hero_banner": {
        const heroLinks = (store.social_links ?? []).slice(0, 6);
        return (
          <section
            key={id}
            className="overflow-hidden rounded-[var(--radius-2xl)] border border-border bg-surface shadow-[var(--shadow-card)]"
          >
            {store.banner_url ? (
              <div className="relative h-48 sm:h-64 w-full">
                <img
                  src={store.banner_url}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <h1 className="font-serif text-3xl sm:text-4xl font-medium">
                    {store.name}
                  </h1>
                  {store.bio && (
                    <p className="mt-1.5 max-w-2xl text-sm text-white/90">
                      {store.bio}
                    </p>
                  )}
                  {heroLinks.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {heroLinks.map((link, idx) => (
                        <a
                          key={`${link.platform}-${idx}`}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/25"
                        >
                          {link.label ||
                            STORE_LINK_PLATFORMS[link.platform]?.label ||
                            link.platform}
                          <ExternalLink className="h-2.5 w-2.5 opacity-80" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-primary-soft/45 p-6 sm:p-10">
                <h1 className="font-serif text-3xl sm:text-4xl font-medium">
                  {store.name}
                </h1>
                {store.bio && (
                  <p className="mt-2 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
                    {store.bio}
                  </p>
                )}
                {heroLinks.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {heroLinks.map((link, idx) => (
                      <a
                        key={`${link.platform}-${idx}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                      >
                        {link.label ||
                          STORE_LINK_PLATFORMS[link.platform]?.label ||
                          link.platform}
                        <ExternalLink className="h-3 w-3 opacity-65" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      }

      case "active_promos": {
        const vouchers = activePromos.filter((p) => p.type === "voucher");
        if (vouchers.length === 0) return null;
        return (
          <section key={id} className="space-y-3">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-primary" />
              <h2 className="font-serif text-xl font-medium">Active Promos</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {vouchers.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-border bg-primary-soft/50 px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-primary-soft-foreground">
                        {v.code}
                      </span>
                      <Badge variant="secondary">
                        {v.discount_type === "percentage"
                          ? `${v.discount_value}% OFF`
                          : `${formatIdr(v.discount_value)} OFF`}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {v.min_order_amount > 0
                        ? `Min. order ${formatIdr(v.min_order_amount)} · `
                        : ""}
                      Valid until {formatDateShort(v.ends_at)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(v.code ?? "");
                      toast({ title: `Copied voucher ${v.code}` });
                    }}
                  >
                    Copy
                  </Button>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case "preorder_batches":
        if (preorderBatches.length === 0) return null;
        return (
          <section key={id} id="preorders" className="space-y-4 scroll-mt-20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Limited Quota
                </p>
                <h2 className="font-serif text-2xl font-medium">
                  Open Pre-order Batches
                </h2>
              </div>
              <Badge variant="outline" className="gap-1">
                <Sparkles className="h-3 w-3" />
                Separate PO Checkout
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {preorderBatches.map((batch) => {
                const pct =
                  batch.max_quota > 0
                    ? Math.min(
                        100,
                        Math.round((batch.reserved_qty / batch.max_quota) * 100)
                      )
                    : 0;
                const price =
                  batch.discounted_price ?? batch.product_price ?? 0;

                return (
                  <Card
                    key={batch.id}
                    className="flex flex-col justify-between rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Badge variant="secondary" className="mb-2">
                            {batch.batch_name}
                          </Badge>
                          <CardTitle className="font-serif text-xl font-medium">
                            {batch.product_slug ? (
                              <Link
                                href={`/store/${store.slug}/products/${batch.product_slug}`}
                                className="hover:text-primary transition-colors"
                              >
                                {batch.product_name}
                              </Link>
                            ) : (
                              batch.product_name
                            )}
                          </CardTitle>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-base">
                            {formatIdr(price)}
                          </div>
                          {batch.allow_dp && (
                            <span className="text-[11px] text-primary font-medium">
                              DP {batch.dp_percentage ?? 50}% available
                            </span>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Live Quota
                          </span>
                          <span className="font-medium">
                            {batch.remaining_quota} / {batch.max_quota} slots
                            left
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5" />
                          Est. Ship {batch.estimated_ship_date}
                        </span>
                        <span>Closes {formatDateShort(batch.close_at)}</span>
                      </div>

                      <Button
                        className="w-full"
                        disabled={batch.remaining_quota <= 0}
                        asChild={batch.remaining_quota > 0}
                      >
                        {batch.remaining_quota > 0 ? (
                          <Link
                            href={`/store/${store.slug}/checkout?batch=${batch.id}`}
                          >
                            Reserve Pre-order Slot
                          </Link>
                        ) : (
                          <span>Quota Full</span>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        );

      case "ready_stock_catalog":
        return (
          <section key={id} className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Ships Immediately
              </p>
              <h2 className="font-serif text-2xl font-medium">
                Ready Stock Catalog
              </h2>
            </div>

            {readyStockProducts.length === 0 ? (
              <Card className="rounded-[var(--radius-xl)] border-border bg-surface p-6 text-center text-sm text-muted-foreground">
                No ready-stock products available right now.
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {readyStockProducts.map((product) => {
                  const hasDiscount =
                    typeof product.discounted_price === "number" &&
                    product.discounted_price < product.current_price;

                  return (
                    <Card
                      key={product.id}
                      className="flex flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]"
                    >
                      <div>
                        <Link
                          href={`/store/${store.slug}/products/${product.slug}`}
                          className="block h-44 bg-surface-muted relative overflow-hidden"
                        >
                          {product.image_urls[0] ? (
                            <img
                              src={product.image_urls[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-muted-foreground/40">
                              <ShoppingBag className="h-8 w-8" />
                            </div>
                          )}
                          {product.active_discount_label && (
                            <Badge className="absolute left-3 top-3">
                              {product.active_discount_label}
                            </Badge>
                          )}
                        </Link>
                        <CardHeader className="pb-2">
                          <CardTitle className="font-serif text-lg font-medium leading-snug">
                            <Link
                              href={`/store/${store.slug}/products/${product.slug}`}
                              className="hover:text-primary transition-colors"
                            >
                              {product.name}
                            </Link>
                          </CardTitle>
                          <CardDescription className="line-clamp-2 text-xs">
                            {product.description}
                          </CardDescription>
                        </CardHeader>
                      </div>

                      <CardContent className="space-y-3 pt-2">
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-base">
                              {formatIdr(
                                product.discounted_price ??
                                  product.current_price
                              )}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs text-muted-foreground line-through">
                                {formatIdr(product.current_price)}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {product.stock_qty > 0
                              ? `${product.stock_qty} in stock`
                              : "Out of stock"}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          className="w-full"
                          disabled={product.stock_qty <= 0}
                          onClick={() => handleAddToCart(product)}
                        >
                          <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
                          {product.stock_qty > 0
                            ? "Add to Cart"
                            : "Out of Stock"}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        );

      case "store_info": {
        const links = store.social_links ?? [];
        const socialLinks = links.filter(
          (l) => STORE_LINK_PLATFORMS[l.platform]?.category === "social"
        );
        const marketplaceLinks = links.filter(
          (l) => STORE_LINK_PLATFORMS[l.platform]?.category === "ecommerce"
        );
        const otherLinks = links.filter(
          (l) => STORE_LINK_PLATFORMS[l.platform]?.category === "other"
        );

        return (
          <section key={id}>
            <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
              <CardHeader>
                <CardTitle className="font-serif text-xl font-medium">
                  Store Info, Socials & Marketplaces
                </CardTitle>
                <CardDescription>
                  Manual bank transfer / QRIS verification, official channels,
                  and direct WhatsApp support
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 text-sm">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 font-medium">
                      <CreditCard className="h-4 w-4 text-primary" />
                      Accepted Manual Transfers
                    </div>
                    {store.payment_instructions.bank_accounts.length > 0 ? (
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {store.payment_instructions.bank_accounts.map(
                          (acc, idx) => (
                            <li key={idx}>
                              <strong>{acc.bank_name}</strong> ·{" "}
                              {acc.account_number} ({acc.account_holder})
                            </li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Payment details will be displayed upon checkout.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 font-medium">
                      <MessageCircle className="h-4 w-4 text-primary" />
                      Direct Seller Contact
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Questions about sizing, grind, or shipping? Reach us
                      directly on WhatsApp.
                    </p>
                    <Button size="sm" variant="outline" asChild>
                      <a
                        href={`https://wa.me/${store.whatsapp_number.replace(/\D+/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Chat on WhatsApp
                      </a>
                    </Button>
                  </div>
                </div>

                {(socialLinks.length > 0 ||
                  marketplaceLinks.length > 0 ||
                  otherLinks.length > 0) && (
                  <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                    {socialLinks.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          <Globe className="h-3.5 w-3.5 text-primary" />
                          Social Media
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {socialLinks.map((link, idx) => (
                            <a
                              key={`${link.platform}-${idx}`}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                            >
                              <span>
                                {link.label ||
                                  STORE_LINK_PLATFORMS[link.platform]?.label ||
                                  link.platform}
                              </span>
                              <ExternalLink className="h-3 w-3 opacity-65" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {(marketplaceLinks.length > 0 || otherLinks.length > 0) && (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          <StoreIcon className="h-3.5 w-3.5 text-primary" />
                          Official Marketplaces & Links
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {[...marketplaceLinks, ...otherLinks].map(
                            (link, idx) => (
                              <a
                                key={`${link.platform}-${idx}`}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                              >
                                <span>
                                  {link.label ||
                                    STORE_LINK_PLATFORMS[link.platform]
                                      ?.label ||
                                    link.platform}
                                </span>
                                <ExternalLink className="h-3 w-3 opacity-65" />
                              </a>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        );
      }
    }
  };

  return (
    <div className="space-y-10">
      {enabledSections.map((sec) => renderSection(sec.id))}
    </div>
  );
}
