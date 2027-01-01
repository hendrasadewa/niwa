export {
  addMoney,
  createMoney,
  isSameMoney,
  multiplyMoney,
  type Currency,
  type Money,
} from "../shared/index.ts";
export {
  addVariant,
  assertProductType,
  changeProductVariantPrice,
  createProduct,
  deductProductStock,
  findVariant,
  getDefaultVariant,
  getTotalStock,
  removeVariant,
  renameProduct,
  restockProductVariant,
  setDefaultVariant,
  updateProduct,
  updateProductVariant,
  type Product,
  type ProductType,
  type UpdateProductVariantPatch,
} from "./entities/product.ts";
export {
  createProductVariant,
  type CreateProductVariantInput,
  type ProductVariant,
} from "./entities/product-variant.ts";
export {
  ProductDomainError,
  type ProductDomainErrorCode,
} from "./errors.ts";
export type { ProductRepository } from "./repositories/product-repository.ts";
export {
  createPriceEntry,
  getGrossMargin,
  type PriceEntry,
} from "./value-objects/price-entry.ts";
export {
  createVariantOption,
  isSameOptionSet,
  isSameVariantOption,
  type VariantOption,
} from "./value-objects/variant-option.ts";
