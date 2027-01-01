import type { CompressImageOptions, ImageCompressionPreset } from "./types";

export const DEFAULT_COMPRESS_OPTIONS = {
  maxSizeBytes: 1024 * 1024, // 1 MB
  maxWidth: 1600,
  maxHeight: 1600,
  preferredFormat: "image/webp",
  fallbackFormat: "image/jpeg",
  initialQuality: 0.85,
  minQuality: 0.45,
  qualityStep: 0.1,
  downscaleFactor: 0.8,
  minDimension: 320,
} as const satisfies Required<CompressImageOptions>;

export const MAX_SCALE_PASSES = 6;

export const MIME_TO_EXTENSION: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export const IMAGE_COMPRESSION_PRESETS: Record<
  ImageCompressionPreset,
  CompressImageOptions
> = {
  logo: {
    maxWidth: 512,
    maxHeight: 512,
    maxSizeBytes: 150 * 1024,
    initialQuality: 0.85,
  },
  product: {
    maxWidth: 1200,
    maxHeight: 1200,
    maxSizeBytes: 350 * 1024,
    initialQuality: 0.82,
  },
  banner: {
    maxWidth: 1920,
    maxHeight: 1080,
    maxSizeBytes: 500 * 1024,
    initialQuality: 0.82,
  },
  qris: {
    maxWidth: 1024,
    maxHeight: 1024,
    maxSizeBytes: 250 * 1024,
    initialQuality: 0.9,
    minQuality: 0.7,
  },
  proof: {
    maxWidth: 1400,
    maxHeight: 1400,
    maxSizeBytes: 400 * 1024,
    initialQuality: 0.8,
  },
  general: {
    maxWidth: 1600,
    maxHeight: 1600,
    maxSizeBytes: 500 * 1024,
    initialQuality: 0.82,
  },
};
