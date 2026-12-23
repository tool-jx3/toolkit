/** 畫元素共用的東西：畫布、顏色、外形 */

import { rng } from '@/core/artlib/photo/plate';
import { makeCanvas } from '@/core/image';
import type { Mask } from '../model';

export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];
export type Layer = HTMLCanvasElement | OffscreenCanvas;

/** 一張透明的畫布，座標已經乘好倍率 */
export function layer(w: number, h: number, k: number): { canvas: Layer; ctx: Ctx } {
  const canvas = makeCanvas(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k)));
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  ctx.scale(k, k);
  return { canvas, ctx };
}
export const rgb = (c: string): [number, number, number] => {
  const n = Number.parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgba = (c: string, a: number): string => {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};
export const lum = (c: string): number => {
  const [r, g, b] = rgb(c);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
export const blend = (a: string, b: string, t: number): string => {
  const p = rgb(a);
  const q = rgb(b);
  return `#${p
    .map((v, i) =>
      Math.round(v + (q[i]! - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

/** 灰塵一樣的雜點（一張 512 × 512 的磚，黑白各半）；疊在圖形上做顆粒感 */
let speck: Layer | null = null;
export function speckle(): Layer {
  if (speck) return speck;
  const n = 512;
  const c = makeCanvas(n, n);
  const ctx = c.getContext('2d') as Ctx;
  const img = ctx.createImageData(n, n);
  const r = rng(77);
  for (let i = 0; i < n * n; i++) {
    const v = r();
    const on = v < 0.5 ? 0 : 255;
    img.data[i * 4] = on;
    img.data[i * 4 + 1] = on;
    img.data[i * 4 + 2] = on;
    const q = Math.abs(v - 0.5) * 2;
    img.data[i * 4 + 3] = q * q * q * 255;
  }
  ctx.putImageData(img, 0, 0);
  speck = c;
  return c;
}
/** 在畫好的東西上撒顆粒（只撒在有東西的地方） */
export function grainOver(ctx: Ctx, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = Math.min(1, amount);
  ctx.fillStyle = ctx.createPattern(speckle() as CanvasImageSource, 'repeat')!;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ---------- 外形 ---------- */

const arcPts = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  n: number,
): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });
/** 把折線切成差不多一樣長的小段，每一點依照雜訊往外推 */
function rough(pts: readonly Pt[], step: number, amp: number, seed: number): Pt[] {
  const r = rng(seed);
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[(i + 1) % pts.length]!;
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(d / step));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const e = (r() - 0.5) * amp;
      out.push([
        x1 + (x2 - x1) * t - ((y2 - y1) / d) * e,
        y1 + (y2 - y1) * t + ((x2 - x1) / d) * e,
      ]);
    }
  }
  return out;
}
/** 外形的點（順時針，框是 0,0～w,h） */
export function maskPts(mask: Mask, w: number, h: number, seed = 1): Pt[] {
  const m = Math.min(w, h);
  switch (mask) {
    case 'round': {
      const r = m * 0.09;
      return [
        ...arcPts(r, r, r, r, 180, 270, 8),
        ...arcPts(w - r, r, r, r, 270, 360, 8),
        ...arcPts(w - r, h - r, r, r, 0, 90, 8),
        ...arcPts(r, h - r, r, r, 90, 180, 8),
      ];
    }
    case 'circle':
      return arcPts(w / 2, h / 2, w / 2, h / 2, -90, 270, 96).slice(0, -1);
    case 'half':
      return arcPts(w / 2, h, w / 2, h, 180, 360, 72);
    case 'bowl':
      return arcPts(w / 2, 0, w / 2, h, 0, 180, 72);
    case 'diamond':
      return [
        [w / 2, 0],
        [w, h / 2],
        [w / 2, h],
        [0, h / 2],
      ];
    case 'hex': {
      const q = Math.min(w * 0.24, h * 0.3);
      return [
        [q, 0],
        [w - q, 0],
        [w, h / 2],
        [w - q, h],
        [q, h],
        [0, h / 2],
      ];
    }
    case 'arch': {
      const r = Math.min(w / 2, h);
      return [...arcPts(w / 2, r, w / 2, r, 180, 360, 48), [w, h], [0, h]];
    }
    case 'gothic': {
      const top = Math.min(h * 0.45, w * 0.86);
      const side = (from: number, to: number): Pt[] =>
        Array.from({ length: 21 }, (_, i) => {
          const t = i / 20;
          const a = t * (Math.PI / 2);
          return [
            from + (to - from) * (1 - Math.cos(a)) ** 0.9,
            top * (1 - Math.sin(a) ** 0.9),
          ] as const;
        });
      return [...side(0, w / 2), ...side(w, w / 2).reverse(), [w, h], [0, h]];
    }
    case 'slant': {
      const s = Math.min(w * 0.3, h * 0.22);
      return [
        [s, 0],
        [w, 0],
        [w - s, h],
        [0, h],
      ];
    }
    case 'trap': {
      const s = h * 0.09;
      return [
        [0, 0],
        [w, s],
        [w, h - s],
        [0, h],
      ];
    }
    case 'tri':
      return [
        [w / 2, 0],
        [w, h],
        [0, h],
      ];
    case 'notch': {
      const q = m * 0.12;
      return [
        [q, 0],
        [w, 0],
        [w, h - q],
        [w - q, h],
        [0, h],
        [0, q],
      ];
    }
    case 'torn': {
      const p = m * 0.02;
      return rough(
        [
          [p, p * 2],
          [w - p * 2, p],
          [w - p, h - p * 2],
          [p * 2, h - p],
        ],
        Math.max(5, m * 0.012),
        m * 0.026,
        seed,
      );
    }
    case 'brush': {
      /* 上下平、兩端是刷毛的長短 */
      const r = rng(seed);
      const n = 26;
      const end = Array.from(
        { length: n + 1 },
        (_, i) => (r() ** 1.6 * 0.12 + (i % 2 ? 0.02 : 0)) * Math.min(w, h * 3),
      );
      const other = Array.from({ length: n + 1 }, () => r() ** 1.3 * 0.18 * Math.min(w, h * 3));
      return [
        ...rough(
          [
            [end[0]!, h * 0.03],
            [w - other[0]!, 0],
          ],
          m * 0.08,
          m * 0.03,
          seed + 1,
        ).slice(0, -1),
        ...other.map((o, i): Pt => [w - o, (h * i) / n]),
        ...end.map((o, i): Pt => [o, h - (h * i) / n]),
      ];
    }
    case 'heart': {
      /* 上面兩個圓、下面收成尖的；剛好填滿框 */
      const raw = Array.from({ length: 90 }, (_, i): Pt => {
        const t = (i / 90) * Math.PI * 2;
        const s = Math.sin(t);
        return [
          16 * s ** 3,
          -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
        ];
      });
      return raw.map(([x, y]): Pt => [((x + 16) / 32) * w, ((y + 11.93) / 28.93) * h]);
    }
    case 'star': {
      /* 圓角的五角星 */
      return Array.from({ length: 100 }, (_, i): Pt => {
        const t = (i / 100) * Math.PI * 2;
        const v = Math.abs((((i / 100) * 5) % 1) - 0.5) * 2;
        const q = 0.5 + 0.5 * v ** 1.25;
        return [w / 2 + Math.sin(t) * q * w * 0.52, h * 0.53 - Math.cos(t) * q * h * 0.53];
      });
    }
    case 'burst': {
      const r = rng(seed);
      const n = 14;
      return Array.from({ length: n * 2 }, (_, i): Pt => {
        const t = ((i + (r() - 0.5) * 0.5) / n) * Math.PI;
        const q = i % 2 ? 0.62 + r() * 0.1 : 0.86 + r() * 0.14;
        return [w / 2 + (Math.sin(t) * q * w) / 2, h / 2 - (Math.cos(t) * q * h) / 2];
      });
    }
    case 'blob': {
      const r = rng(seed);
      const f = [2, 3, 5].map((n) => [n, r() * 6.3, (0.05 + r() * 0.09) / (n / 3)] as const);
      return Array.from({ length: 96 }, (_, i): Pt => {
        const t = (i / 96) * Math.PI * 2;
        let q = 0.8;
        for (const [n, p, s] of f) q += Math.sin(t * n + p) * s;
        q = Math.min(1, q);
        return [w / 2 + (Math.sin(t) * q * w) / 2, h / 2 - (Math.cos(t) * q * h) / 2];
      });
    }
    case 'wavy': {
      /* 上下是波浪，兩邊直的（收據、紙條） */
      const n = Math.max(3, Math.round(w / Math.max(16, m * 0.09)));
      const s = Math.min(h * 0.12, (w / n) * 0.3);
      const top = Array.from({ length: n * 8 + 1 }, (_, i): Pt => {
        const t = i / (n * 8);
        return [t * w, s * (1 - Math.cos(t * n * Math.PI * 2)) * 0.5];
      });
      return [...top, ...top.map(([x, y]): Pt => [w - x, h - y])];
    }
    case 'scallop': {
      /* 圓圓的花邊 */
      const rx = w / 2;
      const ry = h / 2;
      const n = 16;
      return Array.from({ length: n * 8 }, (_, i): Pt => {
        const t = (i / (n * 8)) * Math.PI * 2;
        const q = 0.9 + 0.1 * Math.abs(Math.sin((t * n) / 2)) ** 0.7;
        return [rx + Math.sin(t) * q * rx, ry - Math.cos(t) * q * ry];
      });
    }
    case 'stub': {
      /* 票券：圓角，左右各咬掉一口 */
      const r = m * 0.05;
      const bite = m * 0.075;
      const y = h * 0.72;
      return [
        ...arcPts(r, r, r, r, 180, 270, 6),
        ...arcPts(w - r, r, r, r, 270, 360, 6),
        ...arcPts(w, y, bite, bite, 270, 90, 14),
        ...arcPts(w - r, h - r, r, r, 0, 90, 6),
        ...arcPts(r, h - r, r, r, 90, 180, 6),
        ...arcPts(0, y, bite, bite, 90, -90, 14),
      ];
    }
    default:
      return [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];
  }
}
export function toPath(pts: readonly Pt[], closed = true): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => {
    if (i) p.lineTo(x, y);
    else p.moveTo(x, y);
  });
  if (closed) p.closePath();
  return p;
}
export const maskPath = (mask: Mask, w: number, h: number, seed = 1): Path2D =>
  toPath(maskPts(mask, w, h, seed));
/** 縮進 d 的同一個外形 */
export function insetPath(mask: Mask, w: number, h: number, d: number, seed = 1): Path2D {
  const p = new Path2D();
  p.addPath(maskPath(mask, Math.max(1, w - d * 2), Math.max(1, h - d * 2), seed), { e: d, f: d });
  return p;
}
/** 沿著封閉折線，每隔 step 一個點（含方向，度） */
export function along(pts: readonly Pt[], step: number): { x: number; y: number; a: number }[] {
  const n = pts.length;
  let total = 0;
  const len = pts.map(([x, y], i) => {
    const [u, v] = pts[(i + 1) % n]!;
    const d = Math.hypot(u - x, v - y);
    total += d;
    return d;
  });
  const count = Math.max(3, Math.round(total / step));
  const gap = total / count;
  const out: { x: number; y: number; a: number }[] = [];
  let seg = 0;
  let used = 0;
  for (let k = 0; k < count; k++) {
    const at = k * gap;
    while (seg < n - 1 && used + len[seg]! < at) {
      used += len[seg]!;
      seg++;
    }
    const [x, y] = pts[seg]!;
    const [u, v] = pts[(seg + 1) % n]!;
    const t = len[seg] ? (at - used) / len[seg]! : 0;
    out.push({
      x: x + (u - x) * t,
      y: y + (v - y) * t,
      a: (Math.atan2(v - y, u - x) * 180) / Math.PI,
    });
  }
  return out;
}
