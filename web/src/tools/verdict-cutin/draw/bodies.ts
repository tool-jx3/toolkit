/**
 * 主題形狀：外形（表面照它裁）、後面的東西、疊在表面上的東西。座標的原點是中心，半徑 s.R。
 * under、over 只畫線條與陰影，表面的顏色由 surface.ts 畫。加一種形狀的步驟在規格第 5 節。
 */
import { frameAt } from '@/core/assets';
import { hashSigned, hashUnit } from '@/core/timeline/random';
import type { BodyId } from '../model';
import { alpha, type Ctx, disc, glow, mix, polar, polyPath, type Scene, TAU } from './base';
import type { Mapping } from './surface';

export interface Body {
  map: Mapping;
  /** 外形超出半徑多少（1＝剛好是圓） */
  reach: number;
  /** 邊緣亮多少、中間再淡多少 */
  rim: number;
  fill?: number;
  /** 外圈那句話的半徑、最多佔幾弧度（不給＝貼著外形） */
  motto?: readonly [r: number, max: number];
  outline: (s: Scene) => Path2D;
  under?: (ctx: Ctx, s: Scene) => void;
  over?: (ctx: Ctx, s: Scene) => void;
}
const round = (s: Scene) => disc(s.R);
const stroke = (ctx: Ctx, color: string, width: number, p: Path2D) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(p);
};
const wedge = (r0: number, r1: number, a: number, half: number): Path2D => {
  const p = new Path2D();
  p.moveTo(...polar(r0, a - half));
  p.lineTo(...polar(r1, a));
  p.lineTo(...polar(r0, a + half));
  p.closePath();
  return p;
};
/** 繞一圈的外形：每個角度給一個半徑 */
const blob = (radius: (a: number) => number, n = 180): Path2D =>
  polyPath(Array.from({ length: n }, (_, i) => polar(radius((i / n) * TAU), (i / n) * TAU)));
/** 左上亮、右下暗的球面陰影 */
function ball(ctx: Ctx, s: Scene, dark = 0.5): void {
  const { R } = s;
  const g = ctx.createRadialGradient(-R * 0.42, -R * 0.45, R * 0.2, 0, 0, R * 1.02);
  g.addColorStop(0, alpha('#ffffff', 0.12));
  g.addColorStop(0.45, alpha('#000000', 0));
  g.addColorStop(1, alpha('#000000', dark));
  ctx.fillStyle = g;
  ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
}
function halo(ctx: Ctx, s: Scene, color: string, r: number, a: number): void {
  const g = ctx.createRadialGradient(0, 0, s.R * 0.85, 0, 0, s.R * r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-s.R * r, -s.R * r, s.R * r * 2, s.R * r * 2);
}

/** 星環的一半（前面或後面） */
function ringHalf(ctx: Ctx, s: Scene, front: boolean): void {
  ctx.save();
  ctx.rotate((s.d.tilt * Math.PI) / 180 - 0.12);
  for (const [r, w, a] of [
    [1.38, 0.018, 0.9],
    [1.31, 0.05, 0.4],
    [1.22, 0.012, 0.75],
  ] as const) {
    const p = new Path2D();
    p.ellipse(0, 0, s.R * r, s.R * r * 0.2, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
    stroke(ctx, alpha(front ? s.tint.hi : s.tint.a, a * (front ? 0.55 : 0.7)), s.R * w, p);
  }
  ctx.restore();
}
/** 齒輪的外形 */
function cog(R: number, teeth: number, deep: number, turn: number): Path2D {
  const pts: [number, number][] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU + turn;
    const w = TAU / teeth;
    pts.push(
      polar(R - deep, a - w * 0.34),
      polar(R, a - w * 0.2),
      polar(R, a + w * 0.2),
      polar(R - deep, a + w * 0.34),
    );
  }
  return polyPath(pts);
}
const ngon = (r: number, n: number, turn = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => polar(r, (i / n) * TAU + turn));
/** 花瓣（從中心往外） */
function petal(r0: number, r1: number, a: number, half: number): Path2D {
  const p = new Path2D();
  const m = r0 + (r1 - r0) * 0.62;
  p.moveTo(...polar(r0, a));
  p.bezierCurveTo(...polar(m, a - half * 1.3), ...polar(r1, a - half * 0.75), ...polar(r1, a));
  p.bezierCurveTo(...polar(r1, a + half * 0.75), ...polar(m, a + half * 1.3), ...polar(r0, a));
  p.closePath();
  return p;
}
const flowerR = (R: number, a: number) =>
  R * (0.92 + 0.2 * Math.abs(Math.cos(a * 4)) ** 0.6 + 0.02 * Math.cos(a * 8));

/** 雪花的一枝（往上長） */
function branch(R: number, grow: number): Path2D {
  const p = new Path2D();
  const top = R * (0.5 + 0.83 * grow);
  p.moveTo(0, -R * 0.4);
  p.lineTo(0, -top);
  for (const [at, len] of [
    [0.66, 0.2],
    [0.9, 0.24],
    [1.1, 0.16],
  ] as const) {
    const l = R * len * Math.min(1, Math.max(0, (grow - (at - 0.5) / 0.83) * 5));
    if (l <= 0) continue;
    for (const q of [-1, 1]) {
      p.moveTo(0, -R * at);
      p.lineTo(q * l * 0.8, -R * at - l * 0.62);
    }
  }
  return p;
}

export const BODY: Record<BodyId, Body> = {
  planet: {
    map: 'sphere',
    reach: 1,
    rim: 1,
    outline: round,
    under: (ctx, s) => {
      halo(ctx, s, s.tint.a, 1.22, 0.4);
      ringHalf(ctx, s, false);
    },
    over: (ctx, s) => ball(ctx, s, 0.28),
  },
  moon: {
    map: 'sphere',
    reach: 1,
    rim: 0.7,
    fill: 1.15,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.hi, 1.3, 0.45),
    over: (ctx, s) => {
      const { R } = s;
      for (let i = 0; i < 26; i++) {
        const a = hashUnit(s.seed, i, 1) * TAU;
        const q = Math.sqrt(hashUnit(s.seed, i, 2)) * 0.93;
        const r = R * (0.03 + 0.13 * hashUnit(s.seed, i, 3) ** 2.4);
        const [x, y] = polar(R * q, a);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        /* 越靠邊越扁 */
        ctx.scale(Math.max(0.25, Math.sqrt(1 - q * q)), 1);
        ctx.fillStyle = alpha(s.tint.lo, 0.32);
        ctx.fill(disc(r));
        ctx.restore();
        ctx.save();
        ctx.translate(x + r * 0.12, y + r * 0.12);
        const rimLine = new Path2D();
        rimLine.arc(0, 0, r, -0.3, Math.PI * 0.75);
        stroke(ctx, alpha(s.tint.hi, 0.4), Math.max(0.6, r * 0.12), rimLine);
        ctx.restore();
      }
      ball(ctx, s, 0.55);
    },
  },
  eclipse: {
    map: 'sphere',
    reach: 1,
    rim: 0.9,
    outline: round,
    under: (ctx, s) => {
      const { R } = s;
      halo(ctx, s, s.tint.a, 1.42, 0.85);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * TAU + s.spin * 0.25;
        const breathe = 0.5 + 0.5 * Math.sin(s.t * 3 + i * 2.1);
        const len =
          R * (0.1 + 0.28 * hashUnit(s.seed, i, 5) ** 2 + 0.07 * breathe) * (0.4 + 0.6 * s.turn);
        ctx.fillStyle = alpha(i % 3 ? s.tint.a : s.tint.hi, 0.32);
        ctx.fill(wedge(R * 0.97, R + len, a, 0.035));
      }
      ctx.restore();
    },
    over: (ctx, s) => {
      const { R } = s;
      const g = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
      g.addColorStop(0, alpha('#040406', 0.9));
      g.addColorStop(0.8, alpha('#040406', 0.78));
      g.addColorStop(0.95, alpha('#040406', 0.4));
      g.addColorStop(1, alpha('#040406', 0));
      ctx.fillStyle = g;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      stroke(ctx, alpha(s.tint.hi, 0.9), R * 0.016, disc(R * 0.992));
    },
  },
  sun: {
    motto: [1.405, 2.75],
    map: 'sphere',
    reach: 1,
    rim: 0.8,
    outline: (s) => disc(s.R * 0.94),
    under: (ctx, s) => {
      const { R } = s;
      halo(ctx, s, s.tint.a, 1.36, 0.5);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const long = i % 2 === 0;
        const a = (i / n) * TAU + s.spin * 0.35;
        const r1 = R * (long ? 1.36 : 1.2) * (0.78 + 0.22 * s.turn);
        ctx.fillStyle = long ? s.tint.a : mix(s.tint.b, s.tint.a, 0.25);
        ctx.fill(wedge(R * 0.99, r1, a, long ? 0.13 : 0.09));
        ctx.fillStyle = alpha(s.tint.hi, long ? 0.7 : 0.4);
        ctx.fill(wedge(R * 0.99, r1 * 0.96, a, 0.035));
      }
      stroke(ctx, alpha(s.tint.a, 0.8), R * 0.014, disc(R * 1.03));
    },
    over: (ctx, s) => {
      ball(ctx, s, 0.2);
      stroke(ctx, alpha(s.tint.hi, 0.8), s.R * 0.02, disc(s.R * 0.925));
    },
  },
  eye: {
    motto: [1.36, 2.1],
    map: 'polar',
    reach: 1,
    rim: 0.35,
    outline: (s) => disc(s.R * 0.97),
    under: (ctx, s) => {
      const { R } = s;
      halo(ctx, s, s.tint.a, 1.25, 0.35);
      const open = 0.25 + 0.75 * s.turn;
      for (const q of [-1, 1]) {
        const lid = new Path2D();
        lid.moveTo(-R * 1.38, R * 0.08);
        lid.bezierCurveTo(
          -R * 0.75,
          q * R * 1.42 * open,
          R * 0.75,
          q * R * 1.42 * open,
          R * 1.38,
          -R * 0.08,
        );
        glow(ctx, alpha(s.tint.a, 0.9), R * 0.08 * s.k, () =>
          stroke(ctx, s.tint.hi, R * (q < 0 ? 0.035 : 0.018), lid),
        );
        /* 睫毛 */
        for (let i = 1; i < 12; i++) {
          const u = i / 12;
          const w = 1 - u;
          const x = w ** 3 * -1.38 + 3 * w * w * u * -0.75 + 3 * w * u * u * 0.75 + u ** 3 * 1.38;
          const y =
            w ** 3 * 0.08 +
            3 * w * w * u * q * 1.42 * open +
            3 * w * u * u * q * 1.42 * open -
            u ** 3 * 0.08;
          const len = (q < 0 ? 0.17 : 0.09) * (0.5 + Math.sin(u * Math.PI) * 0.5);
          const l = new Path2D();
          l.moveTo(x * R, y * R);
          l.quadraticCurveTo(
            (x + x * 0.05) * R,
            (y + q * len * 0.7) * R,
            (x + x * 0.16) * R,
            (y + q * len) * R,
          );
          stroke(ctx, s.tint.hi, R * 0.016, l);
        }
      }
    },
    over: (ctx, s) => {
      const { R } = s;
      /* 瞳孔：字到位時縮成一條 */
      const wide = 0.52 - 0.3 * s.land + 0.02 * Math.sin(s.t * 2.2);
      const g = ctx.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.8);
      g.addColorStop(0, alpha('#030305', 0.92));
      g.addColorStop(0.7, alpha('#030305', 0.7));
      g.addColorStop(1, alpha('#030305', 0));
      ctx.fillStyle = g;
      const slit = new Path2D();
      slit.ellipse(0, 0, R * wide, R * 0.8, 0, 0, TAU);
      ctx.fill(slit);
      const edge = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, R);
      edge.addColorStop(0, alpha(s.tint.lo, 0));
      edge.addColorStop(1, alpha(s.tint.lo, 0.92));
      ctx.fillStyle = edge;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      ctx.fillStyle = alpha('#ffffff', 0.75);
      ctx.fill(disc(R * 0.09, -R * 0.44, -R * 0.52));
      ctx.fill(disc(R * 0.04, -R * 0.28, -R * 0.64));
    },
  },
  clock: {
    map: 'flat',
    reach: 1,
    rim: 0.5,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.2, 0.35),
    over: (ctx, s) => {
      const { R } = s;
      ctx.fillStyle = alpha(s.tint.lo, 0.35);
      ctx.fill(disc(R * 0.86));
      stroke(ctx, s.tint.hi, R * 0.022, disc(R * 0.975));
      stroke(ctx, alpha(s.tint.hi, 0.7), R * 0.009, disc(R * 0.86));
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        const big = i % 5 === 0;
        const p = new Path2D();
        p.moveTo(...polar(R * 0.945, a));
        p.lineTo(...polar(R * (big ? 0.88 : 0.915), a));
        stroke(ctx, alpha(s.tint.hi, big ? 1 : 0.65), R * (big ? 0.022 : 0.008), p);
      }
      /* 指針先飛快地轉，字到位時停住 */
      const left = (1 - s.land) ** 2;
      for (const [at, len, w, speed] of [
        [-0.28, 0.52, 0.05, 2],
        [0.92, 0.8, 0.03, 14],
      ] as const) {
        ctx.save();
        ctx.rotate(at * Math.PI - left * speed);
        const p = polyPath([
          [-R * w * 0.5, R * 0.1],
          [-R * w, -R * len * 0.55],
          [0, -R * len],
          [R * w, -R * len * 0.55],
          [R * w * 0.5, R * 0.1],
        ]);
        ctx.fillStyle = alpha(s.tint.hi, 0.42);
        ctx.fill(p);
        ctx.restore();
      }
    },
  },
  gear: {
    map: 'flat',
    reach: 1.16,
    rim: 0.3,
    outline: (s) => cog(s.R * 1.14, 16, s.R * 0.15, s.spin * 0.8),
    under: (ctx, s) => {
      /* 旁邊咬著的小齒輪 */
      const { R } = s;
      for (const [a, r, n] of [
        [-0.72, 0.34, 10],
        [2.42, 0.26, 8],
      ] as const) {
        ctx.save();
        ctx.translate(...polar(R * (1.03 + r * 0.82), a));
        const p = cog(R * r, n, R * 0.08, -s.spin * 1.6);
        p.addPath(disc(R * r * 0.36));
        ctx.fillStyle = mix(s.tint.b, s.tint.lo, 0.25);
        ctx.fill(p, 'evenodd');
        stroke(ctx, alpha(s.tint.hi, 0.7), R * 0.012, p);
        ctx.restore();
      }
    },
    over: (ctx, s) => {
      const { R } = s;
      stroke(ctx, alpha(s.tint.hi, 0.8), R * 0.03, cog(R * 1.14, 16, R * 0.15, s.spin * 0.8));
      ctx.fillStyle = alpha(s.tint.lo, 0.42);
      ctx.fill(disc(R * 0.84));
      stroke(ctx, alpha(s.tint.hi, 0.8), R * 0.014, disc(R * 0.84));
      ctx.save();
      ctx.rotate(s.spin * 0.8);
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(R * 0.915, (i / 8) * TAU + TAU / 16);
        ctx.fillStyle = alpha(s.tint.lo, 0.8);
        ctx.fill(disc(R * 0.034, x, y));
        stroke(ctx, alpha(s.tint.hi, 0.8), R * 0.01, disc(R * 0.034, x, y));
      }
      ctx.restore();
    },
  },
  record: {
    map: 'polar',
    reach: 1,
    rim: 0.4,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.18, 0.3),
    over: (ctx, s) => {
      const { R } = s;
      ctx.fillStyle = alpha('#060608', 0.6);
      ctx.fill(disc(R));
      for (let i = 0; i < 24; i++)
        stroke(
          ctx,
          alpha(i % 6 ? '#ffffff' : '#000000', i % 6 ? 0.09 : 0.5),
          R * 0.006,
          disc(R * (0.54 + i * 0.0185)),
        );
      /* 反光跟著轉 */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const base of [0.6, 0.6 + Math.PI]) {
        const a = base + Math.sin(s.spin * 0.8) * 0.18;
        for (let i = 0; i < 5; i++) {
          const w = 0.06 + i * 0.06;
          const p = new Path2D();
          p.arc(0, 0, R * 0.98, a - w, a + w);
          p.arc(0, 0, R * 0.52, a + w, a - w, true);
          p.closePath();
          ctx.fillStyle = alpha(i % 2 ? s.tint.a : s.tint.hi, 0.1);
          ctx.fill(p);
        }
      }
      ctx.restore();
      stroke(ctx, alpha(s.tint.a, 0.9), R * 0.014, disc(R * 0.985));
      stroke(ctx, alpha(s.tint.a, 0.55), R * 0.01, disc(R * 0.5));
    },
  },
  window: {
    map: 'flat',
    reach: 1,
    rim: 0.35,
    fill: 1.15,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.28, 0.5),
    over: (ctx, s) => {
      const { R } = s;
      const n = 12;
      const lead = R * 0.024;
      ctx.lineJoin = 'round';
      const cells: Path2D[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        cells.push(petal(R * 0.34, R * 0.78, a + TAU / n / 2, TAU / n / 2.15));
        cells.push(disc(R * 0.075, ...polar(R * 0.87, a)));
      }
      /* 每一片玻璃明暗不同，光慢慢掃過去 */
      for (const [i, p] of cells.entries()) {
        const lit = 0.5 + 0.5 * Math.sin(s.t * 1.8 - i * 0.55 + hashUnit(s.seed, i, 4) * 2);
        ctx.fillStyle = i % 4 < 2 ? alpha(s.tint.hi, 0.12 + 0.3 * lit) : alpha(s.tint.b, 0.45);
        ctx.fill(p);
        stroke(ctx, '#0b0b10', lead, p);
      }
      const bars = new Path2D();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        bars.moveTo(...polar(R * 0.34, a));
        bars.lineTo(...polar(R * 0.795, a));
      }
      stroke(ctx, '#0b0b10', lead, bars);
      ctx.fillStyle = alpha(s.tint.lo, 0.5);
      ctx.fill(disc(R * 0.74));
      for (const r of [0.34, 0.97]) stroke(ctx, '#0b0b10', lead * (r > 0.9 ? 2 : 1), disc(R * r));
      stroke(ctx, alpha(s.tint.hi, 0.55), R * 0.008, disc(R * 0.985));
    },
  },
  flower: {
    motto: [1.405, 2.75],
    map: 'polar',
    reach: 1.16,
    rim: 0.6,
    fill: 1.15,
    outline: (s) => blob((a) => flowerR(s.R, a - s.spin * 0.12)),
    under: (ctx, s) => {
      ctx.save();
      ctx.rotate(s.spin * 0.12 + Math.PI / 8);
      for (let i = 0; i < 8; i++) {
        const p = petal(s.R * 0.4, s.R * (0.9 + 0.42 * s.turn), (i / 8) * TAU, 0.34);
        const g = ctx.createRadialGradient(0, 0, s.R * 0.85, 0, 0, s.R * 1.32);
        g.addColorStop(0, mix(s.tint.b, s.tint.lo, 0.75));
        g.addColorStop(1, mix(s.tint.b, s.tint.hi, 0.3));
        ctx.fillStyle = g;
        ctx.fill(p);
        stroke(ctx, alpha(s.tint.hi, 0.6), s.R * 0.01, p);
      }
      ctx.restore();
    },
    over: (ctx, s) => {
      const { R } = s;
      ctx.save();
      ctx.rotate(s.spin * 0.12);
      for (const [n, r0, r1, turn, half] of [
        [8, 0.2, 1.1, 0, 0.36],
        [8, 0.12, 0.82, Math.PI / 8, 0.34],
        [8, 0.05, 0.56, 0, 0.32],
      ] as const)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + turn;
          const p = petal(R * r0, R * r1, a, half);
          const g = ctx.createRadialGradient(0, 0, R * r0, 0, 0, R * r1);
          g.addColorStop(0, alpha(s.tint.lo, 0.55));
          g.addColorStop(0.75, alpha(s.tint.lo, 0.08));
          g.addColorStop(1, alpha(s.tint.hi, 0.35));
          ctx.fillStyle = g;
          ctx.fill(p);
          stroke(ctx, alpha(s.tint.hi, 0.5), R * 0.008, p);
          const vein = new Path2D();
          vein.moveTo(...polar(R * r0, a));
          vein.lineTo(...polar(R * (r1 - 0.12), a));
          stroke(ctx, alpha(s.tint.hi, 0.2), R * 0.006, vein);
        }
      ctx.restore();
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.8);
      g.addColorStop(0, alpha(s.tint.lo, 0.6));
      g.addColorStop(1, alpha(s.tint.lo, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-R, -R, R * 2, R * 2);
    },
  },
  water: {
    map: 'sphere',
    reach: 1,
    rim: 1,
    fill: 0.85,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.15, 0.3),
    over: (ctx, s) => {
      const { R } = s;
      /* 下半的水位，水面會晃 */
      for (const [level, phase, a] of [
        [0.06, 0, 0.2],
        [0.2, 1.7, 0.3],
        [0.42, 3.1, 0.35],
      ] as const) {
        const p = new Path2D();
        p.moveTo(-R, R);
        for (let i = 0; i <= 40; i++) {
          const x = -R + (i / 40) * R * 2;
          const y =
            R * level +
            R * 0.05 * Math.sin(i * 0.22 + s.t * 2.6 + phase) +
            R * 0.025 * Math.sin(i * 0.5 - s.t * 3.4 + phase);
          p.lineTo(x, y);
        }
        p.lineTo(R, R);
        p.closePath();
        ctx.fillStyle = alpha(s.tint.lo, a);
        ctx.fill(p);
        stroke(ctx, alpha(s.tint.hi, 0.5), R * 0.01, p);
      }
      for (let i = 0; i < 18; i++) {
        const q = (hashUnit(s.seed, i, 6) + s.t * (0.18 + 0.2 * hashUnit(s.seed, i, 7))) % 1;
        const x = R * 0.8 * hashSigned(s.seed, i, 8) + R * 0.03 * Math.sin(s.t * 4 + i);
        const y = R * (0.95 - q * 1.5);
        const r = R * (0.012 + 0.03 * hashUnit(s.seed, i, 9)) * (0.6 + q * 0.5);
        stroke(ctx, alpha('#ffffff', 0.6 * (1 - q)), R * 0.008, disc(r, x, y));
      }
      ball(ctx, s, 0.3);
      const shine = new Path2D();
      shine.arc(0, 0, R * 0.88, Math.PI * 1.08, Math.PI * 1.36);
      ctx.lineCap = 'round';
      stroke(ctx, alpha('#ffffff', 0.7), R * 0.045, shine);
      ctx.fillStyle = alpha('#ffffff', 0.7);
      ctx.fill(disc(R * 0.03, ...polar(R * 0.88, Math.PI * 1.44)));
    },
  },
  gem: {
    map: 'flat',
    reach: 1.05,
    rim: 0.3,
    fill: 1.2,
    outline: (s) => polyPath(ngon(s.R * 1.04, 12, Math.PI / 12)),
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.3, 0.45),
    over: (ctx, s) => {
      const { R } = s;
      const out = ngon(R * 1.04, 12, Math.PI / 12);
      const mid = ngon(R * 0.86, 12, 0);
      const top = ngon(R * 0.66, 6, 0);
      const facet = (pts: [number, number][], i: number) => {
        const cx = pts.reduce((n, p) => n + p[0], 0) / pts.length;
        const cy = pts.reduce((n, p) => n + p[1], 0) / pts.length;
        const light = Math.sin(Math.atan2(cy, cx) * 2 - s.t * 2 + hashUnit(s.seed, i, 3) * 2.4);
        ctx.fillStyle =
          light > 0 ? alpha(s.tint.hi, 0.12 + 0.42 * light) : alpha(s.tint.lo, -0.55 * light);
        const p = polyPath(pts);
        ctx.fill(p);
        stroke(ctx, alpha(s.tint.hi, 0.55), R * 0.007, p);
      };
      for (let i = 0; i < 12; i++) {
        const j = (i + 1) % 12;
        facet([out[i]!, out[(i + 11) % 12]!, mid[i]!], i);
        facet([out[i]!, mid[i]!, mid[j]!], i + 20);
      }
      for (let i = 0; i < 6; i++) {
        const a = mid[i * 2]!;
        const b = mid[(i * 2 + 1) % 12]!;
        const c = mid[(i * 2 + 2) % 12]!;
        facet([top[i]!, a, b], i + 40);
        facet([top[i]!, b, top[(i + 1) % 6]!], i + 50);
        facet([top[(i + 1) % 6]!, b, c], i + 60);
      }
      ctx.fillStyle = alpha(s.tint.lo, 0.34);
      ctx.fill(polyPath(top));
      stroke(ctx, alpha(s.tint.hi, 0.9), R * 0.012, polyPath(top));
      stroke(ctx, alpha(s.tint.hi, 0.9), R * 0.02, polyPath(out));
    },
  },
  vortex: {
    map: 'spiral',
    reach: 1.06,
    rim: 0.7,
    outline: (s) =>
      blob(
        (a) =>
          s.R * (0.98 + 0.045 * Math.sin(a * 5 - s.t * 3) + 0.025 * Math.sin(a * 11 + s.t * 4 + 1)),
      ),
    under: (ctx, s) => {
      halo(ctx, s, s.tint.a, 1.3, 0.4);
      ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = hashUnit(s.seed, i, 2) * TAU + s.spin * (0.9 + hashUnit(s.seed, i, 4));
        const r = s.R * (1.05 + 0.26 * hashUnit(s.seed, i, 3));
        const p = new Path2D();
        p.arc(0, 0, r, a, a + 0.25 + 0.6 * hashUnit(s.seed, i, 5));
        stroke(ctx, alpha(i % 2 ? s.tint.hi : s.tint.b, 0.7), s.R * 0.012, p);
      }
    },
    over: (ctx, s) => {
      const { R } = s;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const p = new Path2D();
        for (let j = 0; j <= 46; j++) {
          const q = j / 46;
          const at = polar(R * (0.1 + 0.93 * q), (i / 5) * TAU + q * 3.6 - s.spin * 1.6);
          if (j) p.lineTo(...at);
          else p.moveTo(...at);
        }
        stroke(ctx, alpha(s.tint.hi, 0.28), R * 0.014, p);
      }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.95);
      g.addColorStop(0, alpha('#030305', 0.85));
      g.addColorStop(0.55, alpha('#030305', 0.42));
      g.addColorStop(1, alpha('#030305', 0));
      ctx.fillStyle = g;
      ctx.fillRect(-R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
    },
  },
  circle: {
    map: 'polar',
    reach: 1,
    rim: 0.6,
    fill: 0.55,
    outline: round,
    under: (ctx, s) => {
      halo(ctx, s, s.tint.a, 1.32, 0.4);
      const { R } = s;
      ctx.save();
      ctx.rotate(-s.spin * 0.4);
      for (let i = 0; i < 7; i++) {
        const [x, y] = polar(R * 1.01, (i / 7) * TAU - Math.PI / 2 + TAU / 14);
        glow(ctx, s.tint.a, R * 0.1 * s.k, () => {
          stroke(ctx, s.tint.hi, R * 0.013, disc(R * 0.075, x, y));
          ctx.fillStyle = s.tint.hi;
          ctx.fill(disc(R * 0.024, x, y));
        });
      }
      ctx.restore();
    },
    over: (ctx, s) => {
      const { R } = s;
      ctx.fillStyle = alpha(s.tint.lo, 0.4);
      ctx.fill(disc(R));
      ctx.shadowColor = s.tint.a;
      ctx.shadowBlur = R * 0.09 * s.k;
      for (const [r, w] of [
        [0.985, 0.022],
        [0.885, 0.008],
        [0.7, 0.01],
      ] as const)
        stroke(ctx, s.tint.hi, R * w, disc(R * r));
      ctx.save();
      ctx.rotate(s.spin * 0.4);
      /* 七芒星 */
      const p = new Path2D();
      for (let i = 0; i <= 7; i++) {
        const at = polar(R * 0.7, ((i * 3) / 7) * TAU - Math.PI / 2);
        if (i) p.lineTo(...at);
        else p.moveTo(...at);
      }
      stroke(ctx, alpha(s.tint.hi, 0.38), R * 0.01, p);
      ctx.restore();
      /* 一圈自己造的符號：一直一橫幾筆 */
      ctx.save();
      ctx.rotate(-s.spin * 0.55);
      const n = 48;
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate((i / n) * TAU);
        ctx.translate(0, -R * 0.935);
        const m = new Path2D();
        const h = R * 0.027;
        m.moveTo(0, -h);
        m.lineTo(0, h);
        for (let j = 0; j < 3; j++) {
          const q = hashUnit(s.seed, i, j + 10);
          if (q < 0.35) continue;
          const y = -h + h * j;
          m.moveTo(q > 0.7 ? -h * 0.7 : 0, y);
          m.lineTo(h * 0.7, y + (q - 0.6) * h * 1.5);
        }
        stroke(ctx, alpha(s.tint.hi, 0.85), R * 0.011, m);
        ctx.restore();
      }
      ctx.restore();
    },
  },
  snow: {
    motto: [1.405, 2.75],
    map: 'flat',
    reach: 1,
    rim: 0.9,
    fill: 0.8,
    outline: (s) => polyPath(ngon(s.R * 0.98, 6, Math.PI / 6)),
    under: (ctx, s) => {
      halo(ctx, s, s.tint.a, 1.32, 0.38);
      ctx.save();
      ctx.lineCap = 'round';
      const p = branch(s.R, s.turn);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * TAU);
        glow(ctx, s.tint.a, s.R * 0.08 * s.k, () => stroke(ctx, s.tint.hi, s.R * 0.028, p));
        ctx.restore();
      }
      ctx.restore();
    },
    over: (ctx, s) => {
      const { R } = s;
      for (const [r, a] of [
        [0.98, 0.95],
        [0.84, 0.35],
        [0.56, 0.22],
      ] as const)
        stroke(ctx, alpha(s.tint.hi, a), R * 0.018, polyPath(ngon(R * r, 6, Math.PI / 6)));
      const p = new Path2D();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + Math.PI / 6;
        p.moveTo(...polar(R * 0.56, a));
        p.lineTo(...polar(R * 0.98, a));
      }
      stroke(ctx, alpha(s.tint.hi, 0.35), R * 0.012, p);
      ball(ctx, s, 0.22);
    },
  },
  wax: {
    map: 'flat',
    reach: 1.14,
    rim: 0.2,
    fill: 1.4,
    outline: (s) =>
      blob(
        (a) =>
          s.R *
          (1.03 +
            0.03 * Math.sin(a * 3 + (s.seed % 7)) +
            0.035 * Math.sin(a * 5 + 2) +
            0.018 * Math.sin(a * 9 + 1)),
      ),
    over: (ctx, s) => {
      const { R } = s;
      /* 左上的亮邊、右下的暗邊，做出一坨蠟的厚度 */
      const g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, alpha('#ffffff', 0.35));
      g.addColorStop(0.45, alpha('#ffffff', 0));
      g.addColorStop(0.6, alpha('#000000', 0));
      g.addColorStop(1, alpha('#000000', 0.5));
      ctx.fillStyle = g;
      ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
      ctx.fillStyle = alpha(s.tint.lo, 0.32);
      ctx.fill(disc(R * 0.86));
      const lip = (r: number, from: number, color: string) => {
        const p = new Path2D();
        p.arc(0, 0, r, from, from + Math.PI);
        stroke(ctx, color, R * 0.026, p);
      };
      lip(R * 0.86, Math.PI * 0.75, alpha('#000000', 0.45));
      lip(R * 0.86, Math.PI * 1.75, alpha('#ffffff', 0.38));
      for (let i = 0; i < 48; i++) {
        const [x, y] = polar(R * 0.935, (i / 48) * TAU);
        ctx.fillStyle = alpha('#000000', 0.3);
        ctx.fill(disc(R * 0.013, x + R * 0.006, y + R * 0.006));
        ctx.fillStyle = alpha(s.tint.hi, 0.6);
        ctx.fill(disc(R * 0.012, x, y));
      }
    },
  },
  web: {
    map: 'polar',
    reach: 1,
    rim: 0.9,
    fill: 0.7,
    outline: round,
    under: (ctx, s) => webLines(ctx, s, 0.95, 1.4),
    over: (ctx, s) => {
      const { R } = s;
      ctx.fillStyle = alpha(s.tint.lo, 0.45);
      ctx.fill(disc(R));
      webLines(ctx, s, 0.12, 1);
    },
  },
  dice: {
    map: 'flat',
    reach: 1.06,
    rim: 0.2,
    fill: 1.25,
    outline: (s) => polyPath(ngon(s.R * 1.06, 6, Math.PI / 6 + diceTurn(s))),
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.3, 0.45),
    over: (ctx, s) => {
      const { R } = s;
      ctx.save();
      ctx.rotate(diceTurn(s));
      const out = ngon(R * 1.06, 6, Math.PI / 6);
      const inn = ngon(R * 0.88, 3, -Math.PI / 2);
      const face = (pts: [number, number][], a: number, color: string) => {
        const p = polyPath(pts);
        ctx.fillStyle = alpha(color, a);
        ctx.fill(p);
        stroke(ctx, alpha(s.tint.hi, 0.8), R * 0.014, p);
      };
      /* out：右下、下、左下、左上、上、右上；inn：上、右下、左下 */
      const [rd, dn, ld, lu, up, ru] = out as [number, number][] as [
        [number, number],
        [number, number],
        [number, number],
        [number, number],
        [number, number],
        [number, number],
      ];
      const [a, b, c] = inn as [[number, number], [number, number], [number, number]];
      face([up, a, ru], 0.35, s.tint.hi);
      face([up, a, lu], 0.5, s.tint.hi);
      face([ru, a, b], 0.2, s.tint.lo);
      face([lu, a, c], 0.12, s.tint.hi);
      face([ru, b, rd], 0.4, s.tint.lo);
      face([lu, c, ld], 0.2, s.tint.lo);
      face([dn, b, rd], 0.65, s.tint.lo);
      face([dn, c, ld], 0.5, s.tint.lo);
      face([dn, b, c], 0.42, s.tint.lo);
      face([a, b, c], 0.12, s.tint.lo);
      ctx.restore();
    },
  },
  image: {
    map: 'flat',
    reach: 1,
    rim: 0.6,
    outline: round,
    under: (ctx, s) => halo(ctx, s, s.tint.a, 1.22, 0.4),
    over: (ctx, s) => {
      const { R } = s;
      const img = s.d.image && s.bitmaps.get(s.d.image.id);
      if (img) {
        const [w, h] = [s.d.image!.width, s.d.image!.height];
        const k = (R * 2.12) / Math.min(w, h);
        ctx.save();
        /* 失敗類先去掉顏色，再染成這種結果的顏色 */
        if (s.v.tone === 'fail' || s.v.tone === 'dark') ctx.filter = 'grayscale(1)';
        ctx.translate(R * 0.04 * Math.sin(s.t * 0.9), 0);
        ctx.drawImage(
          frameAt(img, s.t) as CanvasImageSource,
          (-w * k) / 2,
          (-h * k) / 2,
          w * k,
          h * k,
        );
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = alpha(s.tint.a, 0.45);
        ctx.fillRect(-R, -R, R * 2, R * 2);
        ctx.restore();
      }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, alpha(s.tint.lo, img ? 0.6 : 0));
      g.addColorStop(0.7, alpha(s.tint.lo, img ? 0.3 : 0));
      g.addColorStop(0.9, alpha(s.tint.a, 0.12));
      g.addColorStop(1, alpha(s.tint.a, 0.85));
      ctx.fillStyle = g;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      stroke(ctx, alpha(s.tint.hi, 0.8), R * 0.018, disc(R * 0.985));
    },
  },
};
/** 骰子：滾進來，字到位時停正 */
const diceTurn = (s: Scene): number => -((1 - s.land) ** 2) * 2.6;

function webLines(ctx: Ctx, s: Scene, from: number, to: number): void {
  const { R } = s;
  const n = 14;
  const at = (i: number) =>
    ((i + 0.35 * hashSigned(s.seed, i % n, 21)) / n) * TAU + Math.sin(s.t * 1.3) * 0.012;
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    p.moveTo(...polar(R * from, at(i)));
    p.lineTo(...polar(R * to * (to > 1 ? 0.86 + 0.14 * hashUnit(s.seed, i, 22) : 1), at(i)));
  }
  for (let q = 0.2; q < Math.min(to, 1.28); q += 0.09) {
    if (q < from) continue;
    for (let i = 0; i < n; i++) {
      if (hashUnit(s.seed, i, Math.round(q * 100)) < 0.07) continue;
      const a = at(i);
      const b = i === n - 1 ? at(0) + TAU : at(i + 1);
      p.moveTo(...polar(R * q, a));
      p.quadraticCurveTo(...polar(R * q * 0.9, (a + b) / 2), ...polar(R * q, b));
    }
  }
  stroke(ctx, alpha(s.tint.hi, 0.6), R * 0.0085, p);
  /* 露珠 */
  for (let i = 0; i < 16; i++) {
    const q = 0.24 + 0.09 * Math.floor(hashUnit(s.seed, i, 23) * 11);
    if (q < from || q > to) continue;
    const [x, y] = polar(R * q, at(Math.floor(hashUnit(s.seed, i, 24) * n)));
    const on = 0.5 + 0.5 * Math.sin(s.t * 4 + i * 1.9);
    ctx.fillStyle = alpha('#ffffff', 0.35 + 0.6 * on);
    ctx.fill(disc(R * (0.012 + 0.01 * on), x, y));
  }
}
