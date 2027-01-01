import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ApplicationError,
  executeAddProductVariant,
  executeCreateProduct,
  executeDeleteProduct,
  executeDeleteProductVariant,
  executeRotateVariantPrice,
  executeUpdateProduct,
  executeUpdateProductVariant,
} from "../src/services/use-cases/index.ts";
import {
  ProductDomainError,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";

function createInMemoryProductRepo(): {
  repo: ProductRepository;
  store: Map<string, Product>;
} {
  const store = new Map<string, Product>();
  const repo: ProductRepository = {
    async findById(id) {
      return store.get(id) ?? null;
    },
    async save(product) {
      store.set(product.id, product);
    },
    async deleteById(id) {
      store.delete(id);
    },
  };
  return { repo, store };
}

describe("Product Application Use Cases", () => {
  it("runs full product & variant lifecycle across all 7 use cases", async () => {
    const { repo, store } = createInMemoryProductRepo();

    // 1. Create product with initial variant
    const created = await executeCreateProduct(
      { productRepo: repo },
      {
        id: "prod-1",
        storeId: "store-1",
        name: "Kaos Niwa",
        variants: [
          {
            id: "var-1",
            sku: "KAOS-M",
            label: "Size M",
            options: [{ key: "size", value: "M" }],
            priceAmount: 150_000,
            costPriceAmount: 80_000,
            stock: 10,
          },
        ],
      }
    );
    assert.equal(created.variants.length, 1);
    assert.equal(created.variants[0]?.isDefault, true);

    // 2. Update product name
    const renamed = await executeUpdateProduct(
      { productRepo: repo },
      { storeId: "store-1", productId: "prod-1", name: "Kaos Niwa Cotton" }
    );
    assert.equal(renamed.name, "Kaos Niwa Cotton");

    // 3. Add second variant
    const added = await executeAddProductVariant(
      { productRepo: repo },
      {
        storeId: "store-1",
        productId: "prod-1",
        variantId: "var-2",
        sku: "KAOS-L",
        label: "Size L",
        options: [{ key: "size", value: "L" }],
        priceAmount: 160_000,
        costPriceAmount: 85_000,
        stock: 6,
      }
    );
    assert.equal(added.product.variants.length, 2);

    // 4. Update variant stock & label
    const updatedVariant = await executeUpdateProductVariant(
      { productRepo: repo },
      {
        storeId: "store-1",
        productId: "prod-1",
        variantId: "var-2",
        label: "Size Large",
        stock: 12,
      }
    );
    assert.equal(updatedVariant.variant.label, "Size Large");
    assert.equal(updatedVariant.variant.stock, 12);

    // 5. Rotate variant price & COGS
    const rotated = await executeRotateVariantPrice(
      { productRepo: repo },
      {
        storeId: "store-1",
        productId: "prod-1",
        variantId: "var-2",
        priceAmount: 175_000,
        costPriceAmount: 90_000,
      }
    );
    assert.equal(rotated.previousVariant.price.amount, 160_000);
    assert.equal(rotated.updatedVariant.price.amount, 175_000);
    assert.equal(rotated.updatedVariant.costPrice.amount, 90_000);

    // 6. Delete default variant -> promotes var-2 to default, and blocks deleting last variant
    const deletedVar = await executeDeleteProductVariant(
      { productRepo: repo },
      { storeId: "store-1", productId: "prod-1", variantId: "var-1" }
    );
    assert.equal(deletedVar.promotedDefaultVariant?.id, "var-2");

    await assert.rejects(
      () =>
        executeDeleteProductVariant(
          { productRepo: repo },
          { storeId: "store-1", productId: "prod-1", variantId: "var-2" }
        ),
      (err: unknown) =>
        err instanceof ProductDomainError &&
        err.code === "CANNOT_DELETE_LAST_VARIANT"
    );

    // 7. Delete product (and reject cross-store access)
    await assert.rejects(
      () =>
        executeDeleteProduct(
          { productRepo: repo },
          { storeId: "other-store", productId: "prod-1" }
        ),
      (err: unknown) =>
        err instanceof ApplicationError && err.code === "PRODUCT_NOT_FOUND"
    );

    await executeDeleteProduct(
      { productRepo: repo },
      { storeId: "store-1", productId: "prod-1" }
    );
    assert.equal(store.size, 0);
  });
});
