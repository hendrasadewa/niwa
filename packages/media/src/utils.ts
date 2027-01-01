import { MIME_TO_EXTENSION } from "./config";
import type {
  CompressImageResult,
  CompressibleImageMimeType,
  DecodedImage,
} from "./types";

export async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Failed to decode the selected image file."));
      el.src = objectUrl;
    });

    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export function fitDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  if (srcWidth <= maxWidth && srcHeight <= maxHeight) {
    return { width: srcWidth, height: srcHeight };
  }

  const ratio = Math.min(maxWidth / srcWidth, maxHeight / srcHeight);
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

export function encodeCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  mimeType: CompressibleImageMimeType,
  quality: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas 2D context is not available in this browser."));
      return;
    }

    if (mimeType === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to encode image as ${mimeType}.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === "image/png" ? undefined : quality
    );
  });
}

export function replaceFileExtension(
  filename: string,
  mimeType: string
): string {
  const ext = MIME_TO_EXTENSION[mimeType] ?? "webp";
  const baseName = filename.replace(/\.[^.]+$/, "") || "image";
  return `${baseName}.${ext}`;
}

export function buildCompressedResult(params: {
  blob: Blob;
  originalFile: File;
  fallbackFormat: CompressibleImageMimeType;
  width: number;
  height: number;
}): CompressImageResult {
  const outputMime = params.blob.type || params.fallbackFormat;
  const outputFile = new File(
    [params.blob],
    replaceFileExtension(params.originalFile.name, outputMime),
    {
      type: outputMime,
      lastModified: Date.now(),
    }
  );

  return {
    file: outputFile,
    originalSize: params.originalFile.size,
    compressedSize: outputFile.size,
    width: params.width,
    height: params.height,
    mimeType: outputMime,
  };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
