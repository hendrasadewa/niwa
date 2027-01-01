import type {
  ChannelBreakdownDto,
  OrderChannel,
  ProductSalesBreakdownDto,
  SalesReportDto,
} from "@niwa/toko-validators";
import type { OrderRepo } from "../../repositories/order";
import type { AuthUser } from "../../types/auth";
import type { StoreService } from "../store";

const REVENUE_STATUSES = new Set<string>([
  "paid",
  "in_production",
  "ready_to_ship",
  "completed",
]);

export function createOrderReportMethods(deps: {
  storeService: StoreService;
  orderRepo: OrderRepo;
}) {
  const { storeService, orderRepo } = deps;

  return {
    async getSalesReport(
      storeId: string,
      user: AuthUser
    ): Promise<SalesReportDto> {
      await storeService.assertStoreOwner(storeId, user);
      const allOrders = await orderRepo.listByStore(storeId);

      let grossRevenue = 0;
      let totalCogs = 0;
      let verifiedOrders = 0;
      let pendingVerificationPayments = 0;

      const channelMap = new Map<OrderChannel, ChannelBreakdownDto>();
      const productMap = new Map<string, ProductSalesBreakdownDto>();

      for (const h of allOrders) {
        for (const p of h.payments) {
          if (p.status === "pending_verification") {
            pendingVerificationPayments++;
          }
        }

        if (!REVENUE_STATUSES.has(h.order.status)) continue;

        verifiedOrders++;
        const orderRevenue = Math.max(
          0,
          h.order.total_amount - h.order.shipping_fee
        );
        const orderCogs = h.items.reduce(
          (sum, i) => sum + i.cost_price_snapshot * i.quantity,
          0
        );
        const orderMargin = orderRevenue - orderCogs;

        grossRevenue += orderRevenue;
        totalCogs += orderCogs;

        const ch = h.order.channel as OrderChannel;
        const chEntry = channelMap.get(ch) ?? {
          channel: ch,
          order_count: 0,
          gross_revenue: 0,
          total_cogs: 0,
          gross_margin: 0,
        };
        chEntry.order_count += 1;
        chEntry.gross_revenue += orderRevenue;
        chEntry.total_cogs += orderCogs;
        chEntry.gross_margin += orderMargin;
        channelMap.set(ch, chEntry);

        for (const item of h.items) {
          const itemCogs = item.cost_price_snapshot * item.quantity;
          const pEntry = productMap.get(item.product_id) ?? {
            product_id: item.product_id,
            product_name: item.product_name_snapshot,
            units_sold: 0,
            gross_revenue: 0,
            total_cogs: 0,
            gross_margin: 0,
          };
          pEntry.units_sold += item.quantity;
          pEntry.gross_revenue += item.line_total;
          pEntry.total_cogs += itemCogs;
          pEntry.gross_margin += item.line_total - itemCogs;
          productMap.set(item.product_id, pEntry);
        }
      }

      const grossMargin = grossRevenue - totalCogs;
      const marginPercentage =
        grossRevenue > 0
          ? Math.round((grossMargin / grossRevenue) * 1000) / 10
          : 0;

      return {
        total_orders: allOrders.length,
        verified_orders: verifiedOrders,
        pending_verification_payments: pendingVerificationPayments,
        gross_revenue: grossRevenue,
        total_cogs: totalCogs,
        gross_margin: grossMargin,
        margin_percentage: marginPercentage,
        by_channel: Array.from(channelMap.values()),
        by_product: Array.from(productMap.values()).sort(
          (a, b) => b.gross_revenue - a.gross_revenue
        ),
      };
    },
  };
}
