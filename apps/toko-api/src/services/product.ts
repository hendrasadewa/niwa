import type {
  CreateProductInput,
  ProductDto,
  ProductPriceDto,
  UpdateProductInput,
  UpdateProductPriceInput,
} from "@niwa/toko-validators";
import { TokoErrors } from "../errors";
import type { ProductRepo } from "../repositories/product";
import type { PromotionRepo } from "../repositories/promotion";
import type { StoreRepo } from "../repositories/store";
import type { AuthUser } from "../types/auth";
import { generateId, slugify } from "../utils/id";
import { toProductDto, toProductPriceDto } from "./mappers";
import { createStoreService } from "./store";

export function createProductService(deps: {
  storeRepo: StoreRepo;
  productRepo: ProductRepo;
  promotionRepo: PromotionRepo;
}) {
  const { storeRepo, productRepo, promotionRepo } = deps;
  const storeService = createStoreService({ storeRepo });

  return {
    async listPublicByStore(
      storeId: string,
      opts?: { type?: string }
    ): Promise<ProductDto[]> {
      const [rows, promos] = await Promise.all([
        productRepo.listByStore(storeId, { activeOnly: true, type: opts?.type }),
        promotionRepo.listByStore(storeId, { activeOnly: true }),
      ]);
      const prices = await productRepo.listActivePricesForProducts(
        rows.map((r) => r.id)
      );
      const priceMap = new Map(prices.map((p) => [p.product_id, p]));
      return rows.map((row) =>
        toProductDto(row, priceMap.get(row.id) ?? null, {
          includeCostPrice: false,
          itemDiscounts: promos,
        })
      );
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
      const [activePrice, promos] = await Promise.all([
        productRepo.findActivePrice(row.id),
        promotionRepo.listByStore(storeId, { activeOnly: true }),
      ]);
      return toProductDto(row, activePrice, {
        includeCostPrice: false,
        itemDiscounts: promos,
      });
    },

    async listAdminByStore(
      storeId: string,
      user: AuthUser
    ): Promise<ProductDto[]> {
      await storeService.assertStoreOwner(storeId, user);
      const [rows, promos] = await Promise.all([
        productRepo.listByStore(storeId),
        promotionRepo.listByStore(storeId, { activeOnly: true }),
      ]);
      const prices = await productRepo.listActivePricesForProducts(
        rows.map((r) => r.id)
      );
      const priceMap = new Map(prices.map((p) => [p.product_id, p]));
      return rows.map((row) =>
        toProductDto(row, priceMap.get(row.id) ?? null, {
          includeCostPrice: true,
          itemDiscounts: promos,
        })
      );
    },

    async createProduct(
      storeId: string,
      user: AuthUser,
      input: CreateProductInput
    ): Promise<ProductDto> {
      await storeService.assertStoreOwner(storeId, user);
      const slug = input.slug ? input.slug.toLowerCase() : slugify(input.name);
      const existing = await productRepo.findByStoreAndSlug(storeId, slug);
      if (existing) throw TokoErrors.productSlugTaken(slug);

      const now = new Date().toISOString();
      const productId = generateId("prod");
      const { product, price } = await productRepo.createWithInitialPrice(
        {
          id: productId,
          store_id: storeId,
          slug,
          name: input.name,
          description: input.description ?? "",
          type: input.type,
          stock_qty: input.type === "ready_stock" ? input.stock_qty : 0,
          image_urls: JSON.stringify(input.image_urls ?? []),
          is_active: input.is_active ?? true,
          created_at: now,
          updated_at: now,
        },
        {
          id: generateId("price"),
          product_id: productId,
          price: input.price,
          cost_price: input.cost_price,
          effective_from: now,
          effective_to: null,
        }
      );

      return toProductDto(product, price, { includeCostPrice: true });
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

      const now = new Date().toISOString();
      const updated = await productRepo.update(productId, {
        ...(input.slug !== undefined ? { slug: input.slug.toLowerCase() } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.stock_qty !== undefined ? { stock_qty: input.stock_qty } : {}),
        ...(input.image_urls !== undefined
          ? { image_urls: JSON.stringify(input.image_urls) }
          : {}),
        ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
        updated_at: now,
      });

      let activePrice = await productRepo.findActivePrice(productId);
      const nextPrice = input.price ?? activePrice?.price;
      const nextCost = input.cost_price ?? activePrice?.cost_price;

      if (
        (input.price !== undefined || input.cost_price !== undefined) &&
        nextPrice !== undefined &&
        nextCost !== undefined &&
        (nextPrice !== activePrice?.price || nextCost !== activePrice?.cost_price)
      ) {
        activePrice = await productRepo.rotatePrice(
          productId,
          {
            id: generateId("price"),
            product_id: productId,
            price: nextPrice,
            cost_price: nextCost,
            effective_from: now,
            effective_to: null,
          },
          now
        );
      }

      return toProductDto(updated!, activePrice, { includeCostPrice: true });
    },

    async rotateProductPrice(
      storeId: string,
      productId: string,
      user: AuthUser,
      input: UpdateProductPriceInput
    ): Promise<ProductPriceDto> {
      await storeService.assertStoreOwner(storeId, user);
      const existing = await productRepo.findById(productId);
      if (!existing || existing.store_id !== storeId) {
        throw TokoErrors.productNotFound();
      }
      const now = new Date().toISOString();
      const newRow = await productRepo.rotatePrice(
        productId,
        {
          id: generateId("price"),
          product_id: productId,
          price: input.price,
          cost_price: input.cost_price,
          effective_from: now,
          effective_to: null,
        },
        now
      );
      return toProductPriceDto(newRow);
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
      await productRepo.deleteById(productId);
    },
  };
}

export type ProductService = ReturnType<typeof createProductService>;
