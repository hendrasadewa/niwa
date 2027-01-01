export { compressImage } from "./compress-image";
export {
  DEFAULT_COMPRESS_OPTIONS,
  IMAGE_COMPRESSION_PRESETS,
  MAX_SCALE_PASSES,
  MIME_TO_EXTENSION,
} from "./config";
export {
  buildCompressedResult,
  decodeImage,
  encodeCanvas,
  fitDimensions,
  formatByteSize,
  replaceFileExtension,
} from "./utils";
export type {
  CompressImageOptions,
  CompressImageResult,
  CompressibleImageMimeType,
  DecodedImage,
  ImageCompressionPreset,
} from "./types";
