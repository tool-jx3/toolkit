/** 底：布料與紙的質感（可以重複的灰階小圖）、一塊一塊的顏色、磨損 */
import { createRandom } from '@/core/vector/kit';
import type { FabricId } from '../model';
import { Cache, type Ctx, clamp, img, type Layer, layer, lerp, step } from './base';

/** 質感圖一張幾像素、畫的時候一像素是畫面的幾個單位 */
export const TEX = 1024;
export const TEX_UNIT = 0.5;

/** 接得起來的雜訊：cells＝一張裡幾格 */
export function noiseMap(size: number, cells: number, seed: string, octaves = 4): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1;
  let sum = 0;
  let n = cells;
  for (let o = 0; o < octaves && n < size; o++, n *= 2, amp *= 0.5) {
    const r = createRandom(`${seed}-${o}`);
    const g = Float32Array.from({ length: n * n }, () => r.next());
    sum += amp;
    for (let y = 0; y < size; y++) {
      const v = (y / size) * n;
      const y0 = Math.floor(v);
      const fy = v - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const a = (y0 % n) * n;
      const b = ((y0 + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * n;
        const x0 = Math.floor(u);
        const fx = u - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const x1 = (x0 + 1) % n;
        const p = g[a + x0]! + (g[a + x1]! - g[a + x0]!) * sx;
        const q = g[b + x0]! + (g[b + x1]! - g[b + x0]!) * sx;
        out[y * size + x]! += (p + (q - p) * sy) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i]! /= sum;
  return out;
}
/** 線的粗細起伏：沿著線慢慢變 */
const threads = (count: number, seed: string): Float32Array => {
  const r = createRandom(seed);
  return Float32Array.from({ length: count }, () => r.next() ** 1.6 * (r.next() < 0.06 ? 2 : 1));
};

/** 128 是平的；亮的凸起來 */
function heights(kind: FabricId): Float32Array {
  const S = TEX;
  const out = new Float32Array(S * S);
  const r = createRandom(`fabric-${kind}`);
  const fine = Float32Array.from({ length: 4096 }, () => r.signed());
  const grit = (x: number, y: number) => fine[(x * 73 + y * 151 + ((x * y) % 97)) & 4095]!;
  if (kind === 'linen' || kind === 'canvas') {
    const step1 = kind === 'linen' ? 4 : 8;
    const n = S / step1;
    const warp = threads(n, 'warp');
    const weft = threads(n, 'weft');
    const drift = noiseMap(S, 16, 'drift', 3);
    const slub = noiseMap(S, 32, 'slub', 2);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const cx = Math.floor(x / step1);
        const cy = Math.floor(y / step1);
        const fx = ((x % step1) + 0.5) / step1 - 0.5;
        const fy = ((y % step1) + 0.5) / step1 - 0.5;
        const over = (cx + cy) % 2 === 0;
        /* 上面那條線中間亮、兩邊暗 */
        const round = over ? 1 - fy * fy * 3.4 : 1 - fx * fx * 3.4;
        const long = over ? weft[cy]! : warp[cx]!;
        const patch = slub[(Math.floor(y / 3) * S + x) % out.length]! - 0.5;
        /* 每一格的鬆緊不一樣，才不會像紗窗 */
        const loose = 0.35 + (grit(cx, cy) + 1) * 0.65;
        const amount = (kind === 'linen' ? 22 : 34) * loose;
        out[i] =
          (round - 0.72) * amount +
          (long - 0.42) * (kind === 'linen' ? 40 : 28) +
          patch * (over ? 40 : 18) +
          (drift[i]! - 0.5) * 34 +
          grit(x, y) * 7;
      }
  } else if (kind === 'satin' || kind === 'velvet') {
    const folds = noiseMap(S, 4, `${kind}-fold`, 3);
    const nap = noiseMap(S, 64, `${kind}-nap`, 3);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const f = folds[i]!;
        if (kind === 'satin') {
          const twill = ((x + y * 3) % 8 < 4 ? 1 : -1) * 3.4;
          out[i] = Math.sin(f * 17) * 24 + (f - 0.5) * 40 + twill + grit(x, y) * 4;
        } else out[i] = (step(0.3, 0.75, f) - 0.5) * 52 + (nap[i]! - 0.5) * 60 + grit(x, y) * 13;
      }
  } else if (kind === 'rib') {
    const weft = threads(S / 8, 'rib');
    const drift = noiseMap(S, 16, 'rib', 3);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const f = ((y % 8) + 0.5) / 8 - 0.5;
        const c = (x + (Math.floor(y / 8) % 2) * 3) % 6 < 1 ? -14 : 0;
        out[i] =
          (0.62 - f * f * 5) * 34 +
          (weft[y >> 3]! - 0.4) * 22 +
          c +
          (drift[i]! - 0.5) * 40 +
          grit(x, y) * 6;
      }
  } else if (kind === 'plaster') {
    /* 刷子一筆一筆抹過去 */
    const [, ctx] = layer(S, S, true);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    ctx.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = r.range(0, S);
      const y = r.range(0, S);
      const a = r.range(0, Math.PI * 2);
      const len = r.range(80, 330);
      const bend = r.signed() * 1.1;
      const w = r.range(16, 58);
      const hairs = Math.round(w / 1.5);
      const v = r.next() < 0.5 ? 255 : 0;
      for (let q = 0; q < hairs; q++) {
        const o = (q / hairs - 0.5) * w;
        const alpha = r.next() ** 2 * 0.22;
        ctx.strokeStyle = `rgba(${v},${v},${v},${alpha})`;
        ctx.lineWidth = r.range(0.7, 2.4);
        const sx = x - Math.sin(a) * o;
        const sy = y + Math.cos(a) * o;
        const l = len * r.range(0.7, 1);
        for (const dx of [-S, 0, S])
          for (const dy of [-S, 0, S]) {
            if (sx + dx < -len || sx + dx > S + len || sy + dy < -len || sy + dy > S + len)
              continue;
            ctx.beginPath();
            ctx.moveTo(sx + dx, sy + dy);
            ctx.quadraticCurveTo(
              sx + dx + Math.cos(a) * l * 0.5,
              sy + dy + Math.sin(a) * l * 0.5,
              sx + dx + Math.cos(a + bend) * l,
              sy + dy + Math.sin(a + bend) * l,
            );
            ctx.stroke();
          }
      }
    }
    const d = ctx.getImageData(0, 0, S, S).data;
    const big = noiseMap(S, 8, 'plaster', 4);
    for (let i = 0; i < out.length; i++)
      out[i] = (d[i * 4]! - 128) * 0.62 + (big[i]! - 0.5) * 62 + grit(i % S, (i / S) | 0) * 6;
  } else if (kind === 'paper') {
    const big = noiseMap(S, 8, 'paper', 6);
    const pulp = noiseMap(S, 128, 'pulp', 3);
    for (let i = 0; i < out.length; i++)
      out[i] = (big[i]! - 0.5) * 74 + (pulp[i]! - 0.5) * 34 + grit(i % S, (i / S) | 0) * 8;
    /* 斑點與纖維 */
    for (let q = 0; q < 900; q++) {
      let x = r.range(0, S);
      let y = r.range(0, S);
      let a = r.range(0, 7);
      const n = q % 3 ? 1 : r.int(8, 34);
      const v = q % 3 ? -r.range(12, 60) : r.signed() * 22;
      for (let t = 0; t < n; t++) {
        const i = ((((y | 0) % S) + S) % S) * S + ((((x | 0) % S) + S) % S);
        out[i]! += v;
        a += r.signed() * 0.3;
        x += Math.cos(a);
        y += Math.sin(a);
      }
    }
  }
  return out;
}
const cache = new Cache<{ shade: Layer; wear: Layer }>(4);
/** shade：灰階（疊上去用 overlay）；wear：磨損（透明度＝磨掉多少） */
export function texture(kind: FabricId): { shade: Layer; wear: Layer } {
  return cache.get(kind, () => {
    const h = heights(kind);
    const [shade, sc] = layer(TEX, TEX);
    const [wear, wc] = layer(TEX, TEX);
    const a = sc.createImageData(TEX, TEX);
    const b = wc.createImageData(TEX, TEX);
    const patch = noiseMap(TEX, 8, 'wear', 5);
    const speck = noiseMap(TEX, 256, 'speck', 1);
    for (let i = 0; i < h.length; i++) {
      const v = clamp(128 + h[i]!, 0, 255);
      a.data[i * 4] = a.data[i * 4 + 1] = a.data[i * 4 + 2] = v;
      a.data[i * 4 + 3] = 255;
      /* 凸起來的地方、斑駁的地方先掉色 */
      const w =
        step(0.42, 0.68, patch[i]!) * 0.75 + step(118, 178, v) * 0.45 + (speck[i]! - 0.5) * 0.5;
      b.data[i * 4 + 3] = clamp(w) * 255;
    }
    sc.putImageData(a, 0, 0);
    wc.putImageData(b, 0, 0);
    return { shade, wear };
  });
}
/** 重複鋪滿。sx、sy＝一像素畫成幾像素 */
export function tileFill(ctx: Ctx, c: Layer, sx: number, sy: number, x = 0, y = 0): void {
  const p = ctx.createPattern(img(c), 'repeat');
  if (!p) return;
  p.setTransform(new DOMMatrix([sx, 0, 0, sy, x, y]));
  ctx.fillStyle = p;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
/** 一塊一塊的顏色：小張的雜訊放大，aspect 不同也不會拉長 */
export function clouds(w: number, h: number, seed: number, color: string): Layer {
  const n = 128;
  const map = noiseMap(n, 4, `cloud-${seed}`, 4);
  const cw = Math.max(8, Math.round((w / Math.min(w, h)) * 62));
  const ch = Math.max(8, Math.round((h / Math.min(w, h)) * 62));
  const [c, ctx] = layer(cw, ch);
  const d = ctx.createImageData(cw, ch);
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      d.data[i] = r;
      d.data[i + 1] = g;
      d.data[i + 2] = b;
      d.data[i + 3] = step(0.32, 0.68, map[(y % n) * n + (x % n)]!) * 255;
    }
  ctx.putImageData(d, 0, 0);
  return c;
}
export { lerp };
