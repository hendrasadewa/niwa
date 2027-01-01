import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addVariant,
  createMoney,
  createPriceEntry,
  createProduct,
  createProductVariant,
  createVariantOption,
  deductProductStock,
  getDefaultVariant,
  getGrossMargin,
  getTotalStock,
  ProductDomainError,
  removeVariant,
} from "../domain/products/index.ts";

describe("Product Aggregate", () => {
  it("tracks price and stock per variant and rejects duplicates", () => {
    let product = createProduct("prod-1", "store-1", "Kaos Niwa");

    const redM = createProductVariant({
      id: "var-1",
      sku: "KAOS-RED-M",
      options: [
        createVariantOption("color", "Red"),
        createVariantOption("size", "M"),
      ],
      price: createMoney(150_000),
      stock: 10,
    });

    const redXL = createProductVariant({
      id: "var-2",
      sku: "KAOS-RED-XL",
      options: [
        createVariantOption("color", "Red"),
        createVariantOption("size", "XL"),
      ],
      price: createMoney(165_000),
      stock: 5,
    });

    product = addVariant(product, redM);
    product = addVariant(product, redXL);
    assert.equal(getTotalStock(product), 15);

    product = deductProductStock(product, "var-1", 3);
    assert.equal(getTotalStock(product), 12);

    const duplicateOptionVariant = createProductVariant({
      id: "var-3",
      sku: "KAOS-RED-M-DUP",
      options: [
        createVariantOption("size", "m"),
        createVariantOption("color", "red"),
      ],
      price: createMoney(150_000),
      stock: 1,
    });

    assert.throws(
      () => addVariant(product, duplicateOptionVariant),
      (err: unknown) =>
        err instanceof ProductDomainError &&
        err.code === "DUPLICATE_VARIANT_OPTIONS"
    );
  });

  it("promotes a new default variant on delete and blocks deleting the last variant", () => {
    let product = createProduct("prod-1", "store-1", "Kaos Niwa");
    product = addVariant(
      product,
      createProductVariant({
        id: "var-1",
        sku: "KAOS-1",
        options: [],
        price: createMoney(150_000),
        costPrice: createMoney(90_000),
        stock: 5,
      })
    );
    product = addVariant(
      product,
      createProductVariant({
        id: "var-2",
        sku: "KAOS-2",
        options: [],
        price: createMoney(175_000),
        costPrice: createMoney(100_000),
        stock: 3,
      })
    );

    assert.equal(getDefaultVariant(product)?.id, "var-1");
    assert.equal(
      getGrossMargin(createPriceEntry(createMoney(150_000), createMoney(90_000))),
      60_000
    );

    product = removeVariant(product, "var-1");
    assert.equal(getDefaultVariant(product)?.id, "var-2");

    assert.throws(
      () => removeVariant(product, "var-2"),
      (err: unknown) =>
        err instanceof ProductDomainError &&
        err.code === "CANNOT_DELETE_LAST_VARIANT"
    );
  });
});
