import {
  submitPaymentProof,
  verifyOrderPayment,
} from "@niwa/toko/domain/orders";
import { createMoney } from "@niwa/toko/domain/shared";
import type {
  OrderDto,
  SubmitPaymentProofInput,
  VerifyPaymentInput,
} from "@niwa/toko-validators";
import { toDomainOrder } from "../../adapters/order-repository";
import { TokoErrors } from "../../errors";
import { mapTokoDomainError } from "../../errors/map-domain-error";
import type { OrderRepo } from "../../repositories/order";
import type { AuthUser } from "../../types/auth";
import { generateId } from "../../utils/id";
import { toOrderDto } from "../mappers";
import type { StoreService } from "../store";

export function createOrderPaymentMethods(deps: {
  storeService: StoreService;
  orderRepo: OrderRepo;
}) {
  const { storeService, orderRepo } = deps;

  return {
    async getPublicOrderByToken(
      storeSlug: string,
      orderToken: string
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const hydrated = await orderRepo.findByStoreAndToken(
        store.id,
        orderToken
      );
      if (!hydrated) throw TokoErrors.orderNotFound();
      return toOrderDto(hydrated, { includeCostPrice: false });
    },

    async submitPublicPaymentProof(
      storeSlug: string,
      orderToken: string,
      input: SubmitPaymentProofInput
    ): Promise<OrderDto> {
      const store = await storeService.getBySlug(storeSlug);
      const hydrated = await orderRepo.findByStoreAndToken(
        store.id,
        orderToken
      );
      if (!hydrated) throw TokoErrors.orderNotFound();

      const { order } = hydrated;
      let submitted;
      try {
        const domainOrder = toDomainOrder(hydrated);
        submitted = submitPaymentProof(domainOrder, {
          paymentId: generateId("pay"),
          stage: input.payment_stage,
          amount:
            input.amount !== undefined ? createMoney(input.amount) : undefined,
          proofUrl: input.proof_url,
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        mapTokoDomainError(err);
      }

      await orderRepo.addPaymentProof({
        id: submitted.payment.id,
        order_id: order.id,
        payment_stage: submitted.payment.stage,
        amount: submitted.payment.amount.amount,
        proof_url: submitted.payment.proofUrl,
        status: submitted.payment.status,
        verified_by: submitted.payment.verifiedBy,
        verified_at: submitted.payment.verifiedAt,
        rejection_reason: submitted.payment.rejectionReason,
        created_at: submitted.payment.createdAt,
      });

      const refreshed = await orderRepo.findById(order.id);
      return toOrderDto(refreshed!, { includeCostPrice: false });
    },

    async verifyPayment(
      storeId: string,
      paymentId: string,
      user: AuthUser,
      input: VerifyPaymentInput
    ): Promise<OrderDto> {
      await storeService.assertStoreOwner(storeId, user);
      const payment = await orderRepo.findPaymentById(paymentId);
      if (!payment) throw TokoErrors.paymentNotFound();

      const hydrated = await orderRepo.findById(payment.order_id);
      if (!hydrated || hydrated.order.store_id !== storeId) {
        throw TokoErrors.orderNotFound();
      }
      const verifiedAt = new Date().toISOString();
      let verification;
      try {
        const domainOrder = toDomainOrder(hydrated);
        verification = verifyOrderPayment(domainOrder, {
          paymentId: payment.id,
          decision: input.decision,
          verifiedBy: user.id,
          verifiedAt,
          rejectionReason: input.rejection_reason,
        });
      } catch (err) {
        mapTokoDomainError(err);
      }

      const updated = await orderRepo.processPaymentVerificationAtomic({
        paymentId: payment.id,
        orderId: hydrated.order.id,
        decision: input.decision,
        verifiedBy: user.id,
        verifiedAt,
        rejectionReason:
          input.decision === "rejected"
            ? (input.rejection_reason ?? "Payment proof rejected")
            : null,
        nextOrderStatus: verification.nextOrderStatus,
      });

      return toOrderDto(updated, { includeCostPrice: true });
    },
  };
}
