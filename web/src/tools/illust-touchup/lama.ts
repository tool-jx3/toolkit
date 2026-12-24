/**
 * 消除用的 AI 模型：LaMa（大範圍補圖）用漫畫、動畫圖重新訓練過的版本，壓成 int8。
 *
 * - 輸入 [1, 4, 512, 512]：前三層是 RGB（0～1，要補的地方是 0），第四層是遮罩（1＝要補）。
 * - 輸出 [1, 3, 512, 512]：整塊的 RGB（0～1），洞以外的地方也畫了一遍，接回去時用來對顏色。
 */
import { resizeLinear } from '@/core/image/resample';
import type { ModelSpec } from '@/core/models';

/** 固定 Hugging Face 的 revision；大小與 SHA-256 照下載回來的檔案 */
export const LAMA_MODEL: ModelSpec = {
  id: 'lama-manga-int8',
  url: 'https://huggingface.co/Liiesl/lama-manga-onnx-quant/resolve/51d07e18caf9b1258585d3706fec8986ccbb8cfb/lama-manga_int8.onnx',
  bytes: 59_809_275,
  sha256: '502ce98fbd8d030501040d4505daea0616003266f4eb82b1d27fd4fca5b55f4a',
  name: 'LaMa 動漫版（lama-manga int8）',
  source: 'Hugging Face 上 Liiesl 的 lama-manga-onnx-quant',
  license: 'Apache-2.0',
  homepage: 'https://huggingface.co/Liiesl/lama-manga-onnx-quant',
};

/** 測試入口：e2e 以 addInitScript 設定 `window.__illustTouchupModel` 換成小的假模型（同樣的輸入輸出名稱與形狀） */
export function modelSpec(): ModelSpec {
  const override = (globalThis as { __illustTouchupModel?: ModelSpec }).__illustTouchupModel;
  return override && typeof override.url === 'string' ? override : LAMA_MODEL;
}

export const LAMA_SIZE = 512;
export const LAMA_INPUT = 'input';
export const LAMA_OUTPUT = 'output';

type Pixels = Uint8Array | Uint8ClampedArray;

/** 這塊縮放後在 512 × 512 裡的大小（靠左上，剩下的用鏡射補滿） */
export function fitLama(w: number, h: number): { w: number; h: number } {
  const k = LAMA_SIZE / Math.max(w, h);
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
/** 鏡射：…2 1 0 1 2 … n−1 n−2… */
const mirror = (i: number, n: number): number => {
  if (n < 2) return 0;
  const m = i % (2 * n - 2);
  return m < n ? m : 2 * n - 2 - m;
};

/** RGBA＋遮罩（非 0＝要補）→ 模型輸入。透明的地方當成白色 */
export function toLamaInput(rgba: Pixels, mask: Uint8Array, w: number, h: number): Float32Array {
  const S = LAMA_SIZE;
  const fit = fitLama(w, h);
  const src = new Float32Array(w * h * 4);
  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    const a = rgba[p + 3]! / 255;
    for (let c = 0; c < 3; c++) src[p + c] = (rgba[p + c]! / 255) * a + (1 - a);
    src[p + 3] = mask[i] ? 1 : 0;
  }
  const small = scaleDown(src, w, h, fit);
  const out = new Float32Array(4 * S * S);
  const plane = S * S;
  for (let y = 0; y < S; y++) {
    const sy = mirror(y, fit.h);
    for (let x = 0; x < S; x++) {
      const p = (sy * fit.w + mirror(x, fit.w)) * 4;
      const o = y * S + x;
      /* 縮小後只沾到一點的也算要補，才不會留下原本的邊 */
      const hole = small[p + 3]! > 0.02;
      if (!hole) for (let c = 0; c < 3; c++) out[c * plane + o] = small[p + c]!;
      out[3 * plane + o] = hole ? 1 : 0;
    }
  }
  return out;
}
/** 四個值的圖縮成 to 的大小。縮小超過一倍時先整數倍平均（雙線性只看四個點，縮太多會有鋸齒） */
export function scaleDown(
  src: Float32Array,
  w: number,
  h: number,
  to: { w: number; h: number },
): Float32Array {
  if (to.w === w && to.h === h) return src;
  const f = Math.max(1, Math.floor(Math.min(w / to.w, h / to.h)));
  if (f === 1) return resizeLinear(src, w, h, 4, to.w, to.h);
  const sw = Math.floor(w / f);
  const sh = Math.floor(h / f);
  const out = new Float32Array(sw * sh * 4);
  for (let y = 0; y < sh * f; y++) {
    for (let x = 0; x < sw * f; x++) {
      const p = (y * w + x) * 4;
      const o = (Math.floor(y / f) * sw + Math.floor(x / f)) * 4;
      for (let c = 0; c < 4; c++) out[o + c]! += src[p + c]! / (f * f);
    }
  }
  return resizeLinear(out, sw, sh, 4, to.w, to.h);
}

/** 模型輸出 → w × h 的 RGB（0～255，交錯排列）。算不出數字（NaN）時丟錯 */
export function fromLamaOutput(pred: Float32Array, w: number, h: number): Float32Array {
  const S = LAMA_SIZE;
  const plane = S * S;
  const fit = fitLama(w, h);
  const small = new Float32Array(fit.w * fit.h * 3);
  for (let y = 0; y < fit.h; y++) {
    for (let x = 0; x < fit.w; x++) {
      for (let c = 0; c < 3; c++) {
        const v = pred[c * plane + y * S + x]!;
        if (!Number.isFinite(v)) throw new Error('模型算出來的結果不能用。');
        small[(y * fit.w + x) * 3 + c] = Math.min(1, Math.max(0, v)) * 255;
      }
    }
  }
  return fit.w === w && fit.h === h ? small : resizeLinear(small, fit.w, fit.h, 3, w, h);
}
