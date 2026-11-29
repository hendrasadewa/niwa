import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_THEME_CONFIG,
  type CreateStoreInput,
  type StoreDto,
  type UpdateStoreInput,
} from "@niwa/toko-validators";
import { AuthErrors, TokoErrors } from "../errors";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId, normalizePhone } from "../utils/id";
import { toStoreDto } from "./mappers";

export function createStoreService(deps: { storeRepo: StoreRepo }) {
  const { storeRepo } = deps;

  return {
    async listPublicStores(): Promise<StoreDto[]> {
      const rows = await storeRepo.listAll();
      return rows.map(toStoreDto);
    },

    async listOwnedStores(user: AuthUser): Promise<StoreDto[]> {
      const isAdmin = user.roles.includes("admin");
      const rows = isAdmin
        ? await storeRepo.listAll()
        : await storeRepo.findByOwner(user.id);
      return rows.map(toStoreDto);
    },

    async getBySlug(slug: string): Promise<StoreDto> {
      const row = await storeRepo.findBySlug(slug.toLowerCase());
      if (!row) throw TokoErrors.storeNotFound();
      return toStoreDto(row);
    },

    async assertStoreOwner(storeId: string, user: AuthUser): Promise<StoreDto> {
      const row = await storeRepo.findById(storeId);
      if (!row) throw TokoErrors.storeNotFound();
      const isAdmin = user.roles.includes("admin");
      if (!isAdmin && row.owner_user_id !== user.id) {
        throw AuthErrors.forbiddenStoreAccess();
      }
      return toStoreDto(row);
    },

    async assertStrictStoreOwner(
      storeId: string,
      user: AuthUser
    ): Promise<StoreDto> {
      const row = await storeRepo.findById(storeId);
      if (!row) throw TokoErrors.storeNotFound();
      if (row.owner_user_id !== user.id) {
        throw TokoErrors.productTypeOwnerOnly();
      }
      return toStoreDto(row);
    },

    async createStore(
      user: AuthUser,
      input: CreateStoreInput
    ): Promise<StoreDto> {
      const slug = input.slug.toLowerCase();
      const existing = await storeRepo.findBySlug(slug);
      if (existing) throw TokoErrors.storeSlugTaken(slug);

      const now = new Date().toISOString();
      const row = await storeRepo.create({
        id: generateId("store"),
        owner_user_id: user.id,
        slug,
        name: input.name,
        bio: input.bio ?? "",
        whatsapp_number: normalizePhone(input.whatsapp_number),
        banner_url: null,
        logo_url: null,
        payment_instructions: JSON.stringify(
          input.payment_instructions ?? DEFAULT_PAYMENT_INSTRUCTIONS
        ),
        social_links: JSON.stringify(input.social_links ?? []),
        theme_config: JSON.stringify(input.theme_config ?? DEFAULT_THEME_CONFIG),
        layout_config: JSON.stringify(
          input.layout_config ?? DEFAULT_LAYOUT_CONFIG
        ),
        created_at: now,
        updated_at: now,
      });

      return toStoreDto(row);
    },

    async updateStore(
      storeId: string,
      user: AuthUser,
      input: UpdateStoreInput
    ): Promise<StoreDto> {
      await this.assertStoreOwner(storeId, user);
      const now = new Date().toISOString();

      const updated = await storeRepo.update(storeId, {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.whatsapp_number !== undefined
          ? { whatsapp_number: normalizePhone(input.whatsapp_number) }
          : {}),
        ...(input.banner_url !== undefined
          ? { banner_url: input.banner_url }
          : {}),
        ...(input.logo_url !== undefined ? { logo_url: input.logo_url } : {}),
        ...(input.payment_instructions !== undefined
          ? { payment_instructions: JSON.stringify(input.payment_instructions) }
          : {}),
        ...(input.social_links !== undefined
          ? { social_links: JSON.stringify(input.social_links) }
          : {}),
        ...(input.theme_config !== undefined
          ? { theme_config: JSON.stringify(input.theme_config) }
          : {}),
        ...(input.layout_config !== undefined
          ? { layout_config: JSON.stringify(input.layout_config) }
          : {}),
        updated_at: now,
      });

      if (!updated) throw TokoErrors.storeNotFound();
      return toStoreDto(updated);
    },
  };
}

export type StoreService = ReturnType<typeof createStoreService>;
