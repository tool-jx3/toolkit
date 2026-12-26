/** 面板的外形、底的花紋、外框的線 */
import { hashUnit } from '@/core/timeline/random';
import { alpha, mix } from '@/core/vector/kit';
import type { Colors, FrameId, PatternId } from './model';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Pt = readonly [number, number];
export interface Box {
  w: number;
  h: number;
  /** 一單位（設計寬度 720） */
  u: number;
  c: Colors;
  /** 發光多少（1＝100%） */
  glow: number;
}

const poly = (pts: readonly Pt[], closed = true): Path2D => {
  const p = new Path2D();
  for (const [i, [x, y]] of pts.entries()) i ? p.lineTo(x, y) : p.moveTo(x, y);
  if (closed) p.closePath();
  return p;
};
const rect = (x: number, y: number, w: number, h: number): Path2D => {
  const p = new Path2D();
  p.rect(x, y, w, h);
  return p;
};

/** 線離邊緣留一點，粗線才不會被切掉 */
const E = 3;
const outline = (id: FrameId, { w, h, u }: Box): Pt[] => {
  const e = E * u;
  const [r, b] = [w - e, h - e];
  switch (id) {
    case 'cut': {
      const c = 46 * u;
      return [
        [e + c, e],
        [r, e],
        [r, b - c],
        [r - c, b],
        [e, b],
        [e, e + c],
      ];
    }
    case 'tab': {
      const [top, tw, sl] = [54 * u, w * 0.52, 40 * u];
      return [
        [e, e],
        [e + tw, e],
        [e + tw + sl, top],
        [r - 18 * u, top],
        [r, top + 18 * u],
        [r, b],
        [e + 26 * u, b],
        [e, b - 26 * u],
      ];
    }
    case 'notch': {
      const [n, dip] = [w * 0.17, 18 * u];
      const m = w / 2;
      return [
        [e, e],
        [m - n - dip, e],
        [m - n, e + dip],
        [m + n, e + dip],
        [m + n + dip, e],
        [r, e],
        [r, b],
        [m + n + dip, b],
        [m + n, b - dip],
        [m - n, b - dip],
        [m - n - dip, b],
        [e, b],
      ];
    }
    case 'hex': {
      const s = 44 * u;
      const v = Math.min(h * 0.28, 120 * u);
      return [
        [e + s, e],
        [r - s, e],
        [r, e + v],
        [r, b - v],
        [r - s, b],
        [e + s, b],
        [e, b - v],
        [e, e + v],
      ];
    }
    case 'circuit': {
      const c = 20 * u;
      const o = 22 * u;
      return [
        [o + c, o],
        [w - o - c, o],
        [w - o, o + c],
        [w - o, h - o - c],
        [w - o - c, h - o],
        [o + c, h - o],
        [o, h - o - c],
        [o, o + c],
      ];
    }
    default:
      return [
        [e, e],
        [r, e],
        [r, b],
        [e, b],
      ];
  }
};
export function framePath(id: FrameId, o: Box): Path2D {
  if (id === 'glass') {
    const p = new Path2D();
    const e = E * o.u;
    p.roundRect(e, e, o.w - e * 2, o.h - e * 2, 30 * o.u);
    return p;
  }
  return poly(outline(id, o));
}

/* ---------- 底 ---------- */
export function drawPattern(ctx: Ctx, id: PatternId, { w, h, u, c }: Box, strong = 1): void {
  const tone = (a: number) => alpha(c.main, Math.min(1, a * strong));
  if (id === 'none') return;
  const step = 28 * u;
  ctx.save();
  ctx.strokeStyle = tone(0.13);
  ctx.fillStyle = tone(0.26);
  ctx.lineWidth = Math.max(0.5, u);
  const p = new Path2D();
  switch (id) {
    case 'grid':
      for (let x = step / 2; x < w; x += step) {
        p.moveTo(x, 0);
        p.lineTo(x, h);
      }
      for (let y = step / 2; y < h; y += step) {
        p.moveTo(0, y);
        p.lineTo(w, y);
      }
      ctx.stroke(p);
      break;
    case 'dots':
      for (let y = step / 3; y < h; y += step * 0.66)
        for (let x = step / 3; x < w; x += step * 0.66) p.rect(x - u, y - u, 2.2 * u, 2.2 * u);
      ctx.fill(p);
      break;
    case 'plus':
      for (let y = step; y < h; y += step * 2)
        for (let x = step; x < w; x += step * 2) {
          p.moveTo(x - 6 * u, y);
          p.lineTo(x + 6 * u, y);
          p.moveTo(x, y - 6 * u);
          p.lineTo(x, y + 6 * u);
        }
      ctx.strokeStyle = tone(0.3);
      ctx.stroke(p);
      break;
    case 'hex': {
      const r = 24 * u;
      const dx = r * Math.sqrt(3);
      for (let j = 0, y = 0; y < h + r; j++, y += r * 1.5)
        for (let x = j % 2 ? dx / 2 : 0; x < w + dx; x += dx) {
          for (let i = 0; i < 4; i++) {
            const a = (Math.PI / 3) * i + Math.PI / 2;
            const [px, py] = [x + r * Math.cos(a), y + r * Math.sin(a)];
            i ? p.lineTo(px, py) : p.moveTo(px, py);
          }
        }
      ctx.stroke(p);
      break;
    }
    case 'lines':
      for (let y = 0; y < h; y += 6 * u) p.rect(0, y, w, 1.6 * u);
      ctx.fillStyle = tone(0.1);
      ctx.fill(p);
      break;
    case 'slant':
      for (let x = -h; x < w; x += 18 * u) {
        p.moveTo(x, h);
        p.lineTo(x + h, 0);
      }
      ctx.strokeStyle = tone(0.11);
      ctx.lineWidth = 3 * u;
      ctx.stroke(p);
      break;
    case 'rain': {
      /* 一直一直往下的亮點，越往下越淡 */
      const col = 18 * u;
      for (let i = 0; i * col < w; i++) {
        const top = hashUnit(i, 1, 9) * h * 0.8;
        const n = 5 + Math.floor(hashUnit(i, 2, 9) * 12);
        for (let j = 0; j < n; j++) {
          ctx.fillStyle = tone(0.32 * ((j + 1) / n));
          const tall = 6 * u * (0.6 + hashUnit(i, j, 10));
          ctx.fillRect(i * col + 7 * u, top + j * 13 * u, 3.4 * u, tall);
        }
      }
      break;
    }
  }
  ctx.restore();
}
/** fill：底的不透明度 0～1；strong：花紋深淺（1＝平常） */
export function drawBack(
  ctx: Ctx,
  id: FrameId,
  pattern: PatternId,
  fill: number,
  o: Box,
  strong = 1,
): void {
  const { w, h, c } = o;
  ctx.save();
  ctx.clip(framePath(id, o));
  ctx.globalAlpha = fill;
  const g = ctx.createLinearGradient(0, 0, w * 0.35, h);
  g.addColorStop(0, mix(c.base, c.sub, 0.24));
  g.addColorStop(0.45, c.base);
  g.addColorStop(1, mix(c.base, c.sub, 0.1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  drawPattern(ctx, pattern, o, strong);
  /* 上緣亮一點，像光從螢幕邊透出來 */
  const top = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  top.addColorStop(0, alpha(c.main, 0.16));
  top.addColorStop(1, alpha(c.main, 0));
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * 0.4);
  ctx.restore();
}

/* ---------- 外框的線 ---------- */
export function drawLines(ctx: Ctx, id: FrameId, o: Box): void {
  const { w, h, u, c, glow } = o;
  const e = E * u;
  const shape = framePath(id, o);
  ctx.save();
  ctx.lineJoin = 'miter';
  const stroke = (p: Path2D, width: number, color = c.main, shine = 1) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * u;
    if (glow > 0 && shine > 0) {
      ctx.save();
      ctx.shadowColor = alpha(c.main, Math.min(1, 0.85 * glow));
      ctx.shadowBlur = 14 * u * glow * shine * scaleOf(ctx);
      ctx.stroke(p);
      ctx.restore();
    }
    ctx.stroke(p);
  };
  const solid = (p: Path2D, color = c.main) => {
    ctx.fillStyle = color;
    ctx.fill(p);
  };
  const faint = alpha(c.main, 0.45);
  /** 四個角的 L */
  const corners = (at: number, long: number, width: number) => {
    const [r, b] = [w - at, h - at];
    for (const [x, y, sx, sy] of [
      [at, at, 1, 1],
      [r, at, -1, 1],
      [r, b, -1, -1],
      [at, b, 1, -1],
    ] as const)
      stroke(
        poly(
          [
            [x + long * sx, y],
            [x, y],
            [x, y + long * sy],
          ],
          false,
        ),
        width,
      );
  };
  switch (id) {
    case 'cut': {
      stroke(shape, 2.4);
      const k = 46 * u;
      solid(
        poly([
          [e, e],
          [e + k * 0.62, e],
          [e, e + k * 0.62],
        ]),
      );
      solid(
        poly([
          [w - e, h - e],
          [w - e - k * 0.62, h - e],
          [w - e, h - e - k * 0.62],
        ]),
      );
      const d = 13 * u;
      stroke(
        poly(
          [
            [w - e - d - 150 * u, e + d],
            [w - e - d, e + d],
            [w - e - d, e + d + 74 * u],
          ],
          false,
        ),
        1.4,
        faint,
        0,
      );
      stroke(
        poly(
          [
            [e + d, h - e - d - 74 * u],
            [e + d, h - e - d],
            [e + d + 150 * u, h - e - d],
          ],
          false,
        ),
        1.4,
        faint,
        0,
      );
      for (let i = 0; i < 4; i++)
        solid(rect(w - e - (36 + i * 13) * u, e + 5 * u, 7 * u, 3.6 * u), i ? faint : c.alert);
      break;
    }
    case 'window': {
      const bar = 52 * u;
      solid(rect(e, e, w - e * 2, bar - e), alpha(c.main, 0.2));
      stroke(shape, 2.2);
      stroke(
        poly(
          [
            [e, bar],
            [w - e, bar],
          ],
          false,
        ),
        2,
      );
      solid(rect(18 * u, bar / 2 - 7 * u, 14 * u, 14 * u));
      const [cy, r] = [bar / 2, 8 * u];
      const at = (i: number) => w - (32 + i * 40) * u;
      const cross = new Path2D();
      cross.moveTo(at(0) - r, cy - r);
      cross.lineTo(at(0) + r, cy + r);
      cross.moveTo(at(0) + r, cy - r);
      cross.lineTo(at(0) - r, cy + r);
      stroke(cross, 2.6, c.alert, 0);
      stroke(rect(at(1) - r, cy - r, r * 2, r * 2), 2, c.main, 0);
      const low = new Path2D();
      low.moveTo(at(2) - r, cy + r);
      low.lineTo(at(2) + r, cy + r);
      stroke(low, 2.6, c.main, 0);
      break;
    }
    case 'bracket': {
      stroke(rect(e, e, w - e * 2, h - e * 2), 1, alpha(c.main, 0.3), 0);
      corners(e + 2 * u, 62 * u, 5);
      for (const y of [h * 0.5 - 24 * u, h * 0.5, h * 0.5 + 24 * u]) {
        solid(rect(e, y - 1.5 * u, 12 * u, 3 * u));
        solid(rect(w - e - 12 * u, y - 1.5 * u, 12 * u, 3 * u));
      }
      break;
    }
    case 'tab': {
      ctx.save();
      ctx.clip(shape);
      solid(rect(0, 0, w * 0.52 + 44 * u, 54 * u), alpha(c.main, 0.2));
      ctx.restore();
      stroke(shape, 2.4);
      solid(rect(e, e, 9 * u, 54 * u - e));
      for (let i = 0; i < 7; i++)
        solid(
          poly([
            [w - (30 + i * 20) * u, 26 * u],
            [w - (18 + i * 20) * u, 26 * u],
            [w - (26 + i * 20) * u, 42 * u],
            [w - (38 + i * 20) * u, 42 * u],
          ]),
          alpha(c.main, 0.85 - i * 0.11),
        );
      break;
    }
    case 'double': {
      const d = 18 * u;
      stroke(shape, 1.4, faint, 0);
      stroke(rect(d, d, w - d * 2, h - d * 2), 2.6);
      for (const x of [e, w - e - 20 * u])
        for (const y of [e, h - e - 20 * u]) solid(rect(x, y, 20 * u, 20 * u));
      for (const x of [e + 6 * u, w - e - 14 * u])
        for (const y of [e + 6 * u, h - e - 14 * u]) solid(rect(x, y, 8 * u, 8 * u), c.base);
      break;
    }
    case 'notch': {
      stroke(shape, 2.6);
      const n = w * 0.17;
      solid(rect(w / 2 - n + 10 * u, e, n * 2 - 20 * u, 7 * u));
      solid(rect(w / 2 - n + 10 * u, h - e - 7 * u, n * 2 - 20 * u, 7 * u));
      for (const x of [e + 12 * u, w - e - 12 * u])
        stroke(
          poly(
            [
              [x, e + 28 * u],
              [x, h - e - 28 * u],
            ],
            false,
          ),
          1.2,
          faint,
          0,
        );
      break;
    }
    case 'hex': {
      stroke(shape, 2.6);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1 - (30 * u) / w, 1 - (30 * u) / h);
      ctx.translate(-w / 2, -h / 2);
      stroke(shape, 1.2, faint, 0);
      ctx.restore();
      for (const [x, s] of [
        [e + 26 * u, 1],
        [w - e - 26 * u, -1],
      ] as const)
        for (let i = -1; i <= 1; i++)
          solid(
            poly([
              [x, h / 2 + i * 22 * u - 7 * u],
              [x + 11 * u * s, h / 2 + i * 22 * u],
              [x, h / 2 + i * 22 * u + 7 * u],
            ]),
            i ? faint : c.main,
          );
      break;
    }
    case 'bars': {
      stroke(rect(e, e, w - e * 2, 54 * u - e), 1, c.main);
      solid(rect(e, e, w - e * 2, 54 * u - e));
      solid(rect(e, 60 * u, w - e * 2, 3 * u), faint);
      solid(rect(e, h - 24 * u, w - e * 2, 21 * u));
      solid(rect(e, h - 32 * u, w - e * 2, 3 * u), faint);
      for (let i = 0; i < 9; i++)
        solid(rect(w - (28 + i * 14) * u, 16 * u, 7 * u, 22 * u), alpha(c.base, 0.9 - i * 0.09));
      break;
    }
    case 'glass': {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, mix(c.main, '#ffffff', 0.7));
      g.addColorStop(0.3, c.main);
      g.addColorStop(0.65, alpha(c.sub, 0.5));
      g.addColorStop(1, mix(c.main, '#ffffff', 0.4));
      ctx.save();
      ctx.shadowColor = alpha(c.main, Math.min(1, 0.7 * glow));
      ctx.shadowBlur = 18 * u * glow * scaleOf(ctx);
      ctx.strokeStyle = g;
      ctx.lineWidth = 3 * u;
      ctx.stroke(shape);
      ctx.restore();
      ctx.save();
      ctx.clip(shape);
      ctx.fillStyle = alpha('#ffffff', 0.055);
      ctx.fill(
        poly([
          [w * 0.56, 0],
          [w * 0.8, 0],
          [w * 0.8 - h * 0.42, h],
          [w * 0.56 - h * 0.42, h],
        ]),
      );
      ctx.restore();
      break;
    }
    case 'circuit': {
      stroke(shape, 2.4);
      const o1 = 22 * u;
      const node = (x: number, y: number) => {
        const p = new Path2D();
        p.arc(x, y, 5 * u, 0, Math.PI * 2);
        stroke(p, 2, c.main, 0.5);
      };
      /* 從邊上接出去的線路 */
      for (const [f, long, up] of [
        [0.2, 74, 1],
        [0.62, 120, 1],
        [0.3, 130, -1],
        [0.74, 70, -1],
      ] as const) {
        const x = w * f;
        const y0 = up > 0 ? o1 : h - o1;
        const y1 = up > 0 ? 8 * u : h - 8 * u;
        const p = new Path2D();
        p.moveTo(x, y0);
        p.lineTo(x + 14 * u, y1);
        p.lineTo(x + long * u - 5 * u, y1);
        stroke(p, 1.8, c.main, 0.4);
        node(x + long * u, y1);
      }
      for (const [f, side] of [
        [0.26, 1],
        [0.55, -1],
        [0.8, 1],
      ] as const) {
        const y = h * f;
        const x0 = side > 0 ? o1 : w - o1;
        const x1 = side > 0 ? 8 * u : w - 8 * u;
        const p = new Path2D();
        p.moveTo(x0, y);
        p.lineTo(x1, y + 14 * u);
        p.lineTo(x1, y + 52 * u);
        stroke(p, 1.8, c.main, 0.4);
        node(x1, y + 57 * u);
      }
      const d = 34 * u;
      stroke(rect(d, d, w - d * 2, h - d * 2), 1, alpha(c.main, 0.28), 0);
      break;
    }
    case 'warn': {
      const band = 34 * u;
      for (const y of [e, h - e - band]) {
        ctx.save();
        ctx.clip(rect(e, y, w - e * 2, band));
        solid(rect(0, y, w, band), alpha(c.alert, 0.22));
        for (let x = -band; x < w + band; x += 44 * u)
          solid(
            poly([
              [x, y + band],
              [x + 22 * u, y + band],
              [x + 22 * u + band, y],
              [x + band, y],
            ]),
            c.alert,
          );
        ctx.restore();
      }
      stroke(rect(e, e, w - e * 2, h - e * 2), 2.4);
      for (const y of [e + band, h - e - band])
        stroke(
          poly(
            [
              [e, y],
              [w - e, y],
            ],
            false,
          ),
          2,
        );
      solid(
        poly([
          [w - 74 * u, 92 * u],
          [w - 48 * u, 50 * u],
          [w - 22 * u, 92 * u],
        ]),
        c.alert,
      );
      solid(rect(w - 50 * u, 63 * u, 4 * u, 15 * u), c.base);
      solid(rect(w - 50 * u, 82 * u, 4 * u, 4 * u), c.base);
      break;
    }
    case 'scope': {
      const [l, b] = [38 * u, h - 38 * u];
      stroke(rect(l, e + 14 * u, w - l - e - 14 * u, b - e - 14 * u), 2.2);
      const ticks = new Path2D();
      const long = new Path2D();
      let i = 0;
      for (let x = l; x < w - 16 * u; x += 12 * u, i++) {
        const p = i % 5 ? ticks : long;
        p.moveTo(x, b + 7 * u);
        p.lineTo(x, b + (i % 5 ? 14 : 24) * u);
      }
      i = 0;
      for (let y = b; y > 16 * u; y -= 12 * u, i++) {
        const p = i % 5 ? ticks : long;
        p.moveTo(l - 7 * u, y);
        p.lineTo(l - (i % 5 ? 14 : 24) * u, y);
      }
      stroke(ticks, 1.4, faint, 0);
      stroke(long, 2, c.main, 0);
      const [cx, cy, r] = [w - 56 * u, 56 * u, 17 * u];
      const p = new Path2D();
      p.arc(cx, cy, r, 0, Math.PI * 2);
      p.moveTo(cx - r * 1.5, cy);
      p.lineTo(cx - r * 0.4, cy);
      p.moveTo(cx + r * 0.4, cy);
      p.lineTo(cx + r * 1.5, cy);
      p.moveTo(cx, cy - r * 1.5);
      p.lineTo(cx, cy - r * 0.4);
      p.moveTo(cx, cy + r * 0.4);
      p.lineTo(cx, cy + r * 1.5);
      stroke(p, 1.8, c.main, 0.4);
      break;
    }
  }
  ctx.restore();
}
/** 陰影的模糊不跟著縮放，要自己乘 */
export const scaleOf = (ctx: Ctx): number => ctx.getTransform().a;
