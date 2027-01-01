import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Cart, CartRepository } from "@niwa/toko/domain/cart";
import {
  addVariant,
  createMoney,
  createProduct,
  createProductVariant,
  createVariantOption,
  type Product,
  type ProductRepository,
} from "@niwa/toko/domain/products";
import { executeAddToCart } from "../src/services/use-cases/index.ts";

describe("executeAddToCart Use Case", () => {
  it("binds Product variant into Cart via IDs + price snapshot and enforces stock", async () => {
    const products = new Map<string, Product>();
    const carts = new Map<string, Cart>();

    let product = createProduct("prod-1", "store-1", "Kaos Niwa");
    product = addVariant(
      product,
      createProductVariant({
        id: "var-1",
        sku: "KAOS-RED-M",
        options: [createVariantOption("size", "M")],
        price: createMoney(150_000),
        stock: 4,
      })
    );
    products.set(product.id, product);

    const productRepo: ProductRepository = {
      async findById(id) {
        return products.get(id) ?? null;
      },
      async save(p) {
        products.set(p.id, p);
      },
      async deleteById(id) {
        products.delete(id);
      },
    };

    const cartRepo: CartRepository = {
      async findById(id) {
        return carts.get(id) ?? null;
      },
      async save(c) {
        carts.set(c.id, c);
      },
    };

    const first = await executeAddToCart(
      { productRepo, cartRepo },
      { cartId: "cart-1", productId: "prod-1", variantId: "var-1", quantity: 2 }
    );
    assert.equal(first.totalItems, 2);
    assert.equal(first.subtotal.amount, 300_000);

    const second = await executeAddToCart(
      { productRepo, cartRepo },
      { cartId: "cart-1", productId: "prod-1", variantId: "var-1", quantity: 2 }
    );
    assert.equal(second.totalItems, 4);
    assert.equal(second.subtotal.amount, 600_000);

    await assert.rejects(
      () =>
        executeAddToCart(
          { productRepo, cartRepo },
          {
            cartId: "cart-1",
            productId: "prod-1",
            variantId: "var-1",
            quantity: 1,
          }
        ),
      /only 4 available/
    );
  });
});
