import { AppError } from "@niwa/api-core/errors";
import { ApplicationError } from "@niwa/toko/application";
import { OrderDomainError } from "@niwa/toko/domain/orders";
import { PreorderBatchDomainError } from "@niwa/toko/domain/preorder-batches";
import { ProductDomainError } from "@niwa/toko/domain/products";
import { PromotionDomainError } from "@niwa/toko/domain/promotions";
import { ShippingDomainError } from "@niwa/toko/domain/shipping";
import { TokoErrors } from "./domain";

/**
 * Translates pure @niwa/toko domain errors into HTTP AppErrors (TokoErrors)
 * so the domain package never depends on Hono or HTTP status codes.
 */
export function mapTokoDomainError(err: unknown): never {
  if (err instanceof PromotionDomainError) {
    switch (err.code) {
      case "VOUCHER_CODE_TAKEN":
        throw TokoErrors.voucherCodeTaken(err.voucherCode ?? "");
      case "VOUCHER_INACTIVE":
      case "VOUCHER_EXPIRED":
      case "VOUCHER_USAGE_LIMIT_REACHED":
      case "VOUCHER_MIN_ORDER_NOT_MET":
      case "INVALID_VOUCHER_CODE":
        throw TokoErrors.voucherInvalid(err.message);
      default:
        throw new AppError({
          status: 400,
          error: "Bad Request",
          code: err.code,
          message: err.message,
        });
    }
  }
  if (err instanceof PreorderBatchDomainError) {
    switch (err.code) {
      case "BATCH_CLOSED":
        throw TokoErrors.batchClosed();
      case "QUOTA_EXCEEDED":
        throw TokoErrors.batchQuotaExceeded(err.remainingQuota ?? 0);
      case "DP_NOT_ALLOWED":
        throw TokoErrors.dpNotAllowed();
      default:
        throw new AppError({
          status: 400,
          error: "Bad Request",
          code: err.code,
          message: err.message,
        });
    }
  }
  if (err instanceof ProductDomainError) {
    switch (err.code) {
      case "VARIANT_NOT_FOUND":
        throw TokoErrors.variantNotFound();
      case "CANNOT_DELETE_LAST_VARIANT":
        throw TokoErrors.cannotDeleteLastVariant();
      case "PRODUCT_TYPE_MISMATCH":
        throw new AppError({
          status: 400,
          error: "Bad Request",
          code: "PRODUCT_TYPE_MISMATCH",
          message: err.message,
        });
      case "INSUFFICIENT_STOCK":
        throw new AppError({
          status: 409,
          error: "Conflict",
          code: "INSUFFICIENT_STOCK",
          message: err.message,
        });
      default:
        throw new AppError({
          status: 400,
          error: "Bad Request",
          code: err.code,
          message: err.message,
        });
    }
  }
  if (err instanceof OrderDomainError) {
    switch (err.code) {
      case "INVALID_PAYMENT_STAGE":
        throw TokoErrors.invalidPaymentStage(err.message);
      case "PAYMENT_NOT_FOUND":
        throw TokoErrors.paymentNotFound();
      case "PAYMENT_ALREADY_PROCESSED":
        throw TokoErrors.paymentAlreadyProcessed();
      case "INVALID_ORDER_TRANSITION":
        throw TokoErrors.invalidOrderTransition(
          err.fromStatus ?? "unknown",
          err.toStatus ?? "unknown"
        );
      default:
        throw new AppError({
          status: 400,
          error: "Bad Request",
          code: err.code,
          message: err.message,
        });
    }
  }
  if (err instanceof ShippingDomainError) {
    throw new AppError({
      status: 400,
      error: "Bad Request",
      code: err.code,
      message: err.message,
    });
  }
  if (err instanceof ApplicationError) {
    switch (err.code) {
      case "PRODUCT_NOT_FOUND":
        throw TokoErrors.productNotFound();
      case "VARIANT_NOT_FOUND":
        throw TokoErrors.variantNotFound();
      case "PREORDER_BATCH_NOT_FOUND":
        throw TokoErrors.batchNotFound();
      case "PROMOTION_NOT_FOUND":
        throw TokoErrors.promotionNotFound();
      case "ORDER_NOT_FOUND":
        throw TokoErrors.orderNotFound();
      default:
        throw new AppError({
          status: 404,
          error: "Not Found",
          code: err.code,
          message: err.message,
        });
    }
  }
  throw err;
}
