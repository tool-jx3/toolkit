/**
 * core/encode：PNG、APNG、GIF、動畫 WebP、連番 PNG（ZIP）與減色。
 *
 * 一般用法是透過 `createEncoder()`（自動放進 Worker）或更上層的 `exportAnimation()`（core/timeline）。
 */
export { ApngEncoder, type ApngEncoderOptions, apngDelay } from './apng';
export {
  abortable,
  abortError,
  batchProgress,
  isAbortError,
  type ProgressFn,
  progressRange,
  throwIfAborted,
} from './cancel';
export {
  type CreateEncoderOptions,
  createEncoder,
  encodePngAsync,
  encodePngColorsAsync,
  GIF_CROP_FRAMES_HOOK,
  openEncodeWorker,
} from './client';
export {
  copyRect,
  diffRect,
  type EncodedFile,
  type EncodeFormat,
  EncodeLimitError,
  type FrameEncoder,
  MAX_PLAYS,
  pasteRect,
  type Rect,
  type RgbaPixels,
  toU32,
} from './frames';
export {
  ditherRect,
  ditherRectLuma,
  GIF_MAX_FPS,
  type GifDither,
  GifEncoder,
  type GifEncoderOptions,
  gifAlphaThresholdInclusive,
  gifRepeat,
  type LumaTable,
  lumaTable,
} from './gif';
export { createLocalEncoder, type Encoder, type EncoderSpec } from './local';
export {
  buildPalette,
  ColorStats,
  opaqueU32,
  type Palette,
  type PaletteMethod,
  principalAxis,
  withSolidColors,
} from './palette';
export {
  type ApngFrame,
  assembleApng,
  chunk,
  concat,
  crc32,
  type DeflateMode,
  dpiToPixelsPerMeter,
  encodePng,
  isPngTextKeyword,
  PNG_SIGNATURE,
  type PngTextEntry,
  type PngTextOptions,
  readPngDpi,
  readPngText,
  readPngTexts,
  setPngDpi,
  setPngText,
  zlib,
} from './png';
export { PngSequenceEncoder, type PngSequenceOptions } from './sequence';
export { encodePngColors, type StillPngResult } from './still';
export {
  assembleAnimatedWebp,
  canvasWebpEncoder,
  frameBitstream,
  parseWebp,
  supportsWebpEncoding,
  WebpEncoder,
  type WebpEncoderOptions,
} from './webp';
