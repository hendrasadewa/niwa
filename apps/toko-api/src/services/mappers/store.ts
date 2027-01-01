import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_THEME_CONFIG,
  type PaymentInstructions,
  type StoreDto,
  type StoreLayoutSection,
  type StoreLink,
  type StoreThemeConfig,
} from "@niwa/toko-validators";
import type { StoreRow } from "../../db/schema";
import { safeJsonParse } from "../../utils/pricing";

export function toStoreDto(row: StoreRow): StoreDto {
  const layout = safeJsonParse<StoreLayoutSection[]>(
    row.layout_config,
    DEFAULT_LAYOUT_CONFIG
  );
  return {
    id: row.id,
    owner_user_id: row.owner_user_id,
    slug: row.slug,
    name: row.name,
    bio: row.bio,
    whatsapp_number: row.whatsapp_number,
    banner_url: row.banner_url,
    logo_url: row.logo_url,
    payment_instructions: safeJsonParse<PaymentInstructions>(
      row.payment_instructions,
      DEFAULT_PAYMENT_INSTRUCTIONS
    ),
    social_links: safeJsonParse<StoreLink[]>(row.social_links, []),
    theme_config: safeJsonParse<StoreThemeConfig>(
      row.theme_config,
      DEFAULT_THEME_CONFIG
    ),
    layout_config: [...layout].sort((a, b) => a.order - b.order),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
