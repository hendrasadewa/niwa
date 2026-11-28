import { CommerceErrors } from "../errors/commerce";
import type { UploadedImageInput } from "../types/commerce";

export const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function matchesImageMagicBytes(buffer: ArrayBuffer, mimeType: string): boolean {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 12) return false;

  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/gif") {
    return (
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38 &&
      (bytes[4] === 0x37 || bytes[4] === 0x39) &&
      bytes[5] === 0x61
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  if (mimeType === "image/avif") {
    // ISO BMFF 'ftyp' box at bytes 4..7
    return (
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    );
  }
  return false;
}

export function validateImageUpload(input: UploadedImageInput): {
  extension: string;
  mimeType: string;
} {
  const mimeType = input.mimeType.toLowerCase();
  const extension = ALLOWED_IMAGE_MIME_TYPES[mimeType];
  if (!extension) {
    throw CommerceErrors.mediaUnsupportedMime(
      mimeType,
      Object.keys(ALLOWED_IMAGE_MIME_TYPES)
    );
  }

  if (!input.fileBuffer || input.fileBuffer.byteLength === 0) {
    throw CommerceErrors.mediaEmpty();
  }

  if (input.fileBuffer.byteLength > MAX_IMAGE_SIZE_BYTES) {
    throw CommerceErrors.mediaTooLarge();
  }

  if (!matchesImageMagicBytes(input.fileBuffer, mimeType)) {
    throw CommerceErrors.mediaUnsupportedMime(
      mimeType,
      Object.keys(ALLOWED_IMAGE_MIME_TYPES)
    );
  }

  return { extension, mimeType };
}

export function toImageResponse(
  object: R2ObjectBody,
  options?: { cacheControl?: string; vary?: string }
): Response {
  const headers = new Headers();
  headers.set(
    "Content-Type",
    object.httpMetadata?.contentType ?? "application/octet-stream"
  );
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", options?.cacheControl ?? "public, max-age=3600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  if (options?.vary) {
    headers.set("Vary", options.vary);
  }

  return new Response(object.body, {
    status: 200,
    headers,
  });
}
