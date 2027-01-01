import type {
  ProductAuditAction,
  ProductAuditFieldDiff,
  ProductDto,
  ProductVariantDto,
} from "@niwa/toko-validators";
import type {
  ProductPriceRow,
  ProductRow,
  ProductVariantRow,
  PromotionRow,
} from "../../db/schema";
import { TokoErrors } from "../../errors";
import type { ProductRepo } from "../../repositories/product";
import type { ProductAuditRepo } from "../../repositories/product-audit";
import type { ProductTypeRepo } from "../../repositories/product-type";
import type { PromotionRepo } from "../../repositories/promotion";
import type { AuthUser } from "../../types/auth";
import { generateId } from "../../utils/id";
import { safeJsonParse } from "../../utils/pricing";
import { toProductDto, toProductVariantDto } from "../mappers";

export function createProductHelpers(deps: {
  productRepo: ProductRepo;
  productTypeRepo: ProductTypeRepo;
  productAuditRepo: ProductAuditRepo;
  promotionRepo: PromotionRepo;
}) {
  const { productRepo, productTypeRepo, productAuditRepo, promotionRepo } =
    deps;

  return {
    async generateUniqueProductCode(storeId: string): Promise<string> {
      const count = await productRepo.countByStore(storeId);
      let seq = count + 1;
      for (let attempt = 0; attempt < 25; attempt++) {
        const candidate = `PRD-${String(seq).padStart(4, "0")}`;
        const existing = await productRepo.findByStoreAndCode(
          storeId,
          candidate
        );
        if (!existing) return candidate;
        seq += 1;
      }
      return `PRD-${Date.now().toString(36).toUpperCase()}`;
    },

    async assertValidProductTypeId(
      storeId: string,
      productTypeId: string | null | undefined
    ): Promise<string | null> {
      if (!productTypeId) return null;
      const row = await productTypeRepo.findById(productTypeId);
      if (!row) throw TokoErrors.productTypeNotFound();
      if (row.store_id !== null && row.store_id !== storeId) {
        throw TokoErrors.productTypeNotFound();
      }
      return row.id;
    },

    async hydrateProducts(
      storeId: string,
      rows: ProductRow[],
      opts: { includeCostPrice: boolean; activeVariantsOnly?: boolean }
    ): Promise<ProductDto[]> {
      if (rows.length === 0) return [];
      const productIds = rows.map((r) => r.id);

      const [allVariants, productTypes, tagRows, promos, legacyPrices] =
        await Promise.all([
          productRepo.listVariantsByProductIds(productIds),
          productTypeRepo.listForStore(storeId),
          productRepo.listTagsByProductIds(productIds),
          promotionRepo.listByStore(storeId, { activeOnly: true }),
          productRepo.listActivePricesForProducts(productIds),
        ]);

      const variantIds = allVariants.map((v) => v.id);
      const variantPrices =
        variantIds.length > 0
          ? await productRepo.listActivePricesForVariants(variantIds)
          : [];

      const variantPriceMap = new Map<string, ProductPriceRow>();
      for (const p of variantPrices) {
        if (p.variant_id) variantPriceMap.set(p.variant_id, p);
      }
      const legacyPriceMap = new Map<string, ProductPriceRow>();
      for (const p of legacyPrices) {
        if (!legacyPriceMap.has(p.product_id)) {
          legacyPriceMap.set(p.product_id, p);
        }
      }

      const typeMap = new Map(productTypes.map((t) => [t.id, t]));
      const tagsByProduct = new Map<string, string[]>();
      for (const t of tagRows) {
        const list = tagsByProduct.get(t.product_id) ?? [];
        list.push(t.tag);
        tagsByProduct.set(t.product_id, list);
      }

      const variantsByProduct = new Map<string, ProductVariantDto[]>();
      for (const v of allVariants) {
        if (opts.activeVariantsOnly && !v.is_active) continue;
        const vPrice =
          variantPriceMap.get(v.id) ?? legacyPriceMap.get(v.product_id) ?? null;
        const dto = toProductVariantDto(v, vPrice, {
          includeCostPrice: opts.includeCostPrice,
          itemDiscounts: promos as PromotionRow[],
        });
        const list = variantsByProduct.get(v.product_id) ?? [];
        list.push(dto);
        variantsByProduct.set(v.product_id, list);
      }

      return rows.map((row) =>
        toProductDto(row, legacyPriceMap.get(row.id) ?? null, {
          includeCostPrice: opts.includeCostPrice,
          itemDiscounts: promos,
          productType: row.product_type_id
            ? (typeMap.get(row.product_type_id) ?? null)
            : null,
          tags: tagsByProduct.get(row.id) ?? [],
          variants: variantsByProduct.get(row.id) ?? [],
        })
      );
    },

    async logAudit(args: {
      storeId: string;
      product: Pick<ProductRow, "id" | "product_code" | "name">;
      variant?: Pick<ProductVariantRow, "id" | "label"> | null;
      user: AuthUser;
      action: ProductAuditAction;
      changes: Record<string, ProductAuditFieldDiff>;
      createdAt?: string;
    }): Promise<void> {
      await productAuditRepo.append({
        id: generateId("paudit"),
        store_id: args.storeId,
        product_id: args.product.id,
        product_code_snapshot: args.product.product_code,
        product_name_snapshot: args.product.name,
        variant_id: args.variant?.id ?? null,
        variant_label_snapshot: args.variant?.label ?? null,
        actor_user_id: args.user.id,
        actor_email: args.user.email ?? "",
        action: args.action,
        changes: JSON.stringify(args.changes),
        created_at: args.createdAt ?? new Date().toISOString(),
      });
    },

    snapshotVariantForDiff(
      v: ProductVariantRow,
      price?: ProductPriceRow | null
    ): Record<string, unknown> {
      return {
        sku: v.sku,
        label: v.label,
        is_default: v.is_default,
        is_active: v.is_active,
        stock_qty: v.stock_qty,
        color:
          v.color_name && v.color_hex
            ? { name: v.color_name, hex: v.color_hex }
            : null,
        size: v.size,
        weight_kg: v.weight_kg,
        dimensions_cm: v.dimensions_cm
          ? safeJsonParse(v.dimensions_cm, null)
          : null,
        custom_attributes: safeJsonParse(v.custom_attributes, []),
        image_url: v.image_url,
        ...(price ? { price: price.price, cost_price: price.cost_price } : {}),
      };
    },
  };
}

export type ProductHelpers = ReturnType<typeof createProductHelpers>;
