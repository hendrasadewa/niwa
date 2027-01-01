import {
  executeCreateProduct,
  executeDeleteProduct,
  executeUpdateProduct,
} from "@niwa/toko/application";
import type {
  CreateProductInput,
  CreateProductVariantInput,
  ProductDto,
  UpdateProductInput,
} from "@niwa/toko-validators";
import {
  createDrizzleProductRepository,
  createStagingProductRepository,
} from "../../adapters/product-repository";
import { TokoErrors } from "../../errors";
import { mapTokoDomainError } from "../../errors/map-domain-error";
import type { ProductRepo } from "../../repositories/product";
import type { AuthUser } from "../../types/auth";
import { computeFieldDiff } from "../../utils/audit-diff";
import { generateId, slugify } from "../../utils/id";
import { safeJsonParse } from "../../utils/pricing";
import type { StoreService } from "../store";
import type { ProductHelpers } from "./helpers";

export function createProductWriteMethods(deps: {
  storeService: StoreService;
  productRepo: ProductRepo;
  helpers: ProductHelpers;
}) {
  const { storeService, productRepo, helpers } = deps;

  return {
    async createProduct(
      storeId: string,
      user: AuthUser,
      input: CreateProductInput
    ): Promise<ProductDto> {
      await storeService.assertStoreOwner(storeId, user);

      const slug = input.slug ? input.slug.toLowerCase() : slugify(input.name);
      const existingSlug = await productRepo.findByStoreAndSlug(storeId, slug);
      if (existingSlug) throw TokoErrors.productSlugTaken(slug);

      const productCode =
        input.product_code && input.product_code.trim().length > 0
          ? input.product_code.trim().toUpperCase()
          : await helpers.generateUniqueProductCode(storeId);

      const existingCode = await productRepo.findByStoreAndCode(
        storeId,
        productCode
      );
      if (existingCode) throw TokoErrors.productCodeTaken(productCode);

      const productTypeId = await helpers.assertValidProductTypeId(
        storeId,
        input.product_type_id
      );

      const now = new Date().toISOString();
      const productId = generateId("prod");

      const rawVariants: CreateProductVariantInput[] =
        input.variants && input.variants.length > 0
          ? input.variants
          : [
              {
                label: "Default",
                is_default: true,
                is_active: true,
                stock_qty: input.type === "ready_stock" ? input.stock_qty : 0,
                price: input.price,
                cost_price: input.cost_price,
                custom_attributes: [],
                sort_order: 0,
              },
            ];

      const variantIds = rawVariants.map(() => generateId("var"));
      let domainProduct;
      try {
        domainProduct = await executeCreateProduct(
          { productRepo: createStagingProductRepository(productRepo) },
          {
            id: productId,
            storeId,
            name: input.name,
            type: input.type,
            isActive: input.is_active ?? true,
            variants: rawVariants.map((v, idx) => {
              const variantId = variantIds[idx]!;
              const options: { key: string; value: string }[] = [];
              if (v.color?.name) {
                options.push({ key: "color", value: v.color.name });
              }
              if (v.size && v.size.trim().length > 0) {
                options.push({ key: "size", value: v.size.trim() });
              }
              return {
                id: variantId,
                sku: v.sku?.trim() || variantId,
                label: v.label,
                isDefault: v.is_default,
                isActive: v.is_active ?? true,
                options,
                priceAmount: v.price,
                costPriceAmount: v.cost_price ?? 0,
                stock: input.type === "ready_stock" ? (v.stock_qty ?? 0) : 0,
              };
            }),
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const variantRows: Array<{
        variant: Parameters<
          ProductRepo["createProductGraph"]
        >[0]["variants"][number];
        price: Parameters<
          ProductRepo["createProductGraph"]
        >[0]["prices"][number];
      }> = [];

      for (let idx = 0; idx < rawVariants.length; idx++) {
        const v = rawVariants[idx]!;
        const domainVariant = domainProduct.variants[idx]!;
        const normalizedSku =
          v.sku && v.sku.trim().length > 0 ? v.sku.trim().toUpperCase() : null;
        if (normalizedSku) {
          const conflictSku = await productRepo.findVariantByStoreAndSku(
            storeId,
            normalizedSku
          );
          if (conflictSku) throw TokoErrors.variantSkuTaken(normalizedSku);
        }

        variantRows.push({
          variant: {
            id: domainVariant.id,
            product_id: productId,
            store_id: storeId,
            sku: normalizedSku,
            label: v.label || "Default",
            is_default: domainVariant.isDefault,
            is_active: v.is_active ?? true,
            stock_qty: domainVariant.stock,
            color_name: v.color?.name ?? null,
            color_hex: v.color?.hex ?? null,
            size: v.size && v.size.trim().length > 0 ? v.size.trim() : null,
            weight_kg: v.weight_kg ?? null,
            dimensions_cm: v.dimensions_cm
              ? JSON.stringify(v.dimensions_cm)
              : null,
            custom_attributes: JSON.stringify(v.custom_attributes ?? []),
            image_url:
              v.image_url && v.image_url.trim().length > 0
                ? v.image_url.trim()
                : null,
            sort_order: v.sort_order ?? idx,
            created_at: now,
            updated_at: now,
          },
          price: {
            id: generateId("price"),
            product_id: productId,
            variant_id: domainVariant.id,
            price: v.price,
            cost_price: v.cost_price ?? 0,
            effective_from: now,
            effective_to: null,
          },
        });
      }

      const totalStock = variantRows
        .filter((vr) => vr.variant.is_active)
        .reduce((sum, vr) => sum + (vr.variant.stock_qty ?? 0), 0);

      const uniqueTags = Array.from(
        new Set(
          (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean)
        )
      );

      const created = await productRepo.createProductGraph({
        product: {
          id: productId,
          store_id: storeId,
          product_code: productCode,
          slug,
          name: input.name,
          description: input.description ?? "",
          type: input.type,
          product_type_id: productTypeId,
          stock_qty: totalStock,
          image_urls: JSON.stringify(input.image_urls ?? []),
          is_active: input.is_active ?? true,
          created_at: now,
          updated_at: now,
        },
        variants: variantRows.map((vr) => vr.variant),
        prices: variantRows.map((vr) => vr.price),
        tags: uniqueTags.map((tag) => ({
          id: generateId("ptag"),
          store_id: storeId,
          product_id: productId,
          tag,
          created_at: now,
        })),
      });

      await helpers.logAudit({
        storeId,
        product: created,
        user,
        action: "product.created",
        changes: {
          product_code: { before: null, after: created.product_code },
          name: { before: null, after: created.name },
          type: { before: null, after: created.type },
          product_type_id: { before: null, after: created.product_type_id },
          tags: { before: null, after: uniqueTags },
          variant_count: { before: 0, after: variantRows.length },
        },
        createdAt: now,
      });

      const [hydrated] = await helpers.hydrateProducts(storeId, [created], {
        includeCostPrice: true,
      });
      return hydrated!;
    },

    async updateProduct(
      storeId: string,
      productId: string,
      user: AuthUser,
      input: UpdateProductInput
    ): Promise<ProductDto> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await productRepo.findById(productId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }

      if (input.slug && input.slug.toLowerCase() !== existing.slug) {
        const conflict = await productRepo.findByStoreAndSlug(
          storeId,
          input.slug.toLowerCase()
        );
        if (conflict) throw TokoErrors.productSlugTaken(input.slug);
      }

      let nextCode = existing.product_code;
      if (input.product_code !== undefined) {
        nextCode = input.product_code.trim().toUpperCase();
        if (nextCode !== existing.product_code) {
          const conflictCode = await productRepo.findByStoreAndCode(
            storeId,
            nextCode
          );
          if (conflictCode) throw TokoErrors.productCodeTaken(nextCode);
        }
      }

      let nextProductTypeId = existing.product_type_id;
      if (input.product_type_id !== undefined) {
        nextProductTypeId = await helpers.assertValidProductTypeId(
          storeId,
          input.product_type_id
        );
      }

      let domainUpdated;
      try {
        domainUpdated = await executeUpdateProduct(
          { productRepo: createStagingProductRepository(productRepo) },
          {
            storeId,
            productId,
            name: input.name,
            isActive: input.is_active,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const prevTags = (
        await productRepo.listTagsByProductIds([productId])
      ).map((t) => t.tag);

      const now = new Date().toISOString();
      const updated = await productRepo.update(productId, {
        ...(input.product_code !== undefined ? { product_code: nextCode } : {}),
        ...(input.slug !== undefined ? { slug: input.slug.toLowerCase() } : {}),
        ...(input.name !== undefined ? { name: domainUpdated.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.product_type_id !== undefined
          ? { product_type_id: nextProductTypeId }
          : {}),
        ...(input.image_urls !== undefined
          ? { image_urls: JSON.stringify(input.image_urls) }
          : {}),
        ...(input.is_active !== undefined
          ? { is_active: domainUpdated.isActive }
          : {}),
        updated_at: now,
      });

      let nextTags = prevTags;
      if (input.tags !== undefined) {
        nextTags = Array.from(
          new Set(
            input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
          )
        ).sort();
        await productRepo.replaceProductTags(storeId, productId, nextTags, now);
      }

      if (
        input.price !== undefined ||
        input.cost_price !== undefined ||
        input.stock_qty !== undefined
      ) {
        const variants = await productRepo.listVariantsByProduct(productId);
        const defVar = variants.find((v) => v.is_default) ?? variants[0];
        if (defVar) {
          if (input.stock_qty !== undefined) {
            await productRepo.updateVariant(defVar.id, {
              stock_qty: input.stock_qty,
              updated_at: now,
            });
            await productRepo.syncProductTotalStock(productId);
          }
          if (input.price !== undefined || input.cost_price !== undefined) {
            const activePrice = await productRepo.findActivePriceForVariant(
              defVar.id
            );
            const nextPrice = input.price ?? activePrice?.price ?? 0;
            const nextCost = input.cost_price ?? activePrice?.cost_price ?? 0;
            if (
              nextPrice !== activePrice?.price ||
              nextCost !== activePrice?.cost_price
            ) {
              await productRepo.rotateVariantPrice(
                productId,
                defVar.id,
                {
                  id: generateId("price"),
                  product_id: productId,
                  variant_id: defVar.id,
                  price: nextPrice,
                  cost_price: nextCost,
                  effective_from: now,
                  effective_to: null,
                },
                now
              );
            }
          }
        }
      }

      const diff = computeFieldDiff(
        {
          product_code: existing.product_code,
          slug: existing.slug,
          name: existing.name,
          description: existing.description,
          type: existing.type,
          product_type_id: existing.product_type_id,
          image_urls: safeJsonParse<string[]>(existing.image_urls, []),
          is_active: existing.is_active,
          tags: [...prevTags].sort(),
        },
        {
          product_code: updated!.product_code,
          slug: updated!.slug,
          name: updated!.name,
          description: updated!.description,
          type: updated!.type,
          product_type_id: updated!.product_type_id,
          image_urls: safeJsonParse<string[]>(updated!.image_urls, []),
          is_active: updated!.is_active,
          tags: [...nextTags].sort(),
        },
        [
          "product_code",
          "slug",
          "name",
          "description",
          "type",
          "product_type_id",
          "image_urls",
          "is_active",
          "tags",
        ]
      );

      if (Object.keys(diff).length > 0) {
        await helpers.logAudit({
          storeId,
          product: updated!,
          user,
          action: "product.updated",
          changes: diff,
          createdAt: now,
        });
      }

      const [hydrated] = await helpers.hydrateProducts(storeId, [updated!], {
        includeCostPrice: true,
      });
      return hydrated!;
    },

    async deleteProduct(
      storeId: string,
      productId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await productRepo.findById(productId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }

      const domainProductRepo = createDrizzleProductRepository(productRepo);
      let deleted;
      try {
        deleted = await executeDeleteProduct(
          { productRepo: domainProductRepo },
          { storeId, productId }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      await helpers.logAudit({
        storeId,
        product: existing,
        user,
        action: "product.deleted",
        changes: {
          product_code: { before: existing.product_code, after: null },
          name: { before: existing.name, after: null },
          type: { before: existing.type, after: null },
          variant_count: { before: deleted.variants.length, after: 0 },
        },
        createdAt: new Date().toISOString(),
      });
    },
  };
}
