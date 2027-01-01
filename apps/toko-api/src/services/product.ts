import {
  executeAddProductVariant,
  executeCreateProduct,
  executeDeleteProduct,
  executeDeleteProductVariant,
  executeRotateVariantPrice,
  executeUpdateProduct,
  executeUpdateProductVariant,
} from "@niwa/toko/application";
import type {
  CreateProductInput,
  CreateProductVariantInput,
  ProductAuditAction,
  ProductAuditFieldDiff,
  ProductAuditLogDto,
  ProductDto,
  ProductPriceDto,
  ProductVariantDto,
  UpdateProductInput,
  UpdateProductPriceInput,
  UpdateProductVariantInput,
} from "@niwa/toko-validators";
import type {
  ProductPriceRow,
  ProductRow,
  ProductVariantRow,
  PromotionRow,
} from "../db/schema";
import {
  createDrizzleProductRepository,
  createStagingProductRepository,
} from "../adapters/product-repository";
import { TokoErrors } from "../errors";
import { mapTokoDomainError } from "../errors/map-domain-error";
import type { ProductRepo } from "../repositories/product";
import type { ProductAuditRepo } from "../repositories/product-audit";
import type { ProductTypeRepo } from "../repositories/product-type";
import type { PromotionRepo } from "../repositories/promotion";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { computeFieldDiff } from "../utils/audit-diff";
import { generateId, slugify } from "../utils/id";
import { safeJsonParse } from "../utils/pricing";
import {
  toProductAuditLogDto,
  toProductDto,
  toProductPriceDto,
  toProductVariantDto,
} from "./mappers";
import { createStoreService } from "./store";

export function createProductService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  productTypeRepo: ProductTypeRepo;
  productAuditRepo: ProductAuditRepo;
  promotionRepo: PromotionRepo;
}) {
  const {
    storeRepo,
    productRepo,
    productTypeRepo,
    productAuditRepo,
    promotionRepo,
  } = deps;
  const storeService = createStoreService({ storeRepo });

  async function generateUniqueProductCode(storeId: string): Promise<string> {
    const count = await productRepo.countByStore(storeId);
    let seq = count + 1;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = `PRD-${String(seq).padStart(4, "0")}`;
      const existing = await productRepo.findByStoreAndCode(storeId, candidate);
      if (!existing) return candidate;
      seq += 1;
    }
    return `PRD-${Date.now().toString(36).toUpperCase()}`;
  }

  async function assertValidProductTypeId(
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
  }

  async function hydrateProducts(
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
  }

  async function logAudit(args: {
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
  }

  function snapshotVariantForDiff(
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
  }

  return {
    async listPublicByStore(
      storeId: string,
      opts?: { type?: string; productTypeId?: string; tag?: string; q?: string }
    ): Promise<ProductDto[]> {
      const rows = await productRepo.listByStore(storeId, {
        activeOnly: true,
        ...opts,
      });
      return hydrateProducts(storeId, rows, {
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
      const [hydrated] = await hydrateProducts(storeId, [row], {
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
      return hydrateProducts(storeId, rows, { includeCostPrice: true });
    },

    async getAdminById(
      storeId: string,
      productId: string,
      user: AuthUser
    ): Promise<ProductDto> {
      await storeService.assertStoreOwner(storeId, user);
      const row = await productRepo.findById(productId);
      if (!row || row.store_id !== storeId) throw TokoErrors.productNotFound();
      const [hydrated] = await hydrateProducts(storeId, [row], {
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
          : await generateUniqueProductCode(storeId);

      const existingCode = await productRepo.findByStoreAndCode(
        storeId,
        productCode
      );
      if (existingCode) throw TokoErrors.productCodeTaken(productCode);

      const productTypeId = await assertValidProductTypeId(
        storeId,
        input.product_type_id
      );

      const now = new Date().toISOString();
      const productId = generateId("prod");

      // Prepare variants (minimum 1 default variant)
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

      // Validate product & variants through @niwa/toko application use case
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
        variant: Parameters<ProductRepo["createProductGraph"]>[0]["variants"][number];
        price: Parameters<ProductRepo["createProductGraph"]>[0]["prices"][number];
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

        const variantId = domainVariant.id;
        const isDefault = domainVariant.isDefault;
        const stockQty = domainVariant.stock;

        variantRows.push({
          variant: {
            id: variantId,
            product_id: productId,
            store_id: storeId,
            sku: normalizedSku,
            label: v.label || "Default",
            is_default: isDefault,
            is_active: v.is_active ?? true,
            stock_qty: stockQty,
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
            variant_id: variantId,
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

      await logAudit({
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

      const [hydrated] = await hydrateProducts(storeId, [created], {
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
        nextProductTypeId = await assertValidProductTypeId(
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

      // Backwards-compatible price/stock updates apply to the default variant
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
        await logAudit({
          storeId,
          product: updated!,
          user,
          action: "product.updated",
          changes: diff,
          createdAt: now,
        });
      }

      const [hydrated] = await hydrateProducts(storeId, [updated!], {
        includeCostPrice: true,
      });
      return hydrated!;
    },

    // --- Variant Management ---
    async createVariant(
      storeId: string,
      productId: string,
      user: AuthUser,
      input: CreateProductVariantInput
    ): Promise<ProductVariantDto> {
      await storeService.assertStoreOwner(storeId, user);
      const product = await productRepo.findById(productId);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }

      const normalizedSku =
        input.sku && input.sku.trim().length > 0
          ? input.sku.trim().toUpperCase()
          : null;
      if (normalizedSku) {
        const conflictSku = await productRepo.findVariantByStoreAndSku(
          storeId,
          normalizedSku
        );
        if (conflictSku) throw TokoErrors.variantSkuTaken(normalizedSku);
      }

      const now = new Date().toISOString();
      const variantId = generateId("var");
      let addedDomain;
      try {
        const options: { key: string; value: string }[] = [];
        if (input.color?.name) {
          options.push({ key: "color", value: input.color.name });
        }
        if (input.size && input.size.trim().length > 0) {
          options.push({ key: "size", value: input.size.trim() });
        }
        addedDomain = await executeAddProductVariant(
          { productRepo: createStagingProductRepository(productRepo) },
          {
            storeId,
            productId,
            variantId,
            sku: normalizedSku ?? variantId,
            label: input.label,
            isDefault: input.is_default,
            isActive: input.is_active ?? true,
            options,
            priceAmount: input.price,
            costPriceAmount: input.cost_price ?? 0,
            stock: product.type === "ready_stock" ? (input.stock_qty ?? 0) : 0,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const { variant, price } = await productRepo.createVariantWithPrice(
        {
          id: variantId,
          product_id: productId,
          store_id: storeId,
          sku: normalizedSku,
          label: addedDomain.variant.label,
          is_default: false,
          is_active: addedDomain.variant.isActive,
          stock_qty: addedDomain.variant.stock,
          color_name: input.color?.name ?? null,
          color_hex: input.color?.hex ?? null,
          size:
            input.size && input.size.trim().length > 0
              ? input.size.trim()
              : null,
          weight_kg: input.weight_kg ?? null,
          dimensions_cm: input.dimensions_cm
            ? JSON.stringify(input.dimensions_cm)
            : null,
          custom_attributes: JSON.stringify(input.custom_attributes ?? []),
          image_url:
            input.image_url && input.image_url.trim().length > 0
              ? input.image_url.trim()
              : null,
          sort_order: input.sort_order ?? 0,
          created_at: now,
          updated_at: now,
        },
        {
          id: generateId("price"),
          product_id: productId,
          variant_id: variantId,
          price: input.price,
          cost_price: input.cost_price ?? 0,
          effective_from: now,
          effective_to: null,
        }
      );

      if (input.is_default) {
        await productRepo.setDefaultVariant(productId, variant.id, now);
        variant.is_default = true;
      }

      await productRepo.syncProductTotalStock(productId);

      await logAudit({
        storeId,
        product,
        variant,
        user,
        action: "variant.created",
        changes: {
          label: { before: null, after: variant.label },
          sku: { before: null, after: variant.sku },
          price: { before: null, after: price.price },
          cost_price: { before: null, after: price.cost_price },
          stock_qty: { before: null, after: variant.stock_qty },
        },
        createdAt: now,
      });

      return toProductVariantDto(variant, price, { includeCostPrice: true });
    },

    async updateVariant(
      storeId: string,
      productId: string,
      variantId: string,
      user: AuthUser,
      input: UpdateProductVariantInput
    ): Promise<ProductVariantDto> {
      await storeService.assertStoreOwner(storeId, user);
      const product = await productRepo.findById(productId);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const existing = await productRepo.findVariantById(variantId);
      if (
        !existing ||
        existing.product_id !== productId ||
        existing.store_id !== storeId
      ) {
        throw TokoErrors.variantNotFound();
      }

      let nextSku = existing.sku;
      if (input.sku !== undefined) {
        nextSku =
          input.sku && input.sku.trim().length > 0
            ? input.sku.trim().toUpperCase()
            : null;
        if (nextSku && nextSku !== existing.sku) {
          const conflictSku = await productRepo.findVariantByStoreAndSku(
            storeId,
            nextSku
          );
          if (conflictSku) throw TokoErrors.variantSkuTaken(nextSku);
        }
      }

      const prevPrice = await productRepo.findActivePriceForVariant(variantId);
      let updatedDomainVariant;
      try {
        updatedDomainVariant = await executeUpdateProductVariant(
          { productRepo: createStagingProductRepository(productRepo) },
          {
            storeId,
            productId,
            variantId,
            sku:
              input.sku !== undefined ? (nextSku ?? variantId) : undefined,
            label: input.label,
            isDefault: input.is_default,
            isActive: input.is_active,
            priceAmount: input.price,
            costPriceAmount: input.cost_price,
            stock:
              input.stock_qty !== undefined
                ? product.type === "ready_stock"
                  ? input.stock_qty
                  : 0
                : undefined,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const now = new Date().toISOString();

      const updated = await productRepo.updateVariant(variantId, {
        ...(input.sku !== undefined ? { sku: nextSku } : {}),
        ...(input.label !== undefined
          ? { label: updatedDomainVariant.variant.label }
          : {}),
        ...(input.is_active !== undefined
          ? { is_active: updatedDomainVariant.variant.isActive }
          : {}),
        ...(input.stock_qty !== undefined
          ? { stock_qty: updatedDomainVariant.variant.stock }
          : {}),
        ...(input.color !== undefined
          ? {
              color_name: input.color?.name ?? null,
              color_hex: input.color?.hex ?? null,
            }
          : {}),
        ...(input.size !== undefined
          ? {
              size:
                input.size && input.size.trim().length > 0
                  ? input.size.trim()
                  : null,
            }
          : {}),
        ...(input.weight_kg !== undefined
          ? { weight_kg: input.weight_kg }
          : {}),
        ...(input.dimensions_cm !== undefined
          ? {
              dimensions_cm: input.dimensions_cm
                ? JSON.stringify(input.dimensions_cm)
                : null,
            }
          : {}),
        ...(input.custom_attributes !== undefined
          ? { custom_attributes: JSON.stringify(input.custom_attributes) }
          : {}),
        ...(input.image_url !== undefined
          ? {
              image_url:
                input.image_url && input.image_url.trim().length > 0
                  ? input.image_url.trim()
                  : null,
            }
          : {}),
        ...(input.sort_order !== undefined
          ? { sort_order: input.sort_order }
          : {}),
        updated_at: now,
      });

      if (input.is_default === true && !existing.is_default) {
        await productRepo.setDefaultVariant(productId, variantId, now);
        updated!.is_default = true;
      }

      let activePrice = prevPrice;
      const nextPriceVal = input.price ?? prevPrice?.price;
      const nextCostVal = input.cost_price ?? prevPrice?.cost_price;

      if (
        (input.price !== undefined || input.cost_price !== undefined) &&
        nextPriceVal !== undefined &&
        nextCostVal !== undefined &&
        (nextPriceVal !== prevPrice?.price ||
          nextCostVal !== prevPrice?.cost_price)
      ) {
        activePrice = await productRepo.rotateVariantPrice(
          productId,
          variantId,
          {
            id: generateId("price"),
            product_id: productId,
            variant_id: variantId,
            price: nextPriceVal,
            cost_price: nextCostVal,
            effective_from: now,
            effective_to: null,
          },
          now
        );

        await logAudit({
          storeId,
          product,
          variant: updated!,
          user,
          action: "variant.price_changed",
          changes: computeFieldDiff(
            {
              price: prevPrice?.price ?? null,
              cost_price: prevPrice?.cost_price ?? null,
            },
            { price: nextPriceVal, cost_price: nextCostVal },
            ["price", "cost_price"]
          ),
          createdAt: now,
        });
      }

      await productRepo.syncProductTotalStock(productId);

      const variantDiff = computeFieldDiff(
        snapshotVariantForDiff(existing),
        snapshotVariantForDiff(updated!),
        [
          "sku",
          "label",
          "is_default",
          "is_active",
          "stock_qty",
          "color",
          "size",
          "weight_kg",
          "dimensions_cm",
          "custom_attributes",
          "image_url",
        ]
      );
      if (Object.keys(variantDiff).length > 0) {
        await logAudit({
          storeId,
          product,
          variant: updated!,
          user,
          action: "variant.updated",
          changes: variantDiff,
          createdAt: now,
        });
      }

      return toProductVariantDto(updated!, activePrice, {
        includeCostPrice: true,
      });
    },

    async deleteVariant(
      storeId: string,
      productId: string,
      variantId: string,
      user: AuthUser
    ): Promise<void> {
      await storeService.assertStoreOwner(storeId, user);
      const product = await productRepo.findById(productId);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const target = await productRepo.findVariantById(variantId);
      if (!target || target.product_id !== productId) {
        throw TokoErrors.variantNotFound();
      }

      const domainProductRepo = createDrizzleProductRepository(productRepo);
      try {
        await executeDeleteProductVariant(
          { productRepo: domainProductRepo },
          { storeId, productId, variantId }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      await logAudit({
        storeId,
        product,
        variant: target,
        user,
        action: "variant.deleted",
        changes: {
          label: { before: target.label, after: null },
          sku: { before: target.sku, after: null },
        },
        createdAt: new Date().toISOString(),
      });
    },

    // --- Price Rotation & History ---
    async rotateVariantPrice(
      storeId: string,
      productId: string,
      variantId: string,
      user: AuthUser,
      input: UpdateProductPriceInput
    ): Promise<ProductPriceDto> {
      await storeService.assertStoreOwner(storeId, user);
      const product = await productRepo.findById(productId);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.product_id !== productId) {
        throw TokoErrors.variantNotFound();
      }

      const domainProductRepo = createDrizzleProductRepository(productRepo);
      let rotated;
      try {
        rotated = await executeRotateVariantPrice(
          { productRepo: domainProductRepo },
          {
            storeId,
            productId,
            variantId,
            priceAmount: input.price,
            costPriceAmount: input.cost_price,
          }
        );
      } catch (err) {
        mapTokoDomainError(err);
      }

      const now = new Date().toISOString();
      const newRow = await productRepo.findActivePriceForVariant(variantId);

      await logAudit({
        storeId,
        product,
        variant,
        user,
        action: "variant.price_changed",
        changes: computeFieldDiff(
          {
            price: rotated.previousVariant.price.amount,
            cost_price: rotated.previousVariant.costPrice.amount,
          },
          { price: input.price, cost_price: input.cost_price },
          ["price", "cost_price"]
        ),
        createdAt: now,
      });

      return toProductPriceDto(newRow!);
    },

    async listVariantPriceHistory(
      storeId: string,
      productId: string,
      variantId: string,
      user: AuthUser
    ): Promise<ProductPriceDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const product = await productRepo.findById(productId);
      if (!product || product.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.product_id !== productId) {
        throw TokoErrors.variantNotFound();
      }
      const rows = await productRepo.listPriceHistoryForVariant(variantId);
      return rows.map(toProductPriceDto);
    },

    // Legacy product-level price rotation (targets default variant)
    async rotateProductPrice(
      storeId: string,
      productId: string,
      user: AuthUser,
      input: UpdateProductPriceInput
    ): Promise<ProductPriceDto> {
      const variants = await productRepo.listVariantsByProduct(productId);
      const defVar = variants.find((v) => v.is_default) ?? variants[0];
      if (!defVar) throw TokoErrors.variantNotFound();
      return this.rotateVariantPrice(
        storeId,
        productId,
        defVar.id,
        user,
        input
      );
    },

    async listPriceHistory(
      storeId: string,
      productId: string,
      user: AuthUser
    ): Promise<ProductPriceDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await productRepo.findById(productId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const rows = await productRepo.listPriceHistory(productId);
      return rows.map(toProductPriceDto);
    },

    // --- Audit Logs ---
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

      // Append deletion log AFTER successful delete (no FK cascade on product_id)
      await logAudit({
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

export type ProductService = ReturnType<typeof createProductService>;
