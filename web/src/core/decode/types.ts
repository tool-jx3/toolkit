/** 動畫圖檔解碼的共用型別 */

export interface DecodedFrame {
  /** 完整畫布（寬 × 高 × 4，未預乘的 RGBA），已依處置與混合方式合成 */
  rgba: Uint8ClampedArray<ArrayBuffer>;
  /** 這一格顯示多久（毫秒） */
  delayMs: number;
}

export type DecodedFormat = 'apng' | 'png' | 'gif' | 'webp' | 'image';

export interface DecodedAnimation {
  format: DecodedFormat;
  width: number;
  height: number;
  /** 檔案裡的播放次數（0＝無限；GIF 沒有 NETSCAPE 區塊時為 1） */
  loops: number;
  frames: DecodedFrame[];
  /** 超過 maxFrames 被截斷 */
  truncated: boolean;
}

export interface DecodeOptions {
  /** 最多幾格（預設 500） */
  maxFrames?: number;
  /** 比這短的延遲改成這個值（預設 10 ms） */
  minDelayMs?: number;
  /** 讀不到（0 或沒有）時的延遲（預設 100 ms） */
  defaultDelayMs?: number;
  /** 每一格縮成幾分之一再留著（整數，預設 1）：影格很多的大圖用，回傳的 width、height 是縮好的大小 */
  shrink?: number;
}

/** 留下這一格：shrink 是 1 時原樣複製，大於 1 時每 n × n 個像素平均成一個（透明的不影響顏色） */
export function keepFrame(
  canvas: Uint8ClampedArray,
  width: number,
  height: number,
  { shrink = 1 }: DecodeOptions = {},
): Uint8ClampedArray<ArrayBuffer> {
  if (shrink <= 1) return new Uint8ClampedArray(canvas);
  const [w, h] = shrunkSize(width, height, shrink);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let n = 0;
      for (let v = y * shrink; v < Math.min(height, (y + 1) * shrink); v++)
        for (let u = x * shrink; u < Math.min(width, (x + 1) * shrink); u++) {
          const i = (v * width + u) * 4;
          const alpha = canvas[i + 3]!;
          r += canvas[i]! * alpha;
          g += canvas[i + 1]! * alpha;
          b += canvas[i + 2]! * alpha;
          a += alpha;
          n++;
        }
      if (!a) continue;
      const o = (y * w + x) * 4;
      out[o] = r / a;
      out[o + 1] = g / a;
      out[o + 2] = b / a;
      out[o + 3] = a / n;
    }
  return out;
}
/** 縮好的大小 */
export const shrunkSize = (width: number, height: number, shrink = 1): [number, number] => [
  Math.ceil(width / Math.max(1, shrink)),
  Math.ceil(height / Math.max(1, shrink)),
];

/** 依選項整理一格的延遲 */
export function frameDelay(ms: number | undefined, o: DecodeOptions = {}): number {
  const { minDelayMs = 10, defaultDelayMs = 100 } = o;
  if (!(ms !== undefined && ms > 0)) return defaultDelayMs;
  return Math.max(minDelayMs, ms);
}
