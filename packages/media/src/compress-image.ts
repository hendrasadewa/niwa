import { DEFAULT_COMPRESS_OPTIONS, MAX_SCALE_PASSES } from "./config";
import type {
  CompressImageOptions,
  CompressImageResult,
  CompressibleImageMimeType,
} from "./types";
import {
  buildCompressedResult,
  decodeImage,
  encodeCanvas,
  fitDimensions,
} from "./utils";

/**
 * Compresses an image file in the browser and converts it to WebP (with JPEG/PNG fallback)
 * so that the resulting file stays under `maxSizeBytes` (default 1 MB).
 */
export async function compressImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressImageResult> {
  if (typeof document === "undefined") {
    throw new Error("compressImage can only run in a browser environment.");
  }

  const cfg: Required<CompressImageOptions> = {
    ...DEFAULT_COMPRESS_OPTIONS,
    ...options,
  };

  const decoded = await decodeImage(file);

  try {
    const normalizedInputType = file.type.toLowerCase();

    // Skip re-encoding if the input already satisfies format, dimension, and size limits.
    if (
      normalizedInputType === cfg.preferredFormat &&
      file.size <= cfg.maxSizeBytes &&
      decoded.width <= cfg.maxWidth &&
      decoded.height <= cfg.maxHeight
    ) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        width: decoded.width,
        height: decoded.height,
        mimeType: normalizedInputType,
      };
    }

    let { width, height } = fitDimensions(
      decoded.width,
      decoded.height,
      cfg.maxWidth,
      cfg.maxHeight
    );

    let activeFormat: CompressibleImageMimeType = cfg.preferredFormat;
    let bestBlob: Blob | null = null;
    let bestWidth = width;
    let bestHeight = height;

    for (let scalePass = 0; scalePass < MAX_SCALE_PASSES; scalePass++) {
      let quality = cfg.initialQuality;

      while (quality >= cfg.minQuality - 0.001) {
        const clampedQuality = Math.max(cfg.minQuality, Math.min(1, quality));
        let blob = await encodeCanvas(
          decoded.source,
          width,
          height,
          activeFormat,
          clampedQuality
        );

        // Browsers that do not support WebP encoding silently fall back to image/png.
        if (activeFormat === "image/webp" && blob.type !== "image/webp") {
          activeFormat = cfg.fallbackFormat;
          blob = await encodeCanvas(
            decoded.source,
            width,
            height,
            activeFormat,
            clampedQuality
          );
        }

        if (!bestBlob || blob.size < bestBlob.size) {
          bestBlob = blob;
          bestWidth = width;
          bestHeight = height;
        }

        if (blob.size <= cfg.maxSizeBytes) {
          return buildCompressedResult({
            blob,
            originalFile: file,
            fallbackFormat: activeFormat,
            width,
            height,
          });
        }

        // PNG encoding ignores quality, so break directly to downscaling.
        if (activeFormat === "image/png") {
          break;
        }

        quality -= cfg.qualityStep;
      }

      if (Math.max(width, height) <= cfg.minDimension) {
        break;
      }

      width = Math.max(1, Math.round(width * cfg.downscaleFactor));
      height = Math.max(1, Math.round(height * cfg.downscaleFactor));
    }

    if (bestBlob && bestBlob.size <= cfg.maxSizeBytes) {
      return buildCompressedResult({
        blob: bestBlob,
        originalFile: file,
        fallbackFormat: activeFormat,
        width: bestWidth,
        height: bestHeight,
      });
    }

    const limitMb = (cfg.maxSizeBytes / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Unable to compress image below ${limitMb} MB. Please choose a smaller image.`
    );
  } finally {
    decoded.cleanup();
  }
}
