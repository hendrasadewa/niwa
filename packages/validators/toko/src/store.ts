import { z } from "zod";

export const StoreSectionIdSchema = z.enum([
  "hero_banner",
  "active_promos",
  "preorder_batches",
  "ready_stock_catalog",
  "store_info",
]);
export type StoreSectionId = z.infer<typeof StoreSectionIdSchema>;

export const StoreLayoutSectionSchema = z.object({
  id: StoreSectionIdSchema,
  enabled: z.boolean(),
  order: z.number().int().min(1).max(10),
});
export type StoreLayoutSection = z.infer<typeof StoreLayoutSectionSchema>;

export const DEFAULT_LAYOUT_CONFIG: StoreLayoutSection[] = [
  { id: "hero_banner", enabled: true, order: 1 },
  { id: "active_promos", enabled: true, order: 2 },
  { id: "preorder_batches", enabled: true, order: 3 },
  { id: "ready_stock_catalog", enabled: true, order: 4 },
  { id: "store_info", enabled: true, order: 5 },
];

export const StoreThemePresetSchema = z.enum([
  "teal",
  "sage",
  "terracotta",
  "waterlily",
  "amber",
  "slate",
]);
export type StoreThemePreset = z.infer<typeof StoreThemePresetSchema>;

export const StoreThemeConfigSchema = z.object({
  preset: StoreThemePresetSchema.default("teal"),
  primary_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Primary color must be a valid hex code")
    .default("#2F6F68"),
  accent_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Accent color must be a valid hex code")
    .default("#458982"),
  radius: z.enum(["sm", "md", "lg"]).default("md"),
});
export type StoreThemeConfig = z.infer<typeof StoreThemeConfigSchema>;

export const DEFAULT_THEME_CONFIG: StoreThemeConfig = {
  preset: "teal",
  primary_color: "#2F6F68",
  accent_color: "#458982",
  radius: "md",
};

export const BankAccountSchema = z.object({
  bank_name: z.string().trim().min(1).max(60),
  account_number: z.string().trim().min(3).max(40),
  account_holder: z.string().trim().min(1).max(100),
});
export type BankAccount = z.infer<typeof BankAccountSchema>;

export const PaymentInstructionsSchema = z.object({
  bank_accounts: z.array(BankAccountSchema).default([]),
  qris_url: z.string().trim().max(500).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});
export type PaymentInstructions = z.infer<typeof PaymentInstructionsSchema>;

export const DEFAULT_PAYMENT_INSTRUCTIONS: PaymentInstructions = {
  bank_accounts: [],
  qris_url: null,
  notes: null,
};

export const StoreLinkPlatformSchema = z.enum([
  // Big social media
  "instagram",
  "twitter",
  "threads",
  "bluesky",
  "tiktok",
  "facebook",
  "youtube",
  // E-commerce marketplaces
  "shopee",
  "tokopedia",
  "blibli",
  "lazada",
  "bukalapak",
  "tiktok_shop",
  // Other
  "website",
  "other",
]);
export type StoreLinkPlatform = z.infer<typeof StoreLinkPlatformSchema>;

export const StoreLinkSchema = z.object({
  platform: StoreLinkPlatformSchema,
  label: z.string().trim().max(40).optional(),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL (e.g. https://instagram.com/yourstore)")
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("http://"),
      "URL must start with https:// or http://"
    ),
});
export type StoreLink = z.infer<typeof StoreLinkSchema>;

export const StoreSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters")
  .max(48, "Slug must be at most 48 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only contain lowercase letters, numbers, and hyphens"
  );

export const CreateStoreSchema = z.object({
  slug: StoreSlugSchema,
  name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(400).default(""),
  whatsapp_number: z
    .string()
    .trim()
    .min(8, "WhatsApp number is too short")
    .max(24, "WhatsApp number is too long"),
  payment_instructions: PaymentInstructionsSchema.optional(),
  social_links: z.array(StoreLinkSchema).max(20).optional(),
  theme_config: StoreThemeConfigSchema.optional(),
  layout_config: z.array(StoreLayoutSectionSchema).min(1).max(5).optional(),
});
export type CreateStoreInput = z.infer<typeof CreateStoreSchema>;

export const UpdateStoreSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(400).optional(),
  whatsapp_number: z.string().trim().min(8).max(24).optional(),
  banner_url: z.string().trim().max(500).nullable().optional(),
  logo_url: z.string().trim().max(500).nullable().optional(),
  payment_instructions: PaymentInstructionsSchema.optional(),
  social_links: z.array(StoreLinkSchema).max(20).optional(),
  theme_config: StoreThemeConfigSchema.optional(),
  layout_config: z.array(StoreLayoutSectionSchema).min(1).max(5).optional(),
});
export type UpdateStoreInput = z.infer<typeof UpdateStoreSchema>;

export interface StoreDto {
  id: string;
  owner_user_id: string;
  slug: string;
  name: string;
  bio: string;
  whatsapp_number: string;
  banner_url: string | null;
  logo_url: string | null;
  payment_instructions: PaymentInstructions;
  social_links: StoreLink[];
  theme_config: StoreThemeConfig;
  layout_config: StoreLayoutSection[];
  created_at: string;
  updated_at: string;
}
