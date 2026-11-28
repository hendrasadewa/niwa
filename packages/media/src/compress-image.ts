export type CompressibleImageMimeType =
  | "image/webp"
  | "image/jpeg"
  | "image/png";

export interface CompressImageOptions {
  /** Maximum output size in bytes. Defaults to 1 MB (1_048_576 bytes). */
  maxSizeBytes?: number;
  /** Maximum output width in pixels (aspect ratio preserved). Defaults to 1600. */
  maxWidth?: number;
  /** Maximum output height in pixels (aspect ratio preserved). Defaults to 1600. */
  maxHeight?: number;
  /** Preferred output MIME type. Defaults to "image/webp". */
  preferredFormat?: CompressibleImageMimeType;
  /** Fallback MIME type if the browser cannot encode preferredFormat. Defaults to "image/jpeg". */
  fallbackFormat?: "image/jpeg" | "image/png";
  /** Starting encoder quality (0–1). Defaults to 0.85. */
  initialQuality?: number;
  /** Minimum encoder quality before downscaling dimensions (0–1). Defaults to 0.45. */
  minQuality?: number;
  /** Quality decrement per pass. Defaults to 0.1. */
  qualityStep?: number;
  /** Scale multiplier applied when quality alone cannot hit maxSizeBytes. Defaults to 0.8. */
  downscaleFactor?: number;
  /** Minimum pixel dimension for the longest edge when downscaling. Defaults to 320. */
  minDimension?: number;
}

export interface CompressImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  mimeType: string;
}

const DEFAULT_MAX_SIZE_BYTES = 1024 * 1024; // 1 MB
const DEFAULT_MAX_WIDTH = 1600;
const DEFAULT_MAX_HEIGHT = 1600;
const DEFAULT_INITIAL_QUALITY = 0.85;
const DEFAULT_MIN_QUALITY = 0.45;
const DEFAULT_QUALITY_STEP = 0.1;
const DEFAULT_DOWNSCALE_FACTOR = 0.8;
const DEFAULT_MIN_DIMENSION = 320;
const MAX_SCALE_PASSES = 6;

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeImage(file: File): Promise<DecodedImage> {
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

function fitDimensions(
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

function encodeCanvas(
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

function replaceFileExtension(filename: string, mimeType: string): string {
  const ext = MIME_TO_EXTENSION[mimeType] ?? "webp";
  const baseName = filename.replace(/\.[^.]+$/, "") || "image";
  return `${baseName}.${ext}`;
}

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

  const maxSizeBytes = options.maxSizeBytes ?? DEFAULT_MAX_SIZE_BYTES;
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_HEIGHT;
  const preferredFormat = options.preferredFormat ?? "image/webp";
  const fallbackFormat = options.fallbackFormat ?? "image/jpeg";
  const initialQuality = options.initialQuality ?? DEFAULT_INITIAL_QUALITY;
  const minQuality = options.minQuality ?? DEFAULT_MIN_QUALITY;
  const qualityStep = options.qualityStep ?? DEFAULT_QUALITY_STEP;
  const downscaleFactor = options.downscaleFactor ?? DEFAULT_DOWNSCALE_FACTOR;
  const minDimension = options.minDimension ?? DEFAULT_MIN_DIMENSION;

  const decoded = await decodeImage(file);

  try {
    const normalizedInputType = file.type.toLowerCase();

    // Already in the preferred format, within dimensions, and under the byte limit.
    if (
      normalizedInputType === preferredFormat &&
      file.size <= maxSizeBytes &&
      decoded.width <= maxWidth &&
      decoded.height <= maxHeight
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
      maxWidth,
      maxHeight
    );

    let activeFormat: CompressibleImageMimeType = preferredFormat;
    let bestBlob: Blob | null = null;
    let bestWidth = width;
    let bestHeight = height;

    for (let scalePass = 0; scalePass < MAX_SCALE_PASSES; scalePass++) {
      let quality = initialQuality;

      while (quality >= minQuality - 0.001) {
        const clampedQuality = Math.max(minQuality, Math.min(1, quality));
        let blob = await encodeCanvas(
          decoded.source,
          width,
          height,
          activeFormat,
          clampedQuality
        );

        // Browsers that do not support WebP encoding silently fall back to image/png.
        if (activeFormat === "image/webp" && blob.type !== "image/webp") {
          activeFormat = fallbackFormat;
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

        if (blob.size <= maxSizeBytes) {
          const outputMime = blob.type || activeFormat;
          const outputFile = new File(
            [blob],
            replaceFileExtension(file.name, outputMime),
            {
              type: outputMime,
              lastModified: Date.now(),
            }
          );

          return {
            file: outputFile,
            originalSize: file.size,
            compressedSize: outputFile.size,
            width,
            height,
            mimeType: outputMime,
          };
        }

        // PNG encoding ignores quality, so break directly to downscaling.
        if (activeFormat === "image/png") {
          break;
        }

        quality -= qualityStep;
      }

      const longestEdge = Math.max(width, height);
      if (longestEdge <= minDimension) {
        break;
      }

      width = Math.max(1, Math.round(width * downscaleFactor));
      height = Math.max(1, Math.round(height * downscaleFactor));
    }

    if (bestBlob && bestBlob.size <= maxSizeBytes) {
      const outputMime = bestBlob.type || activeFormat;
      const outputFile = new File(
        [bestBlob],
        replaceFileExtension(file.name, outputMime),
        {
          type: outputMime,
          lastModified: Date.now(),
        }
      );

      return {
        file: outputFile,
        originalSize: file.size,
        compressedSize: outputFile.size,
        width: bestWidth,
        height: bestHeight,
        mimeType: outputMime,
      };
    }

    const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Unable to compress image below ${limitMb} MB. Please choose a smaller image.`
    );
  } finally {
    decoded.cleanup();
  }
}
