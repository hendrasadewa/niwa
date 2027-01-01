import type {
  OrderType,
  PaymentMethod,
  PaymentPlan,
  PosOrderInput,
  PreorderBatchDto,
  ProductDto,
  PromotionDto,
  StoreDto,
} from "@niwa/toko-validators";

const DB_NAME = "niwa-toko-pos";
const DB_VERSION = 1;

const STORE_CATALOG = "catalog_cache";
const STORE_QRIS = "qris_cache";
const STORE_PENDING = "pending_orders";
const STORE_RECEIPTS = "recent_receipts";

export interface PosCatalogCacheEntry {
  storeId: string;
  store: StoreDto;
  products: ProductDto[];
  promotions: PromotionDto[];
  preorderBatches?: PreorderBatchDto[];
  cachedAt: string;
}

export interface PosQrisCacheEntry {
  storeId: string;
  sourceUrl: string;
  dataUrl: string;
  cachedAt: string;
}

export interface PosReceiptItem {
  productName: string;
  variantLabel: string | null;
  sku: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface PosReceiptData {
  clientOrderId: string;
  storeId: string;
  storeName: string;
  storeWhatsapp: string;
  orderNumber: string;
  orderType?: OrderType;
  paymentPlan?: PaymentPlan;
  amountPaidNow?: number;
  remainingDue?: number;
  trackingUrl?: string | null;
  soldAt: string;
  customerName: string;
  customerPhone: string | null;
  items: PosReceiptItem[];
  subtotal: number;
  discountAmount: number;
  voucherCode: string | null;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountTendered: number | null;
  changeAmount: number | null;
  notes: string | null;
  synced: boolean;
}

export interface PendingPosOrderRecord {
  clientOrderId: string;
  storeId: string;
  localReceiptNumber: string;
  payload: PosOrderInput;
  receipt: PosReceiptData;
  status: "pending" | "syncing" | "failed";
  error: string | null;
  createdAt: string;
}

export function generateClientOrderId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `pos_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `pos_${Date.now().toString(36)}_${rand}`;
}

export function generateLocalReceiptNumber(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `POS-${y}${m}${d}-${suffix}`;
}

function openPosDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CATALOG)) {
        db.createObjectStore(STORE_CATALOG, { keyPath: "storeId" });
      }
      if (!db.objectStoreNames.contains(STORE_QRIS)) {
        db.createObjectStore(STORE_QRIS, { keyPath: "storeId" });
      }
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        const store = db.createObjectStore(STORE_PENDING, {
          keyPath: "clientOrderId",
        });
        store.createIndex("storeId", "storeId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_RECEIPTS)) {
        const store = db.createObjectStore(STORE_RECEIPTS, {
          keyPath: "clientOrderId",
        });
        store.createIndex("storeId", "storeId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open POS IndexedDB"));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openPosDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("IndexedDB error"));
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      })
  );
}

export async function saveCatalogCache(
  entry: PosCatalogCacheEntry
): Promise<void> {
  await runTx(STORE_CATALOG, "readwrite", (s) => s.put(entry));
}

export async function loadCatalogCache(
  storeId: string
): Promise<PosCatalogCacheEntry | null> {
  try {
    const res = await runTx<PosCatalogCacheEntry | undefined>(
      STORE_CATALOG,
      "readonly",
      (s) => s.get(storeId)
    );
    return res ?? null;
  } catch {
    return null;
  }
}

export async function loadQrisCache(
  storeId: string
): Promise<PosQrisCacheEntry | null> {
  try {
    const res = await runTx<PosQrisCacheEntry | undefined>(
      STORE_QRIS,
      "readonly",
      (s) => s.get(storeId)
    );
    return res ?? null;
  } catch {
    return null;
  }
}

export async function cacheQrisImage(
  storeId: string,
  sourceUrl: string
): Promise<string | null> {
  try {
    const existing = await loadQrisCache(storeId);
    if (existing && existing.sourceUrl === sourceUrl && existing.dataUrl) {
      return existing.dataUrl;
    }
    const resp = await fetch(sourceUrl, { mode: "cors" });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Failed to read QRIS blob"));
      reader.readAsDataURL(blob);
    });
    if (!dataUrl) return null;
    await runTx(STORE_QRIS, "readwrite", (s) =>
      s.put({
        storeId,
        sourceUrl,
        dataUrl,
        cachedAt: new Date().toISOString(),
      } satisfies PosQrisCacheEntry)
    );
    return dataUrl;
  } catch {
    return null;
  }
}

export async function enqueuePendingOrder(
  record: PendingPosOrderRecord
): Promise<void> {
  await runTx(STORE_PENDING, "readwrite", (s) => s.put(record));
}

export async function listPendingOrders(
  storeId: string
): Promise<PendingPosOrderRecord[]> {
  try {
    const all = await runTx<PendingPosOrderRecord[]>(
      STORE_PENDING,
      "readonly",
      (s) => s.index("storeId").getAll(storeId)
    );
    return (all ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function updatePendingOrderStatus(
  clientOrderId: string,
  status: PendingPosOrderRecord["status"],
  error: string | null = null
): Promise<void> {
  const existing = await runTx<PendingPosOrderRecord | undefined>(
    STORE_PENDING,
    "readonly",
    (s) => s.get(clientOrderId)
  );
  if (!existing) return;
  await runTx(STORE_PENDING, "readwrite", (s) =>
    s.put({ ...existing, status, error })
  );
}

export async function removePendingOrder(clientOrderId: string): Promise<void> {
  await runTx(STORE_PENDING, "readwrite", (s) => s.delete(clientOrderId));
}

export async function saveRecentReceipt(receipt: PosReceiptData): Promise<void> {
  await runTx(STORE_RECEIPTS, "readwrite", (s) => s.put(receipt));
}

export async function listRecentReceipts(
  storeId: string,
  limit = 30
): Promise<PosReceiptData[]> {
  try {
    const all = await runTx<PosReceiptData[]>(STORE_RECEIPTS, "readonly", (s) =>
      s.index("storeId").getAll(storeId)
    );
    return (all ?? [])
      .sort((a, b) => b.soldAt.localeCompare(a.soldAt))
      .slice(0, limit);
  } catch {
    return [];
  }
}

export function computePendingStockDeductions(
  pendingOrders: readonly PendingPosOrderRecord[]
): Map<string, number> {
  const map = new Map<string, number>();
  for (const order of pendingOrders) {
    for (const item of order.payload.items) {
      const key = `${item.product_id}:${item.variant_id ?? "default"}`;
      map.set(key, (map.get(key) ?? 0) + item.quantity);
    }
  }
  return map;
}
