/**
 * 畫筆：112 × 88 格的畫布。座標照 64 × 64 的一格來寫（0～63，腳底是 59），
 * 上面與左右多留 24 格給武器、翅膀、跳起來的時候用；左右一樣寬，翻面後位置才對。
 */
import { type Mask, maskKit } from '@/core/pixel/masks';
import { blend, ink, lightOf, luma, mixInk } from '@/core/pixel/tones';

export type { Mask };
export { blend, luma };
export const W = 112;
export const H = 88;
export const OX = 24;
export const OY = 24;
/** 左右的中線（座標） */
export const MID = 31.5;
/** 腳底踩在這一列（座標） */
export const GROUND = 59;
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
} = maskKit(W, H, OX, OY);
export const has = (m: Mask, x: number, y: number): boolean =>
  x >= -OX && x < W - OX && y >= -OY && y < H - OY && !!m[(y + OY) * W + x + OX];
/** 這一列以下（含） */
export const below = (m: Mask, y: number): Mask =>
  m.map((v, i) => (v && Math.floor(i / W) - OY >= y ? 1 : 0));
export const above = (m: Mask, y: number): Mask =>
  m.map((v, i) => (v && Math.floor(i / W) - OY < y ? 1 : 0));

/** 一個顏色的五階：描線、深影、影子、原色、亮面 */
export interface Ramp {
  line: string;
  deep: string;
  shade: string;
  base: string;
  light: string;
}
const ramps = new Map<string, Ramp>();
export function ramp(color: string): Ramp {
  let r = ramps.get(color);
  if (!r) {
    const l = luma(color);
    /* 淺色的影子偏灰紫、深色的影子不能糊成一片黑 */
    const cool = l > 0.75 ? '#6d6a9c' : '#2a1746';
    r = {
      line: blend(color, '#140c1c', l > 0.75 ? 0.68 : 0.76),
      deep: blend(color, cool, l > 0.75 ? 0.46 : 0.46),
      shade: blend(color, cool, l > 0.75 ? 0.24 : 0.25),
      base: color,
      light: lightOf(color, l > 0.75 ? 0.6 : 0.36),
    };
    if (ramps.size > 600) ramps.clear();
    ramps.set(color, r);
  }
  return r;
}

export interface PartStyle {
  /** 左下的影子多寬（預設 1；0＝沒有） */
  shade?: number;
  /** 右上的亮邊多寬 */
  light?: number;
  /** 不描線 */
  bare?: boolean;
}

export class Sprite {
  data = new Uint32Array(W * H);
  static of(draw: (s: Sprite) => void): Sprite {
    const s = new Sprite();
    draw(s);
    return s;
  }
  clone(): Sprite {
    const s = new Sprite();
    s.data.set(this.data);
    return s;
  }
  at(x: number, y: number): number {
    return x >= -OX && x < W - OX && y >= -OY && y < H - OY ? this.data[(y + OY) * W + x + OX]! : 0;
  }
  dot(x: number, y: number, color: string): this {
    if (x >= -OX && x < W - OX && y >= -OY && y < H - OY)
      this.data[(y + OY) * W + x + OX] = ink(color);
    return this;
  }
  paint(m: Mask, color: string, alpha = 255): this {
    const c = ink(color);
    for (let i = 0; i < m.length; i++) {
      if (!m[i]) continue;
      if (alpha === 255) this.data[i] = c;
      else {
        const under = this.data[i]!;
        this.data[i] = under >>> 24 ? mixInk(under, c, alpha / 255) : ink(color, alpha);
      }
    }
    return this;
  }
  /** 只畫在已經有顏色的地方 */
  tint(m: Mask, color: string, alpha = 255): this {
    return this.paint(
      m.map((v, i) => (v && this.data[i]! >>> 24 ? 1 : 0)),
      color,
      alpha,
    );
  }
  /** 一個零件：描一圈線、上色、左下的影子、右上的亮邊 */
  part(m: Mask, color: string, { shade = 1, light = 0, bare = false }: PartStyle = {}): this {
    const r = ramp(color);
    if (!bare) this.paint(sub(grow(m), m), r.line);
    this.paint(m, r.base);
    if (shade) this.paint(sub(m, shift(m, shade, -shade)), r.shade);
    if (light) this.paint(sub(m, shift(m, -light, light)), r.light);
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
  /** 疊上去；row 可以讓每一列各自左右移（頭髮、披風的飄動） */
  over(s: Sprite, dx = 0, dy = 0, row?: (y: number) => number): this {
    for (let y = 0; y < H; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= H) continue;
      const k = dx + (row ? Math.round(row(y - OY)) : 0);
      for (let x = 0; x < W; x++) {
        const v = s.data[y * W + x]!;
        const tx = x + k;
        if (!(v >>> 24) || tx < 0 || tx >= W) continue;
        const i = ty * W + tx;
        const under = this.data[i]!;
        this.data[i] = v >>> 24 === 255 || !(under >>> 24) ? v : mixInk(under, v, (v >>> 24) / 255);
      }
    }
    return this;
  }
  mask(): Mask {
    return Uint8Array.from(this.data, (v) => (v >>> 24 ? 1 : 0));
  }
  /** 最外面的一圈換成描邊的顏色 */
  rim(color: string): this {
    const m = this.mask();
    const c = ink(color);
    for (let y = 0, i = 0; y < H; y++)
      for (let x = 0; x < W; x++, i++) {
        if (!m[i]) continue;
        if (
          (x > 0 && !m[i - 1]) ||
          (x < W - 1 && !m[i + 1]) ||
          (y > 0 && !m[i - W]) ||
          (y < H - 1 && !m[i + W])
        )
          this.data[i] = c;
      }
    return this;
  }
  /** 拿掉最外面的一圈描線（亮的不是描線，留著：弓弦、光環） */
  bare(): this {
    const m = this.mask();
    const c = m.slice();
    for (let y = 0, i = 0; y < H; y++)
      for (let x = 0; x < W; x++, i++)
        if (
          m[i] &&
          (this.data[i]! & 255) + ((this.data[i]! >>> 8) & 255) + ((this.data[i]! >>> 16) & 255) <
            330 &&
          ((x > 0 && !m[i - 1]) ||
            (x < W - 1 && !m[i + 1]) ||
            (y > 0 && !m[i - W]) ||
            (y < H - 1 && !m[i + W]))
        )
          c[i] = 0;
    for (let i = 0; i < c.length; i++) if (!c[i]) this.data[i] = 0;
    return this;
  }
  /** 外面再多描幾圈 */
  edge(color: string, width: number): this {
    const base = this.mask();
    let m = base;
    for (let i = 0; i < width; i++) m = grow(m, i % 2 === 1);
    return this.paint(sub(m, base), color);
  }
  flip(): Sprite {
    const s = new Sprite();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) s.data[y * W + W - 1 - x] = this.data[y * W + x]!;
    return s;
  }
  /** 往後躺平（逆時針轉 90 度），腳跟的位置不動、背貼著地 */
  lie(): Sprite {
    const s = new Sprite();
    const m = this.mask();
    let back = W;
    for (let i = 0; i < m.length; i++) if (m[i]) back = Math.min(back, i % W);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = this.data[y * W + x]!;
        if (!(v >>> 24)) continue;
        /* 頭往左倒：上面 → 左邊，左邊（背）→ 下面 */
        const tx = y - OY + OX + 2;
        const ty = GROUND + OY - (x - back);
        if (tx >= 0 && tx < W && ty >= 0 && ty < H) s.data[ty * W + tx] = v;
      }
    return s;
  }
}
/** 4 × 4 的網點：k（0～1）越大越多 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x: number, y: number, k: number): boolean =>
  k * 16 > BAYER[(y & 3) * 4 + (x & 3)]! + 0.5;
export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
