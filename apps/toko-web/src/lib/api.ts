import {
  ApiError,
  createApiClient,
  type RequestOptions,
} from "@niwa/api-client";
import {
  compressImage,
  formatByteSize,
  IMAGE_COMPRESSION_PRESETS,
  type ImageCompressionPreset,
} from "@niwa/media";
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

export interface UploadedImageCompressionMeta {
  originalSize: number;
  compressedSize: number;
  mimeType: string;
  summary: string;
}

export interface UploadedImageResult {
  url: string;
  compression: UploadedImageCompressionMeta | null;
}

const MAX_RAW_FALLBACK_BYTES = 5 * 1024 * 1024; // 5 MB

const FOLDER_TO_PRESET: Record<
  "banners" | "logos" | "products" | "qris" | "assets",
  ImageCompressionPreset
> = {
  banners: "banner",
  logos: "logo",
  products: "product",
  qris: "qris",
  assets: "general",
};

async function prepareImageFile(
  file: File,
  preset: ImageCompressionPreset
): Promise<{ file: File; compression: UploadedImageCompressionMeta | null }> {
  try {
    const result = await compressImage(file, IMAGE_COMPRESSION_PRESETS[preset]);
    const formatLabel = result.mimeType.replace("image/", "").toUpperCase();
    return {
      file: result.file,
      compression: {
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
        mimeType: result.mimeType,
        summary: `${formatByteSize(result.originalSize)} → ${formatByteSize(result.compressedSize)} ${formatLabel}`,
      },
    };
  } catch (err) {
    if (file.size > MAX_RAW_FALLBACK_BYTES) {
      throw err instanceof Error
        ? err
        : new Error("Failed to compress oversized image before upload.");
    }
    return { file, compression: null };
  }
}

export async function uploadStoreAsset(
  storeId: string,
  file: File,
  folder: "banners" | "logos" | "products" | "qris" | "assets" = "assets"
): Promise<UploadedImageResult> {
  const { file: prepared, compression } = await prepareImageFile(
    file,
    FOLDER_TO_PRESET[folder]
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
  const data = (await res.json()) as { url: string };
  return { url: data.url, compression };
}

export async function uploadPublicPaymentProof(
  storeSlug: string,
  orderToken: string,
  file: File
): Promise<UploadedImageResult> {
  const { file: prepared, compression } = await prepareImageFile(file, "proof");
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
  const data = (await res.json()) as { url: string };
  return { url: data.url, compression };
}
