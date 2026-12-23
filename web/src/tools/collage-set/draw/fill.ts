/** 花俏的填色：全像漸層、混色漸層、流體大理石、皺紙。都從調色盤的顏色算出來 */

import { clamp, fbm, noise2, rng, step } from '@/core/artlib/photo/plate';
import { makeCanvas } from '@/core/image';
import { blend, type Ctx, type Layer, layer, rgb, rgba } from './base';
import { memo } from './treat';

/** 色相轉幾度（留著彩度，亮度拉高） */
function hue(color: string, turn: number, light: number): string {
  const [r, g, b] = rgb(color).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let q = 0;
  if (d) {
    if (max === r) q = ((g - b) / d + 6) % 6;
    else if (max === g) q = (b - r) / d + 2;
    else q = (r - g) / d + 4;
  }
  const sat = d ? clamp(d / (1 - Math.abs(max + min - 1) || 1), 0.55, 1) : 0.62;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => {
    const m = (n + q * 2 + turn / 30 + 12) % 12;
    return Math.round((light - a * Math.max(-1, Math.min(m - 3, 9 - m, 1))) * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** 雷射貼紙的顏色：主色出發繞一圈，中間夾著亮白 */
export function holoFill(ctx: Ctx, w: number, h: number, a: string, b: string, seed: number): void {
  const r = rng(seed);
  const t = 0.35 + r() * 0.9;
  const L = Math.hypot(w, h) / 2;
  const x = Math.cos(t) * L;
  const y = Math.sin(t) * L;
  const g = ctx.createLinearGradient(w / 2 - x, h / 2 - y, w / 2 + x, h / 2 + y);
  const list = [
    hue(a, 0, 0.72),
    hue(a, 55, 0.8),
    '#ffffff',
    hue(b, 0, 0.76),
    hue(a, 150, 0.8),
    hue(a, -60, 0.74),
    '#fbfaff',
    hue(a, 0, 0.78),
    hue(b, 40, 0.8),
  ];
  list.forEach((c, i) => {
    g.addColorStop(i / (list.length - 1), c);
  });
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  /* 一條一條斜斜的反光 */
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < 9; i++) {
    const p = r() * (w + h) - h;
    const q = (0.03 + r() * 0.1) * w;
    ctx.fillStyle = r() < 0.65 ? rgba('#ffffff', 0.55) : rgba(blend(a, '#000000', 0.4), 0.4);
    ctx.beginPath();
    ctx.moveTo(p + h * 0.6, 0);
    ctx.lineTo(p + h * 0.6 + q, 0);
    ctx.lineTo(p + q, h);
    ctx.lineTo(p, h);
    ctx.fill();
  }
  ctx.restore();
}
/** 幾團顏色暈開 */
export function mixFill(
  ctx: Ctx,
  w: number,
  h: number,
  [a, b, c]: readonly [string, string, string],
  seed: number,
): void {
  const r = rng(seed);
  ctx.fillStyle = blend(a, b, 0.4);
  ctx.fillRect(0, 0, w, h);
  const R = Math.max(w, h);
  [c, a, b, c, a, b].forEach((q, i) => {
    const x = w * (((i % 3) + 0.2 + r() * 0.6) / 3);
    const y = h * ((i < 3 ? 0 : 0.5) + r() * 0.5);
    const s = R * (0.34 + r() * 0.26);
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, rgba(q, 0.95));
    g.addColorStop(0.45, rgba(q, 0.55));
    g.addColorStop(1, rgba(q, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** 一點一點算出來的底（最長邊 max px），再放大 */
function pixels(
  w: number,
  h: number,
  k: number,
  max: number,
  at: (x: number, y: number, out: number[]) => void,
): Layer {
  const q = Math.min(k, max / Math.max(w, h));
  const W = Math.max(1, Math.round(w * q));
  const H = Math.max(1, Math.round(h * q));
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d') as Ctx;
  const img = ctx.createImageData(W, H);
  const out = [0, 0, 0];
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i += 4) {
      at((x + 0.5) / q, (y + 0.5) / q, out);
      img.data[i] = out[0]!;
      img.data[i + 1] = out[1]!;
      img.data[i + 2] = out[2]!;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
/** 倒流體顏料：扭來扭去的色帶，交界有細細的白邊 */
export function marbleFill(
  w: number,
  h: number,
  k: number,
  [a, b, c]: readonly [string, string, string],
  amount: number,
  seed: number,
): Layer {
  return memo(`marble|${w}|${h}|${k}|${a}${b}${c}|${amount}|${seed}`, () => {
    const n = noise2(seed);
    const s = (0.45 + (amount / 100) * 1.5) / Math.min(Math.max(w, h), Math.min(w, h) * 2);
    const list = [a, blend(a, c, 0.45), c, '#ffffff', b, blend(b, a, 0.5)].map(rgb);
    return pixels(w, h, k, 1100, (x, y, out) => {
      const u = x * s;
      const v = y * s;
      const p = fbm(n, u + 3.1, v + 7.7, 3);
      const q = fbm(n, u + 1.7 * p + 11.3, v + 1.7 * p + 2.9, 3);
      const t = (n(u * 0.8 + 2.4 * q, v * 0.8 + 2.4 * p) * 1.3 + q * 0.6 + 2) * list.length * 0.75;
      const i = Math.floor(t);
      const f = step(0.42, 0.58, t - i);
      const A = list[i % list.length]!;
      const B = list[(i + 1) % list.length]!;
      /* 交界的亮邊、色帶裡淡淡的深淺 */
      const edge = 1 - Math.min(1, Math.abs(t - i - 0.5) * 16);
      const shade = 0.94 + (t - i) * 0.09;
      for (let j = 0; j < 3; j++) {
        const m = (A[j]! + (B[j]! - A[j]!) * f) * shade;
        out[j] = m + (255 - m) * Math.max(0, edge) * 0.55;
      }
    });
  });
}
/** 揉過又攤平的紙：一塊一塊的斜面，折痕一邊亮一邊暗 */
export function crumpleFill(
  w: number,
  h: number,
  k: number,
  color: string,
  amount: number,
  seed: number,
): Layer {
  return memo(`crumple|${w}|${h}|${k}|${color}|${amount}|${seed}`, () => {
    const r = rng(seed);
    const n = noise2(seed + 1);
    const cell = Math.max(60, Math.min(w, h) * 0.24);
    const cols = Math.ceil(w / cell) + 3;
    const rows = Math.ceil(h / cell) + 3;
    /* 兩層大小不同的折痕，每一塊有自己的斜度 */
    const make = () =>
      Array.from({ length: cols * rows * 4 }, () => [r(), r(), r() - 0.5, r() - 0.5] as const);
    const sets = [make(), make()] as const;
    const base = rgb(color);
    const power = amount / 100;
    const facet = (
      x: number,
      y: number,
      size: number,
      list: ReturnType<typeof make>,
      C: number,
    ) => {
      const i0 = Math.floor(x / size);
      const j0 = Math.floor(y / size);
      let d1 = 9;
      let d2 = 9;
      let tilt = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const p = list[Math.abs((j0 + j + 1) * C + i0 + i + 1) % list.length]!;
          const dx = i0 + i + p[0] - x / size;
          const dy = j0 + j + p[1] - y / size;
          const d = Math.hypot(dx, dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            tilt = p[2] + dx * p[2] * 0.7 + dy * p[3] * 0.9;
          } else if (d < d2) d2 = d;
        }
      const e = d2 - d1;
      return tilt * 0.34 + (e < 0.045 ? (tilt > 0 ? 0.13 : -0.16) * (1 - e / 0.045) : 0);
    };
    return pixels(w, h, k, 1000, (x, y, out) => {
      const wx = x + n(x / 90, y / 90) * 16;
      const wy = y + n(x / 90 + 40, y / 90) * 16;
      const v =
        (facet(wx, wy, cell, sets[0], cols) +
          facet(wx, wy, cell / 2, sets[1], cols * 2) * 0.55 +
          n(x / 3, y / 3) * 0.02) *
        (0.35 + power * 0.9);
      for (let j = 0; j < 3; j++) {
        const m = base[j]!;
        out[j] = v > 0 ? m + (255 - m) * v * 0.75 + v * 26 : m * (1 + v);
      }
    });
  });
}
/** 方格紙：細格，每五格一條粗的 */
export function gridFill(
  ctx: Ctx,
  w: number,
  h: number,
  color: string,
  paper: string,
  amount: number,
  line: number,
): void {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  const s = 12 + ((100 - amount) / 100) * 48;
  ctx.strokeStyle = color;
  for (const big of [false, true]) {
    ctx.globalAlpha = big ? 0.6 : 0.32;
    ctx.lineWidth = Math.max(0.6, line * (big ? 0.6 : 0.34));
    ctx.beginPath();
    for (let i = 0; i * s < Math.max(w, h); i++) {
      if (!(i % 5) !== big) continue;
      const p = i * s;
      if (p < w) {
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
      }
      if (p < h) {
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
/** 在一張透明的畫布上填好（剪在外形裡用） */
export function fillLayer(w: number, h: number, k: number, paint: (c: Ctx) => void): Layer {
  const { canvas, ctx } = layer(w, h, k);
  paint(ctx);
  return canvas;
}
