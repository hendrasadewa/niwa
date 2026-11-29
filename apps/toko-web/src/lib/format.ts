import type {
  OrderDto,
  OrderStatus,
  StoreDto,
  StoreLinkPlatform,
  StoreThemeConfig,
  StoreThemePreset,
} from "@niwa/toko-validators";

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    badgeClass: string;
  }
> = {
  pending_payment: {
    label: "Pending Payment",
    variant: "outline",
    badgeClass:
      "bg-warning-soft text-warning-foreground border border-warning-border",
  },
  dp_paid: {
    label: "DP Paid",
    variant: "outline",
    badgeClass: "bg-info-soft text-info-foreground border border-info-border",
  },
  paid: {
    label: "Paid",
    variant: "outline",
    badgeClass:
      "bg-success-soft text-success-foreground border border-success-border",
  },
  in_production: {
    label: "In Production",
    variant: "outline",
    badgeClass: "bg-info-soft text-info-foreground border border-info-border",
  },
  ready_to_ship: {
    label: "Ready to Ship",
    variant: "outline",
    badgeClass: "bg-primary-soft text-primary-soft-foreground border border-border",
  },
  completed: {
    label: "Completed",
    variant: "outline",
    badgeClass:
      "bg-success-soft text-success-foreground border border-success-border",
  },
  cancelled: {
    label: "Cancelled",
    variant: "destructive",
    badgeClass:
      "bg-danger-soft text-danger-foreground border border-danger-border",
  },
};

export function buildWhatsAppOrderLink(
  store: StoreDto,
  order: OrderDto,
  trackingUrl: string
): string {
  const digits = store.whatsapp_number.replace(/\D+/g, "");
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const itemsText = order.items
    .map(
      (i) =>
        `• ${i.product_name_snapshot} ×${i.quantity} (${formatIdr(i.line_total)})`
    )
    .join("\n");

  const lines = [
    `Hi ${store.name}! I just placed order *${order.order_number}*.`,
    "",
    itemsText,
    "",
    `Total: *${formatIdr(order.total_amount)}*`,
    order.payment_plan === "dp"
      ? `Payment Plan: DP (${formatIdr(order.dp_amount_due)} due now, remaining ${formatIdr(order.remaining_amount_due)})`
      : "Payment Plan: Full upfront",
    `Track Order: ${trackingUrl}`,
  ];
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export const STORE_THEME_PRESETS: Record<
  StoreThemePreset,
  {
    label: string;
    primaryLight: string;
    primaryDark: string;
    swatch: string;
    dataBrand?: string;
  }
> = {
  teal: {
    label: "Aizome Indigo",
    primaryLight: "#3E5673",
    primaryDark: "#9AB6D6",
    swatch: "#587496",
    dataBrand: "toko",
  },
  sage: {
    label: "Niwa Sage",
    primaryLight: "#556B59",
    primaryDark: "#92AD96",
    swatch: "#6B7F6E",
  },
  terracotta: {
    label: "Warm Terracotta",
    primaryLight: "#AD4D2E",
    primaryDark: "#DE8262",
    swatch: "#B85535",
    dataBrand: "auth",
  },
  waterlily: {
    label: "Waterlily Pink",
    primaryLight: "#A8546C",
    primaryDark: "#E5A4B4",
    swatch: "#D48C9E",
    dataBrand: "preorder",
  },
  amber: {
    label: "Ochre Amber",
    primaryLight: "#9A6218",
    primaryDark: "#E0AF64",
    swatch: "#B47B26",
  },
  slate: {
    label: "Mineral Slate",
    primaryLight: "#365C75",
    primaryDark: "#8AB8D4",
    swatch: "#4A7796",
  },
};

export function getStoreThemeAttributes(theme: StoreThemeConfig): {
  dataBrand?: string;
  style?: React.CSSProperties;
} {
  const preset = STORE_THEME_PRESETS[theme.preset] ?? STORE_THEME_PRESETS.teal;
  const radiusScale =
    theme.radius === "sm"
      ? { "--radius-md": "0.5rem", "--radius-xl": "0.75rem" }
      : theme.radius === "lg"
        ? { "--radius-md": "1rem", "--radius-xl": "1.5rem" }
        : {};

  if (preset.dataBrand) {
    return {
      dataBrand: preset.dataBrand,
      style: radiusScale as unknown as React.CSSProperties,
    };
  }

  return {
    style: {
      "--primary-light": preset.primaryLight,
      "--primary-dark": preset.primaryDark,
      "--primary": preset.primaryLight,
      "--ring": preset.primaryLight,
      ...radiusScale,
    } as unknown as React.CSSProperties,
  };
}

export type StoreLinkCategory = "social" | "ecommerce" | "other";

export const STORE_LINK_PLATFORMS: Record<
  StoreLinkPlatform,
  {
    label: string;
    category: StoreLinkCategory;
    placeholder: string;
  }
> = {
  // Social Media
  instagram: {
    label: "Instagram",
    category: "social",
    placeholder: "https://instagram.com/yourstore",
  },
  twitter: {
    label: "X (Twitter)",
    category: "social",
    placeholder: "https://x.com/yourstore",
  },
  threads: {
    label: "Threads",
    category: "social",
    placeholder: "https://threads.net/@yourstore",
  },
  bluesky: {
    label: "Bluesky",
    category: "social",
    placeholder: "https://bsky.app/profile/yourstore.bsky.social",
  },
  tiktok: {
    label: "TikTok",
    category: "social",
    placeholder: "https://tiktok.com/@yourstore",
  },
  facebook: {
    label: "Facebook",
    category: "social",
    placeholder: "https://facebook.com/yourstore",
  },
  youtube: {
    label: "YouTube",
    category: "social",
    placeholder: "https://youtube.com/@yourstore",
  },
  // E-commerce Marketplaces
  shopee: {
    label: "Shopee",
    category: "ecommerce",
    placeholder: "https://shopee.co.id/yourstore",
  },
  tokopedia: {
    label: "Tokopedia",
    category: "ecommerce",
    placeholder: "https://www.tokopedia.com/yourstore",
  },
  blibli: {
    label: "Blibli",
    category: "ecommerce",
    placeholder: "https://www.blibli.com/merchant/yourstore",
  },
  lazada: {
    label: "Lazada",
    category: "ecommerce",
    placeholder: "https://www.lazada.co.id/shop/yourstore",
  },
  bukalapak: {
    label: "Bukalapak",
    category: "ecommerce",
    placeholder: "https://www.bukalapak.com/u/yourstore",
  },
  tiktok_shop: {
    label: "TikTok Shop",
    category: "ecommerce",
    placeholder: "https://shop.tiktok.com/@yourstore",
  },
  // Other
  website: {
    label: "Website",
    category: "other",
    placeholder: "https://yourstore.com",
  },
  other: {
    label: "Other Link",
    category: "other",
    placeholder: "https://...",
  },
};
