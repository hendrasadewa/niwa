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

export type ImageCompressionPreset =
  | "logo"
  | "product"
  | "banner"
  | "qris"
  | "proof"
  | "general";

export interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}
