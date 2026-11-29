import { AppError } from "@niwa/api-core/errors";

export const TokoErrors = {
  storeNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "STORE_NOT_FOUND",
      message: "Store not found",
    }),
  storeSlugTaken: (slug: string) =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "STORE_SLUG_TAKEN",
      message: `Store slug "${slug}" is already taken`,
    }),

  productNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "PRODUCT_NOT_FOUND",
      message: "Product not found",
    }),
  productSlugTaken: (slug: string) =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "PRODUCT_SLUG_TAKEN",
      message: `Product slug "${slug}" already exists in this store`,
    }),
  productTypeMismatch: (expected: string) =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "PRODUCT_TYPE_MISMATCH",
      message: `Only ${expected} products are allowed in this checkout flow`,
    }),
  insufficientStock: (productName: string, available: number) =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "INSUFFICIENT_STOCK",
      message: `Insufficient stock for "${productName}" (${available} available)`,
    }),

  batchNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "PREORDER_BATCH_NOT_FOUND",
      message: "Pre-order batch not found",
    }),
  batchClosed: () =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "PREORDER_BATCH_CLOSED",
      message: "This pre-order batch is not currently open",
    }),
  batchQuotaExceeded: (remaining: number) =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "PREORDER_QUOTA_EXCEEDED",
      message: `Only ${remaining} slot(s) remaining in this pre-order batch`,
    }),
  dpNotAllowed: () =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "DP_NOT_ALLOWED",
      message: "Down payment (DP) is not enabled for this batch",
    }),

  promotionNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "PROMOTION_NOT_FOUND",
      message: "Promotion not found",
    }),
  voucherCodeTaken: (code: string) =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "VOUCHER_CODE_TAKEN",
      message: `Voucher code "${code}" already exists in this store`,
    }),
  voucherInvalid: (reason: string) =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "VOUCHER_INVALID",
      message: reason,
    }),

  orderNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "ORDER_NOT_FOUND",
      message: "Order not found",
    }),
  invalidOrderTransition: (from: string, to: string) =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "INVALID_ORDER_TRANSITION",
      message: `Cannot transition order from "${from}" to "${to}"`,
    }),

  paymentNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "PAYMENT_NOT_FOUND",
      message: "Payment record not found",
    }),
  paymentAlreadyProcessed: () =>
    new AppError({
      status: 409,
      error: "Conflict",
      code: "PAYMENT_ALREADY_PROCESSED",
      message: "This payment has already been processed",
    }),
  invalidPaymentStage: (reason: string) =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "INVALID_PAYMENT_STAGE",
      message: reason,
    }),

  invalidUpload: (reason: string) =>
    new AppError({
      status: 400,
      error: "Bad Request",
      code: "INVALID_UPLOAD",
      message: reason,
    }),
  mediaNotFound: () =>
    new AppError({
      status: 404,
      error: "Not Found",
      code: "MEDIA_NOT_FOUND",
      message: "Media object not found",
    }),
};
