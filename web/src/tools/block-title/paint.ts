/** 幫一個字上色：正面一張、四個側面各一條，全部畫在同一張小圖（一格一個像素）。 */
import type { LayerDoc } from './doc';
import { FINISH } from './finish';
import type { Picture } from './glyphs';
import type { Cells } from './letters';
import { TEXTURES } from './textures';

export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** 自己的圖當材質：一格一個像素，重複鋪滿 */
export interface Tile {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}
export interface Skin {
  w: number;
  h: number;
  data: Uint8ClampedArray<ArrayBuffer>;
  /** 每一格方塊是幾個像素 */
  t: number;
  /** 側面往裡面幾個像素 */
  deep: number;
  /** 各區左上角的位置 */
  front: [number, number];
  /** 上、下（橫的邊）與左、右（直的邊） */
  sides: Record<Side, [number, number]>;
}
export type Side = 'top' | 'bottom' | 'left' | 'right';
export const SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right'];

/** 色相、鮮豔、亮度、對比 */
function grade(l: LayerDoc): (c: Rgb) => Rgb {
  if (!l.hue && l.sat === 100 && l.bright === 100 && l.contrast === 100) return (c) => c;
  const a = (l.hue * Math.PI) / 180;
  const [cos, sin, s] = [Math.cos(a), Math.sin(a), l.sat / 100];
  const k = l.contrast / 100;
  const b = l.bright / 100;
  return ([r, g, v]) => {
    /* YIQ 轉色相 */
    const y = 0.299 * r + 0.587 * g + 0.114 * v;
    const i = 0.596 * r - 0.274 * g - 0.322 * v;
    const q = 0.211 * r - 0.523 * g + 0.312 * v;
    const I = (i * cos - q * sin) * s;
    const Q = (i * sin + q * cos) * s;
    const out: Rgb = [
      y + 0.956 * I + 0.621 * Q,
      y - 0.272 * I - 0.647 * Q,
      y - 1.106 * I + 1.703 * Q,
    ];
    return out.map((c) => ((c - 128) * k + 128) * b) as Rgb;
  };
}

/** 一格方塊切成幾個像素：字高大約 40 個像素 */
export const texelsOf = (rows: number): number => Math.max(1, Math.min(8, Math.round(40 / rows)));

export function paintSkin(
  l: LayerDoc,
  g: Cells | Picture,
  /** 這個字從整排的第幾個像素開始 */
  offset: number,
  /** 側面往裡面幾格 */
  depthCells: number,
  tile: Tile | null = null,
  glyphSeed = 0,
): Skin {
  const t = texelsOf(g.h);
  const [w, h] = [g.w * t, g.h * t];
  const deep = Math.max(1, Math.min(96, Math.round(depthCells * t)));
  const W = Math.max(w, h) + 2;
  const H = h + 2 + SIDES.length * (deep + 2);
  const data = new Uint8ClampedArray(W * H * 4);
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < g.w && y < g.h && !!g.cells[y * g.w + x];
  const own = l.own && 'colors' in g ? g.colors : null;
  const def = TEXTURES[l.tex];
  const [light, base, dark, accent] = l.colors.map(rgb) as [Rgb, Rgb, Rgb, Rgb];
  const tune = grade(l);
  const ramp = (v: number): Rgb => {
    if (v >= 2.6) {
      /* 點綴的顏色也有一點深淺 */
      const k = v - 3;
      return k < 0 ? mix(accent, dark, -k) : mix(accent, light, k * 0.6);
    }
    return v < 1 ? mix(dark, base, Math.max(0, v)) : mix(base, light, Math.min(1, v - 1));
  };
  const color = (x: number, y: number): Rgb => {
    if (l.tex === 'image' && tile) {
      const u = ((x % tile.w) + tile.w) % tile.w;
      const v = ((y % tile.h) + tile.h) % tile.h;
      const i = (v * tile.w + u) * 4;
      const a = (tile.data[i + 3] as number) / 255;
      return mix(
        base,
        [tile.data[i] as number, tile.data[i + 1] as number, tile.data[i + 2] as number],
        a,
      );
    }
    return ramp(def.shade(x, y, h, l.seed));
  };
  const put = (x: number, y: number, c: Rgb) => {
    const i = (y * W + x) * 4;
    data[i] = c[0];
    data[i + 1] = c[1];
    data[i + 2] = c[2];
    data[i + 3] = 255;
  };

  /* 正面：每一格先算離四個方向的邊多遠 */
  const run = (dx: number, dy: number) => {
    const d = new Uint8Array(g.w * g.h);
    for (let i = 0; i < d.length; i++) {
      const at = dx + dy > 0 ? d.length - 1 - i : i;
      const [x, y] = [at % g.w, Math.floor(at / g.w)];
      if (g.cells[at] && solid(x + dx, y + dy)) d[at] = (d[at + dy * g.w + dx] as number) + 1;
    }
    return d;
  };
  const [up, down, left, right] = [run(0, -1), run(0, 1), run(-1, 0), run(1, 0)];
  const finish = l.finish.filter((f) => f.power > 0);
  const tints = finish.map((f) => rgb(f.color));
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++) {
      /* 外面多畫一圈，邊緣才不會透出底色 */
      const px = Math.max(0, Math.min(w - 1, x));
      const py = Math.max(0, Math.min(h - 1, y));
      const [cx, cy] = [Math.floor(px / t), Math.floor(py / t)];
      const at = cy * g.w + cx;
      let c = own ? rgb(own[at] as string) : color(px + offset, py);
      if (finish.length && g.cells[at]) {
        const [u, v] = [px - cx * t, py - cy * t];
        const spot = {
          x: px + offset,
          y: py,
          u: px,
          h,
          up: (up[at] as number) * t + v,
          down: (down[at] as number) * t + t - 1 - v,
          left: (left[at] as number) * t + u,
          right: (right[at] as number) * t + t - 1 - u,
          seed: l.seed + glyphSeed,
          size: 1,
        };
        finish.forEach((f, i) => {
          spot.size = f.size;
          const k = (FINISH[f.kind].at(spot) * f.power) / 100;
          if (k) c = mix(c, k > 0 ? (tints[i] as Rgb) : [0, 0, 0], Math.min(1, Math.abs(k)));
        });
      }
      put(x + 1, y + 1, tune(c));
    }

  /* 側面：花紋沿著邊往裡面走；可以換成單色，或往後面淡進描邊的顏色 */
  const sides = {} as Record<Side, [number, number]>;
  const flat = rgb(l.sideColor);
  const back = rgb(l.outlineColor);
  const tone = 1 - l.shade / 100;
  SIDES.forEach((side, k) => {
    const y0 = h + 2 + k * (deep + 2);
    sides[side] = [1, y0 + 1];
    const long = side === 'top' || side === 'bottom' ? w : h;
    const lum = sideTone(l, side);
    /* 暗的地方帶一點描邊的顏色，白色的側面才不會變成死灰 */
    const tint = (1 - lum) * 0.5;
    for (let d = -1; d <= deep; d++)
      for (let a = -1; a <= long; a++) {
        const p = Math.max(0, Math.min(long - 1, a));
        const q = Math.max(0, Math.min(deep - 1, d));
        let c: Rgb;
        if (l.side === 'color') c = flat;
        else if (side === 'top') c = color(p + offset, -1 - q);
        else if (side === 'bottom') c = color(p + offset, h + q);
        else c = color((side === 'left' ? -1 - q : w + q) + offset, p);
        c = tune(c);
        c = [0, 1, 2].map(
          (i) => (c[i] as number) * lum + (back[i] as number) * tint,
        ) as unknown as Rgb;
        if (l.side === 'fade') {
          const f = Math.round(((q + 0.5) / deep) * 8) / 8;
          c = mix(c, back, Math.min(1, f * (1.15 - tone * 0.2)));
        }
        put(a + 1, y0 + d + 1, c);
      }
  });
  return { w: W, h: H, data, t, deep, front: [1, 1], sides };
}
/** 側面剩幾成亮度；shade 是 0 全亮、60 是一般、100 很暗。圖示、圖片用自己的顏色時也照這個變暗 */
export const sideTone = (l: Pick<LayerDoc, 'shade'>, side: Side): number =>
  ({ top: 0.86, left: 0.62, right: 0.62, bottom: 0.4 })[side] ** ((l.shade / 60) ** 1.2);
