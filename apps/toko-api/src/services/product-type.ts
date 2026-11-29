import type {
  CatalogProductTypeDto,
  CreateCatalogProductTypeInput,
  UpdateCatalogProductTypeInput,
} from "@niwa/toko-validators";
import { TokoErrors } from "../errors";
import type { ProductTypeRepo } from "../repositories/product-type";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId, slugify } from "../utils/id";
import { toCatalogProductTypeDto } from "./mappers";
import { createStoreService } from "./store";

export function createProductTypeService(deps: {
  storeRepo: StoreRepo;
  productTypeRepo: ProductTypeRepo;
}) {
  const { storeRepo, productTypeRepo } = deps;
  const storeService = createStoreService({ storeRepo });

  return {
    async listPublicForStore(storeId: string): Promise<CatalogProductTypeDto[]> {
      const rows = await productTypeRepo.listForStore(storeId);
      return rows.map(toCatalogProductTypeDto);
    },

    async listAdminForStore(
      storeId: string,
      user: AuthUser
    ): Promise<CatalogProductTypeDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await productTypeRepo.listForStore(storeId);
      return rows.map(toCatalogProductTypeDto);
    },

    async createCustomType(
      storeId: string,
      user: AuthUser,
      input: CreateCatalogProductTypeInput
    ): Promise<CatalogProductTypeDto> {
      await storeService.assertStrictStoreOwner(storeId, user);
      const slug = input.slug ? input.slug.toLowerCase() : slugify(input.name);
      const existing = await productTypeRepo.findByStoreOrSystemSlug(
        storeId,
        slug
      );
      if (existing) throw TokoErrors.productTypeSlugTaken(slug);

      const now = new Date().toISOString();
      const row = await productTypeRepo.create({
        id: generateId("ptype"),
        store_id: storeId,
        slug,
        name: input.name,
        description: input.description ?? "",
        is_system: false,
        created_at: now,
        updated_at: now,
      });
      return toCatalogProductTypeDto(row);
    },

    async updateCustomType(
      storeId: string,
      typeId: string,
      user: AuthUser,
      input: UpdateCatalogProductTypeInput
    ): Promise<CatalogProductTypeDto> {
      await storeService.assertStrictStoreOwner(storeId, user);
      const existing = await productTypeRepo.findById(typeId);
      if (!existing) throw TokoErrors.productTypeNotFound();
      if (existing.is_system || existing.store_id === null) {
        throw TokoErrors.systemProductTypeImmutable();
      }
      if (existing.store_id !== storeId) {
        throw TokoErrors.productTypeNotFound();
      }

      if (input.slug && input.slug.toLowerCase() !== existing.slug) {
        const conflict = await productTypeRepo.findByStoreOrSystemSlug(
          storeId,
          input.slug.toLowerCase()
        );
        if (conflict && conflict.id !== existing.id) {
          throw TokoErrors.productTypeSlugTaken(input.slug);
        }
      }

      const now = new Date().toISOString();
      const updated = await productTypeRepo.update(typeId, {
        ...(input.slug !== undefined ? { slug: input.slug.toLowerCase() } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updated_at: now,
      });
      return toCatalogProductTypeDto(updated!);
    },

    async deleteCustomType(
      storeId: string,
      typeId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStrictStoreOwner(storeId, user);
      const existing = await productTypeRepo.findById(typeId);
      if (!existing) throw TokoErrors.productTypeNotFound();
      if (existing.is_system || existing.store_id === null) {
        throw TokoErrors.systemProductTypeImmutable();
      }
      if (existing.store_id !== storeId) {
        throw TokoErrors.productTypeNotFound();
      }
      await productTypeRepo.deleteById(typeId);
    },
  };
}

export type ProductTypeService = ReturnType<typeof createProductTypeService>;
