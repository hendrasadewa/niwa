"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@niwa/api-client";
import type {
  OrderDto,
  PosOrderInput,
  PreorderBatchDto,
  ProductDto,
  PromotionDto,
  StoreDto,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import {
  cacheQrisImage,
  computePendingStockDeductions,
  enqueuePendingOrder,
  listPendingOrders,
  listRecentReceipts,
  loadCatalogCache,
  loadQrisCache,
  removePendingOrder,
  saveCatalogCache,
  saveRecentReceipt,
  updatePendingOrderStatus,
  type PendingPosOrderRecord,
  type PosReceiptData,
} from "@/lib/pos-offline";

export interface PosSubmitResult {
  mode: "online" | "offline";
  receipt: PosReceiptData;
  order?: OrderDto;
  stockWarnings?: string[];
}

function isNetworkFailure(err: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  if (err instanceof ApiError) {
    return err.status === 0 || err.status >= 502;
  }
  if (err instanceof TypeError) return true;
  return false;
}

export function usePosSync(activeStore: StoreDto | null) {
  const queryClient = useQueryClient();
  const storeId = activeStore?.id ?? null;

  const [isOnline, setIsOnline] = React.useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [products, setProducts] = React.useState<ProductDto[]>([]);
  const [promotions, setPromotions] = React.useState<PromotionDto[]>([]);
  const [preorderBatches, setPreorderBatches] = React.useState<
    PreorderBatchDto[]
  >([]);
  const [cachedStore, setCachedStore] = React.useState<StoreDto | null>(
    activeStore
  );
  const [cachedAt, setCachedAt] = React.useState<string | null>(null);
  const [qrisDataUrl, setQrisDataUrl] = React.useState<string | null>(null);
  const [pendingOrders, setPendingOrders] = React.useState<
    PendingPosOrderRecord[]
  >([]);
  const [recentReceipts, setRecentReceipts] = React.useState<PosReceiptData[]>(
    []
  );
  const [isLoadingCatalog, setIsLoadingCatalog] = React.useState(true);
  const [isSyncing, setIsSyncing] = React.useState(false);

  const syncingRef = React.useRef(false);

  // Track browser connectivity
  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Load cached state from IndexedDB immediately for instant offline readiness
  const loadLocalState = React.useCallback(async (id: string) => {
    const [catalog, qris, pending, receipts] = await Promise.all([
      loadCatalogCache(id),
      loadQrisCache(id),
      listPendingOrders(id),
      listRecentReceipts(id),
    ]);
    if (catalog) {
      setProducts(catalog.products);
      setPromotions(catalog.promotions);
      setPreorderBatches(catalog.preorderBatches ?? []);
      setCachedStore(catalog.store);
      setCachedAt(catalog.cachedAt);
    }
    if (qris?.dataUrl) {
      setQrisDataUrl(qris.dataUrl);
    }
    setPendingOrders(pending);
    setRecentReceipts(receipts);
  }, []);

  // Refresh catalog & QRIS image from server when online
  const refreshCatalog = React.useCallback(async () => {
    if (!storeId || !activeStore) return;
    setIsLoadingCatalog(true);
    try {
      await loadLocalState(storeId);
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return;
      }
      const [prodResp, promoResp, batchResp] = await Promise.all([
        apiClient.get<{ products: ProductDto[] }>(
          `/api/v1/admin/stores/${storeId}/products`
        ),
        apiClient.get<{ promotions: PromotionDto[] }>(
          `/api/v1/admin/stores/${storeId}/promotions`
        ),
        apiClient.get<{ batches: PreorderBatchDto[] }>(
          `/api/v1/admin/stores/${storeId}/preorders`
        ),
      ]);
      const now = new Date().toISOString();
      setProducts(prodResp.products);
      setPromotions(promoResp.promotions);
      setPreorderBatches(batchResp.batches);
      setCachedStore(activeStore);
      setCachedAt(now);

      await saveCatalogCache({
        storeId,
        store: activeStore,
        products: prodResp.products,
        promotions: promoResp.promotions,
        preorderBatches: batchResp.batches,
        cachedAt: now,
      });

      const qrisUrl = activeStore.payment_instructions?.qris_url;
      if (qrisUrl) {
        const dataUrl = await cacheQrisImage(storeId, qrisUrl);
        if (dataUrl) setQrisDataUrl(dataUrl);
      } else {
        setQrisDataUrl(null);
      }
    } catch {
      // Offline or unreachable — cached catalog from IndexedDB remains active
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [activeStore, loadLocalState, storeId]);

  React.useEffect(() => {
    if (!storeId) return;
    const timer = window.setTimeout(() => {
      void refreshCatalog();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storeId, refreshCatalog]);

  // Sync all pending offline orders sequentially (idempotent via client_order_id)
  const syncPendingOrders = React.useCallback(async (): Promise<{
    synced: number;
    failed: number;
  }> => {
    if (!storeId || syncingRef.current) return { synced: 0, failed: 0 };
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return { synced: 0, failed: 0 };
    }

    syncingRef.current = true;
    setIsSyncing(true);
    let synced = 0;
    let failed = 0;

    try {
      const queue = await listPendingOrders(storeId);
      for (const item of queue) {
        await updatePendingOrderStatus(item.clientOrderId, "syncing", null);
        setPendingOrders(await listPendingOrders(storeId));

        try {
          const resp = await apiClient.post<{
            order: OrderDto;
            stock_warnings: string[];
          }>(`/api/v1/admin/stores/${storeId}/orders/pos`, {
            ...item.payload,
            offline_queued: true,
          });

          await removePendingOrder(item.clientOrderId);
          const slug = (cachedStore ?? activeStore)?.slug;
          const trackingUrl =
            slug && resp.order.order_token
              ? `${window.location.origin}/store/${slug}/orders/${resp.order.order_token}`
              : item.receipt.trackingUrl ?? null;
          await saveRecentReceipt({
            ...item.receipt,
            orderNumber: resp.order.order_number,
            trackingUrl,
            synced: true,
          });
          synced += 1;
        } catch (err) {
          if (isNetworkFailure(err)) {
            await updatePendingOrderStatus(
              item.clientOrderId,
              "pending",
              "Waiting for connection"
            );
            break;
          }
          await updatePendingOrderStatus(
            item.clientOrderId,
            "failed",
            formatApiErrorMessage(err)
          );
          failed += 1;
        }
      }

      const [nextPending, nextReceipts] = await Promise.all([
        listPendingOrders(storeId),
        listRecentReceipts(storeId),
      ]);
      setPendingOrders(nextPending);
      setRecentReceipts(nextReceipts);

      if (synced > 0) {
        queryClient.invalidateQueries({
          queryKey: ["toko", "admin-orders", storeId],
        });
        queryClient.invalidateQueries({
          queryKey: ["toko", "sales-report", storeId],
        });
        await refreshCatalog();
      }
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }

    return { synced, failed };
  }, [queryClient, refreshCatalog, storeId]);

  // Auto-sync whenever connection returns
  React.useEffect(() => {
    if (isOnline && storeId && pendingOrders.length > 0 && !syncingRef.current) {
      void syncPendingOrders();
    }
  }, [isOnline, storeId, pendingOrders.length, syncPendingOrders]);

  const submitPosOrder = React.useCallback(
    async (
      payload: PosOrderInput,
      receiptDraft: PosReceiptData
    ): Promise<PosSubmitResult> => {
      if (!storeId) {
        throw new Error("No active store selected");
      }

      const queueOffline = async (): Promise<PosSubmitResult> => {
        const offlineReceipt: PosReceiptData = {
          ...receiptDraft,
          synced: false,
        };
        await enqueuePendingOrder({
          clientOrderId: payload.client_order_id,
          storeId,
          localReceiptNumber: receiptDraft.orderNumber,
          payload: { ...payload, offline_queued: true },
          receipt: offlineReceipt,
          status: "pending",
          error: null,
          createdAt: payload.sold_at ?? new Date().toISOString(),
        });
        await saveRecentReceipt(offlineReceipt);
        setPendingOrders(await listPendingOrders(storeId));
        setRecentReceipts(await listRecentReceipts(storeId));
        return { mode: "offline", receipt: offlineReceipt };
      };

      if (!isOnline) {
        return queueOffline();
      }

      try {
        const resp = await apiClient.post<{
          order: OrderDto;
          stock_warnings: string[];
        }>(`/api/v1/admin/stores/${storeId}/orders/pos`, {
          ...payload,
          offline_queued: false,
        });

        const slug = (cachedStore ?? activeStore)?.slug;
        const trackingUrl =
          slug && resp.order.order_token
            ? `${window.location.origin}/store/${slug}/orders/${resp.order.order_token}`
            : receiptDraft.trackingUrl ?? null;

        const syncedReceipt: PosReceiptData = {
          ...receiptDraft,
          orderNumber: resp.order.order_number,
          trackingUrl,
          synced: true,
        };
        await saveRecentReceipt(syncedReceipt);
        setRecentReceipts(await listRecentReceipts(storeId));

        queryClient.invalidateQueries({
          queryKey: ["toko", "admin-orders", storeId],
        });
        queryClient.invalidateQueries({
          queryKey: ["toko", "sales-report", storeId],
        });
        void refreshCatalog();

        return {
          mode: "online",
          receipt: syncedReceipt,
          order: resp.order,
          stockWarnings: resp.stock_warnings,
        };
      } catch (err) {
        if (isNetworkFailure(err)) {
          return queueOffline();
        }
        throw err;
      }
    },
    [isOnline, queryClient, refreshCatalog, storeId]
  );

  const pendingStockDeductions = React.useMemo(
    () => computePendingStockDeductions(pendingOrders),
    [pendingOrders]
  );

  return {
    isOnline,
    store: cachedStore ?? activeStore,
    products,
    promotions,
    preorderBatches,
    cachedAt,
    qrisSrc: qrisDataUrl ?? (cachedStore ?? activeStore)?.payment_instructions?.qris_url ?? null,
    pendingOrders,
    recentReceipts,
    pendingStockDeductions,
    isLoadingCatalog,
    isSyncing,
    refreshCatalog,
    syncPendingOrders,
    submitPosOrder,
  };
}
