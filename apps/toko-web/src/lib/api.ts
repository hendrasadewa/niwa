import {
  ApiError,
  createApiClient,
  type RequestOptions,
} from "@niwa/api-client";
import { compressImage } from "@niwa/media";
import { tokoSsoClient } from "./sso";

export { ApiError, type RequestOptions };

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8792";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://toko.hendrasadewa.com";

export function formatApiErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "An unexpected error occurred";
}

export const apiClient = createApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => tokoSsoClient.getAccessToken(),
  refreshAccessToken: () => tokoSsoClient.refreshAccessToken(),
});

export function setOnUnauthorizedHandler(handler: (() => void) | null) {
  apiClient.setOnUnauthorizedHandler(handler);
}

export function getAuthToken(): string | null {
  return tokoSsoClient.getAccessToken();
}

export function clearAuthToken(): void {
  tokoSsoClient.clearAccessToken();
}

async function prepareImageFile(file: File, maxDimension = 1600): Promise<File> {
  try {
    const result = await compressImage(file, {
      maxWidth: maxDimension,
      maxHeight: maxDimension,
      initialQuality: 0.82,
    });
    return result.file;
  } catch {
    return file;
  }
}

export async function uploadStoreAsset(
  storeId: string,
  file: File,
  folder: "banners" | "logos" | "products" | "qris" | "assets" = "assets"
): Promise<{ url: string }> {
  const prepared = await prepareImageFile(
    file,
    folder === "banners" ? 1920 : 1280
  );
  const token = tokoSsoClient.getAccessToken();
  const formData = new FormData();
  formData.append("file", prepared);
  formData.append("folder", folder);

  const res = await fetch(
    `${API_BASE_URL}/api/v1/admin/stores/${encodeURIComponent(storeId)}/upload`,
    {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    }
  );
  if (!res.ok) {
    let message = `Upload failed (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as { url: string };
}

export async function uploadPublicPaymentProof(
  storeSlug: string,
  orderToken: string,
  file: File
): Promise<{ url: string }> {
  const prepared = await prepareImageFile(file, 1400);
  const formData = new FormData();
  formData.append("file", prepared);

  const res = await fetch(
    `${API_BASE_URL}/api/v1/public/stores/${encodeURIComponent(storeSlug)}/orders/${encodeURIComponent(orderToken)}/proof-upload`,
    {
      method: "POST",
      body: formData,
    }
  );
  if (!res.ok) {
    let message = `Proof upload failed (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as { url: string };
}
