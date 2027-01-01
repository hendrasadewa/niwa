import { executeRotateVariantPrice } from "@niwa/toko/application";
import type {
  ProductPriceDto,
  UpdateProductPriceInput,
} from "@niwa/toko-validators";
import { createDrizzleProductRepository } from "../../adapters/product-repository";
import { TokoErrors } from "../../errors";
import { mapTokoDomainError } from "../../errors/map-domain-error";
import type { ProductRepo } from "../../repositories/product";
import type { AuthUser } from "../../types/auth";
import { computeFieldDiff } from "../../utils/audit-diff";
import { toProductPriceDto } from "../mappers";
import type { StoreService } from "../store";
import type { ProductHelpers } from "./helpers";

export function createProductPriceMethods(deps: {
  storeService: StoreService;
  productRepo: ProductRepo;
  helpers: ProductHelpers;
}) {
  const { storeService, productRepo, helpers } = deps;

  async function rotateVariantPrice(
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

    await helpers.logAudit({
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
  }

  return {
    rotateVariantPrice,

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

    async rotateProductPrice(
      storeId: string,
      productId: string,
      user: AuthUser,
      input: UpdateProductPriceInput
    ): Promise<ProductPriceDto> {
      const variants = await productRepo.listVariantsByProduct(productId);
      const defVar = variants.find((v) => v.is_default) ?? variants[0];
      if (!defVar) throw TokoErrors.variantNotFound();
      return rotateVariantPrice(storeId, productId, defVar.id, user, input);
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
  };
}
