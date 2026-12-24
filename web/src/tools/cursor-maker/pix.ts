/**
 * 小小的像素畫布：形狀先變成 0／1 的遮罩（取每個點的中心，沒有半透明的邊），再上色、描線、加影子。
 * 不用 canvas，所以在測試與任何瀏覽器都畫出一模一樣的點。
 */
import { type Mask, maskKit } from '@/core/pixel/masks';

export const N = 64;
const SIZE = N * N;

export type { Mask };
/** 顏色是 0xAABBGGRR（和 ImageData 的位元組順序相同） */
export type Ink = number;

const inkCache = new Map<string, Ink>();
export function ink(hex: string, alpha = 255): Ink {
  const key = alpha === 255 ? hex : `${hex}/${alpha}`;
  const hit = inkCache.get(key);
  if (hit !== undefined) return hit;
  const n = Number.parseInt(hex.slice(1), 16) || 0;
  const v = ((alpha << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  if (inkCache.size > 4000) inkCache.clear();
  inkCache.set(key, v);
  return v;
}
const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
export function blend(a: string, b: string, k: number): string {
  const x = Number.parseInt(a.slice(1), 16) || 0;
  const y = Number.parseInt(b.slice(1), 16) || 0;
  const at = (s: number) => {
    const u = (x >> s) & 255;
    return hex2(u + (((y >> s) & 255) - u) * k);
  };
  return `#${at(16)}${at(8)}${at(0)}`;
}
export const luma = (h: string): number => {
  const n = Number.parseInt(h.slice(1), 16) || 0;
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
};
/** 影子往藍紫偏、亮面往暖白偏；很暗的顏色影子看不出來，改成把亮面加強 */
export const shadeOf = (h: string, k = 0.26): string => blend(h, '#2b1f4d', k);
export const lightOf = (h: string, k = 0.34): string =>
  blend(h, '#fff6ea', luma(h) < 0.2 ? k * 0.6 : k);
export const lineOf = (h: string): string => blend(h, '#17101f', 0.72);

/* ---------- 遮罩（和像素圖示共用） ---------- */
export const {
  empty,
  from,
  or,
  and,
  sub,
  shift,
  grow,
  flipX,
  rect,
  ell,
  limb,
  line,
  chain,
  poly,
  blob,
  stamp,
} = maskKit(N);

/* ---------- 畫布 ---------- */
export interface PartStyle {
  /** 描線的顏色；空字串＝不描 */
  line?: string;
  /** 右下的影子多寬（0＝沒有） */
  shade?: number;
  /** 左上的亮邊 */
  light?: number;
  shadeColor?: string;
  lightColor?: string;
}

export class Pix {
  data = new Uint32Array(SIZE);
  clone(): Pix {
    const p = new Pix();
    p.data.set(this.data);
    return p;
  }
  dot(x: number, y: number, color: string): void {
    if (x >= 0 && x < N && y >= 0 && y < N) this.data[y * N + x] = ink(color);
  }
  paint(m: Mask, color: string, alpha = 255): this {
    const c = ink(color);
    if (alpha === 255) for (let i = 0; i < SIZE; i++) if (m[i]) this.data[i] = c;
    if (alpha < 255)
      for (let i = 0; i < SIZE; i++) {
        if (!m[i]) continue;
        const under = this.data[i]!;
        this.data[i] = under >>> 24 ? mixInk(under, c, alpha / 255) : ink(color, alpha);
      }
    return this;
  }
  /** 一個零件：先描一圈線，再上色、影子、亮邊 */
  part(m: Mask, color: string, { line: edge = lineOf(color), ...o }: PartStyle = {}): this {
    if (edge) this.paint(sub(grow(m), m), edge);
    this.paint(m, color);
    const s = o.shade ?? 1;
    if (s) this.paint(sub(m, shift(m, -s, -s)), o.shadeColor ?? shadeOf(color));
    if (o.light) {
      const inner = and(m, shift(m, 1, 1));
      this.paint(sub(inner, shift(inner, o.light, o.light)), o.lightColor ?? lightOf(color));
    }
    return this;
  }
  /** 用字母畫的小圖；空白與「.」是透明 */
  sprite(x: number, y: number, rows: readonly string[], colors: Record<string, string>): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[i]!];
        if (c) this.dot(x + i, y + j, c);
      }
    });
    return this;
  }
  over(p: Pix, dx = 0, dy = 0): this {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = p.data[y * N + x]!;
        const a = v >>> 24;
        const tx = x + dx;
        const ty = y + dy;
        if (!a || tx < 0 || tx >= N || ty < 0 || ty >= N) continue;
        const i = ty * N + tx;
        const under = this.data[i]!;
        this.data[i] = a === 255 || !(under >>> 24) ? v : mixInk(under, v, a / 255);
      }
    return this;
  }
  mask(): Mask {
    const m = empty();
    for (let i = 0; i < SIZE; i++) if (this.data[i]! >>> 24) m[i] = 1;
    return m;
  }
  /** 整張外面描一圈 */
  edge(color: string, width: number): this {
    let m = this.mask();
    const base = m;
    for (let i = 0; i < width; i++) m = grow(m, i % 2 === 1);
    return this.paint(sub(m, base), color);
  }
  flip(axis: number): Pix {
    const p = new Pix();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const s = Math.round(2 * axis - x);
        if (s >= 0 && s < N) p.data[y * N + x] = this.data[y * N + s]!;
      }
    return p;
  }
}
function mixInk(a: Ink, b: Ink, k: number): Ink {
  const at = (s: number) => {
    const u = (a >>> s) & 255;
    return Math.round(u + (((b >>> s) & 255) - u) * k) << s;
  };
  return ((Math.max(a >>> 24, b >>> 24) << 24) | at(16) | at(8) | at(0)) >>> 0;
}
