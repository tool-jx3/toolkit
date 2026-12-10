/**
 * 數位攝影機（2026-12-09，規格 F114、D55）：擷取好的畫面 → 相機的固定部分（規格 3.14 第 1 步）→ 編碼器。
 * 主執行緒（render.ts 的 digitalShot，Worker 不能用時）與 Worker（digital.worker.ts）共用同一段：同樣的擷取與設定，每一格逐位元相同。
 * 這個檔不碰畫布與 DOM（Worker 裡也能用）；擷取（照片依位置畫成擷取的大小）在主執行緒做（render.ts 的 grabCamera）。
 */
import { ColorBlockCodec } from './colorblock';
import {
  BlockCodec,
  cameraSample,
  cameraTone,
  codecSettings,
  type FrameCodec,
  fromPlanes,
  lowLightNoise,
  type Planes,
  toPlanes,
} from './digital';
import { type Digital, effectiveDigital } from './look';
import type { Aspect, PhotoView, Size } from './model';

/**
 * 擷取好的畫面（RGBA，w × h＝擷取的大小）：smooth＝照片以高品質縮成擷取的大小；sharp＝以最近點縮的（鋸齒大於 0 時才有）；
 * thirds＝以最近點畫成 3 × 3 倍（彩虹鋸齒大於 0 時才有）。
 */
export interface CameraGrab {
  w: number;
  h: number;
  smooth: Uint8ClampedArray;
  sharp: Uint8ClampedArray | null;
  thirds: Uint8ClampedArray | null;
}

/**
 * 交給 Worker 的一台攝影機（render.ts 的 cameraRef 做）：鍵（cameraKeys）、擷取的大小、設定，
 * 與擷取的做法（只有 Worker 還沒有這個 grabKey 的擷取時才呼叫）。
 */
export interface CameraRef {
  key: string;
  grabKey: string;
  w: number;
  h: number;
  d: Digital;
  grab: () => CameraGrab;
}

/** 相機的固定部分（取樣、低光雜訊的倍數、色調、YCbCr）→ 這台攝影機的編碼器（DCT 或方塊色） */
export function buildCodec(g: CameraGrab, d: Digital): FrameCodec {
  const sampled = cameraSample(g.smooth, g.sharp, g.w, g.h, d, g.thirds);
  /* 低光雜訊看感光元件讀到的亮度（調色之前） */
  const noiseGain = lowLightNoise(sampled, g.w, g.h, d);
  const base = cameraTone(sampled, g.w, g.h, d);
  const e = effectiveDigital(d);
  const planes = toPlanes(base, g.w, g.h, e.chroma);
  const settings = codecSettings(e, noiseGain);
  return d.codec === 'video1'
    ? new ColorBlockCodec(planes, settings, d.quality)
    : new BlockCodec(planes, settings);
}

/** 解碼後要畫出來的那一格（codec.output 之後）→ RGBA（w × h） */
export function planesToRgba(p: Planes, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(w * h * 4);
  fromPlanes(p, w, h, out);
  return out;
}

/** 算好的一格（擷取的大小、RGBA）：主執行緒的快取與畫上去都用這個（不必是 ImageData，測試環境也能用） */
export interface Shot {
  width: number;
  height: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}

/* 照片的編號：同一個圖片物件同一個號碼（攝影機的鍵用；照片換了，鍵就不同） */
const sourceIds = new WeakMap<object, number>();
let nextSourceId = 1;
function sourceId(photo: object): number {
  let id = sourceIds.get(photo);
  if (id === undefined) {
    id = nextSourceId++;
    sourceIds.set(photo, id);
  }
  return id;
}

/**
 * 一台攝影機的鍵：key＝照片、位置、比例、反轉與全部的數位攝影設定（同一個鍵，每一格都一樣）；
 * grabKey＝擷取的畫面（照片、位置、比例、反轉、擷取寬度、有沒有鋸齒與彩虹鋸齒）——只改壓縮、相機的設定時擷取不必重做。
 */
export function cameraKeys(
  photo: object,
  img: Size,
  view: PhotoView,
  aspect: Aspect,
  flip: boolean,
  d: Digital,
): { key: string; grabKey: string } {
  const id = sourceId(photo);
  return {
    key: `${id}|${JSON.stringify([img.width, img.height, view, aspect, flip, d])}`,
    grabKey: `${id}|${JSON.stringify([img.width, img.height, view, aspect, flip, d.width, d.alias > 0, d.rainbow > 0])}`,
  };
}
