/**
 * 流光：會一直流動的底（玻璃條、絲綢、極光、雲霧、水光、色團）。每個像素自己算，時間繞一圈回到原點，所以一定接得起來。
 * 純計算，寫進 RGBA 陣列；先畫小張再放大。
 */
import { clamp01 } from './rules';

const TAU = Math.PI * 2;
export const FLOW_IDS = ['glass', 'silk', 'aurora', 'mist', 'water', 'blobs'] as const;
export type FlowId = (typeof FLOW_IDS)[number];

export interface FlowLook {
  id: FlowId;
  /** 暗、中、亮三個顏色（#rrggbb） */
  colors: readonly [string, string, string];
  /** 細密的程度 1～24（玻璃條時是幾條） */
  cells: number;
  /** 亮線的強度 0～1 */
  shine: number;
  seed: number;
}

/** 先畫的小張最多幾點：越柔的越小張就夠 */
export const FLOW_PIXELS: Record<FlowId, number> = {
  glass: 130_000,
  silk: 90_000,
  aurora: 60_000,
  mist: 36_000,
  water: 90_000,
  blobs: 30_000,
};
const STOPS = 512;
/** 三個顏色排成一條漸層 */
export function ramp(colors: readonly [string, string, string]): Uint8ClampedArray {
  const rgb = colors.map((c) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)));
  const out = new Uint8ClampedArray(STOPS * 3);
  for (let i = 0; i < STOPS; i++) {
    const v = (i / (STOPS - 1)) * 2;
    const a = rgb[v < 1 ? 0 : 1]!;
    const b = rgb[v < 1 ? 1 : 2]!;
    const f = v < 1 ? v : v - 1;
    const k = f * f * (3 - 2 * f);
    for (let j = 0; j < 3; j++) out[i * 3 + j] = a[j]! + (b[j]! - a[j]!) * k;
  }
  return out;
}
/** phase：流動了幾圈（整數時和 0 一模一樣）；w、h 是小張的大小，aspect 是真正的寬 ÷ 高 */
export function paintFlow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  aspect: number,
  look: FlowLook,
  phase: number,
): void {
  const lut = ramp(look.colors);
  const a = phase * TAU;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const o = (look.seed % 97) * 0.37;
  const n = look.cells;
  const k = 0.5 + n / 8;
  const { id, shine } = look;
  /* 慢慢轉的一片高低起伏，大約 −1～1 */
  const field = (x: number, y: number): number =>
    (Math.sin(2.1 * x + 1.3 * y + o + 1.1 * s) +
      Math.sin(-1.4 * x + 2.6 * y + o * 2 + 1.3 * c + 0.9 * Math.sin(1.7 * x + s)) +
      Math.sin(3.3 * x + 0.8 * y - o + 0.8 * c - 0.7 * s)) /
    3;
  const line = (v: number, sharp: number): number => {
    const r = 1 - Math.abs(Math.sin(v));
    return r <= 0 ? 0 : r ** sharp;
  };
  let at = 0;
  for (let j = 0; j < h; j++) {
    const y = j / h;
    for (let i = 0; i < w; i++) {
      const x = i / w;
      let v: number;
      let glow = 0;
      let dim = 1;
      switch (id) {
        case 'glass': {
          /* 每一條玻璃看到的是後面往上下錯開、左右壓扁的光；邊緣像凸透鏡一樣彎得比較多 */
          const u = x * n;
          const col = Math.min(n - 1, Math.floor(u));
          const f = (u - col - 0.5) * 2;
          const bend = f * (0.12 + 0.2 * f * f);
          const px = ((col + 0.5 + bend) / n) * aspect * 1.25;
          const py = y * 1.25 + 0.3 * Math.sin(px * 1.5 + a + o) + bend * 0.12;
          const g = field(px * 1.1, py);
          v = clamp01(0.44 + 0.78 * g);
          /* 兩三道很細的亮線，照著光的起伏走，只在亮的地方看得到 */
          const wave = g * 3.6 + py * 1.1 + o;
          glow = (line(wave, 42) + 0.45 * line(wave + 0.42, 26)) * (0.12 + 0.88 * v * v);
          dim = (1 - 0.42 * f ** 6) * (0.9 + 0.1 * f);
          break;
        }
        case 'silk': {
          const px = x * aspect * k * 0.7;
          const py = y * k;
          const g = field(px + 0.6 * field(py, px), py * 1.4);
          v = 0.5 + 0.5 * Math.sin(g * 5 + px * 0.8);
          glow = line(g * 5 + px * 0.8 + 0.9, 12) * 0.8;
          break;
        }
        case 'aurora': {
          const px = x * aspect * k;
          const edge = 0.34 + 0.16 * field(px * 0.8, 0.4) + 0.06 * Math.sin(px * 2 + a);
          const d = y - edge;
          const rays = 0.62 + 0.38 * Math.sin(px * 7 + 2 * field(px * 2, 1.7) + s * 1.5);
          v = d < 0 ? Math.exp(-((d / 0.05) ** 2)) : Math.exp(-d * 3.4) * rays;
          glow = Math.exp(-((d / 0.03) ** 2)) * 0.5;
          break;
        }
        case 'mist': {
          const px = x * aspect * k * 0.8;
          const py = y * k * 0.8;
          const wx = px + 0.9 * field(py * 1.3 + 3, px);
          const wy = py + 0.9 * field(px, py * 1.2 + 5);
          v =
            0.48 +
            0.34 * field(wx * 1.3, wy * 1.3) +
            0.2 * field(wx * 3.1 + 2, wy * 3.1) +
            0.1 * field(wx * 6.3, wy * 6.3 + 4);
          break;
        }
        case 'water': {
          /* 水底的光網：兩層亮線交錯 */
          const px = x * aspect * k * 1.6;
          const py = y * k * 1.6;
          const wx = px + 0.55 * Math.sin(py * 1.6 + s + o) + 0.3 * Math.sin(py * 3.1 - c);
          const wy = py + 0.55 * Math.sin(px * 1.4 + c - o) + 0.3 * Math.sin(px * 2.9 + s);
          const net =
            line(wx * 1.5 + Math.sin(wy) * 0.8, 5) + line(wy * 1.5 + Math.sin(wx) * 0.8, 5);
          v = 0.18 + 0.4 * net + 0.12 * field(px * 0.5, py * 0.5);
          glow = clamp01(net - 0.9) * 0.9;
          break;
        }
        case 'blobs': {
          const px = (x - 0.5) * aspect;
          const py = y - 0.5;
          v = 0;
          const count = 3 + Math.round(n / 4);
          for (let b = 0; b < count; b++) {
            const q = b * 2.4 + o;
            const bx = Math.sin(q * 1.7 + (b % 2 ? s : c) * 0.8) * 0.5 * aspect;
            const by = Math.cos(q * 2.3 + (b % 2 ? c : s) * 0.8) * 0.5;
            const r = 0.24 + 0.12 * Math.sin(q * 5);
            v += Math.exp(-((px - bx) ** 2 + (py - by) ** 2) / (r * r)) * (b % 3 ? 0.8 : 0.45);
          }
          break;
        }
      }
      const t = Math.round(clamp01(v) * (STOPS - 1)) * 3;
      const g = glow * shine * 235;
      data[at] = (lut[t]! + g) * dim;
      data[at + 1] = (lut[t + 1]! + g) * dim;
      data[at + 2] = (lut[t + 2]! + g) * dim;
      data[at + 3] = 255;
      at += 4;
    }
  }
}
