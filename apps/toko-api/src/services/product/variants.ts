import {
  executeAddProductVariant,
  executeDeleteProductVariant,
  executeUpdateProductVariant,
} from "@niwa/toko/application";
import type {
  CreateProductVariantInput,
  ProductVariantDto,
  UpdateProductVariantInput,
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
import { generateId } from "../../utils/id";
import { toProductVariantDto } from "../mappers";
import type { StoreService } from "../store";
import type { ProductHelpers } from "./helpers";

export function createProductVariantMethods(deps: {
  storeService: StoreService;
  productRepo: ProductRepo;
  helpers: ProductHelpers;
}) {
  const { storeService, productRepo, helpers } = deps;

  return {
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

      await helpers.logAudit({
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
            sku: input.sku !== undefined ? (nextSku ?? variantId) : undefined,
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

        await helpers.logAudit({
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
        helpers.snapshotVariantForDiff(existing),
        helpers.snapshotVariantForDiff(updated!),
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
        await helpers.logAudit({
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

      await helpers.logAudit({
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
  };
}
