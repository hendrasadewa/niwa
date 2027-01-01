import type { ProductAuditLogDto, ProductDto } from "@niwa/toko-validators";
import { TokoErrors } from "../../errors";
import type { ProductRepo } from "../../repositories/product";
import type { ProductAuditRepo } from "../../repositories/product-audit";
import type { AuthUser } from "../../types/auth";
import { toProductAuditLogDto } from "../mappers";
import type { StoreService } from "../store";
import type { ProductHelpers } from "./helpers";

export function createProductQueryMethods(deps: {
  storeService: StoreService;
  productRepo: ProductRepo;
  productAuditRepo: ProductAuditRepo;
  helpers: ProductHelpers;
}) {
  const { storeService, productRepo, productAuditRepo, helpers } = deps;

  return {
    async listPublicByStore(
      storeId: string,
      opts?: { type?: string; productTypeId?: string; tag?: string; q?: string }
    ): Promise<ProductDto[]> {
      const rows = await productRepo.listByStore(storeId, {
        activeOnly: true,
        ...opts,
      });
      return helpers.hydrateProducts(storeId, rows, {
        includeCostPrice: false,
        activeVariantsOnly: true,
      });
    },

    async getPublicBySlug(
      storeId: string,
      productSlug: string
    ): Promise<ProductDto> {
      const row = await productRepo.findByStoreAndSlug(
        storeId,
        productSlug.toLowerCase()
      );
      if (!row || !row.is_active) throw TokoErrors.productNotFound();
      const [hydrated] = await helpers.hydrateProducts(storeId, [row], {
        includeCostPrice: false,
        activeVariantsOnly: true,
      });
      return hydrated!;
    },

    async listAdminByStore(
      storeId: string,
      user: AuthUser,
      opts?: { type?: string; productTypeId?: string; tag?: string; q?: string }
    ): Promise<ProductDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await productRepo.listByStore(storeId, opts);
      return helpers.hydrateProducts(storeId, rows, { includeCostPrice: true });
    },

    async getAdminById(
      storeId: string,
      productId: string,
      user: AuthUser
    ): Promise<ProductDto> {
      await storeService.assertStoreOwner(storeId, user);
      const row = await productRepo.findById(productId);
      if (!row || row.store_id !== storeId) throw TokoErrors.productNotFound();
      const [hydrated] = await helpers.hydrateProducts(storeId, [row], {
        includeCostPrice: true,
      });
      return hydrated!;
    },

    async listStoreTags(storeId: string, user: AuthUser): Promise<string[]> {
      await storeService.assertStoreOwner(storeId, user);
      return productRepo.listDistinctTagsByStore(storeId);
    },

    async listPublicStoreTags(storeId: string): Promise<string[]> {
      return productRepo.listDistinctTagsByStore(storeId);
    },

    async listProductAuditLogs(
      storeId: string,
      productId: string,
      user: AuthUser
    ): Promise<ProductAuditLogDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await productAuditRepo.listByProduct(storeId, productId);
      return rows.map(toProductAuditLogDto);
    },

    async listStoreAuditLogs(
      storeId: string,
      user: AuthUser,
      opts?: { action?: string; productId?: string }
    ): Promise<ProductAuditLogDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const rows = await productAuditRepo.listByStore(storeId, opts);
      return rows.map(toProductAuditLogDto);
    },
  };
}
