/** 每種結果可以另外加的特效；時間一律從字到位（land）開始算 */
import { hashSigned, hashUnit, timeSlot } from '@/core/timeline/random';
import type { EffectId, ParticleId } from '../model';
import { clamp01, easeInOut, easeOut, span } from '../timeline';
import {
  alpha,
  type Ctx,
  disc,
  glow,
  type Layer,
  mix,
  polar,
  polyPath,
  type Scene,
  TAU,
} from './base';

export const has = (s: Scene, e: EffectId): boolean => s.v.effects.includes(e);
const since = (s: Scene): number => s.t - s.a.land[0];
const leaving = (s: Scene): number => 1 - easeInOut(span(s.t, ...s.a.exit));

/** 光束：從形狀後面放射出來 */
export function beams(ctx: Ctx, s: Scene): void {
  const p = easeOut(span(s.t, s.a.turn[0], s.a.land[1])) * leaving(s);
  if (p <= 0) return;
  const { R } = s;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + s.spin * 0.2 * (i % 2 ? 1 : -0.6);
    const half = 0.03 + 0.07 * hashUnit(s.seed, i, 70);
    const far = R * (1.18 + 0.27 * hashUnit(s.seed, i, 71)) * (0.6 + 0.4 * p);
    const g = ctx.createRadialGradient(0, 0, R * 0.9, 0, 0, far);
    g.addColorStop(0, alpha(i % 3 ? s.tint.a : s.tint.hi, 0.5 * p));
    g.addColorStop(1, alpha(s.tint.a, 0));
    ctx.fillStyle = g;
    ctx.fill(
      polyPath([
        polar(R * 0.8, a - half * 0.5),
        polar(far, a - half),
        polar(far, a + half),
        polar(R * 0.8, a + half * 0.5),
      ]),
    );
  }
  ctx.restore();
}
/** 外圈的細軌道：展開、慢慢轉，上面有小衛星 */
export function orbits(ctx: Ctx, s: Scene): void {
  const p = easeOut(span(s.t, s.a.turn[0] + 0.05, s.a.land[1] + 0.1));
  const on = p * leaving(s);
  if (on <= 0) return;
  const { R } = s;
  ctx.save();
  ctx.globalAlpha = on;
  ctx.lineCap = 'round';
  for (const [r, w, dash, dir, color] of [
    [1.29, 0.007, [0.5, 0.09, 0.02, 0.09], 1, s.tint.a],
    [1.37, 0.005, [1.4, 0.5], -0.7, s.tint.hi],
  ] as const) {
    ctx.save();
    ctx.rotate(s.spin * 0.45 * dir + (1 - p) * 1.6 * dir);
    ctx.setLineDash(dash.map((v) => v * R));
    ctx.strokeStyle = alpha(color, 0.75);
    ctx.lineWidth = Math.max(0.6 / s.k, R * w);
    ctx.stroke(disc(R * (0.98 + (r - 0.98) * p)));
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.fill(disc(R * (dir > 0 ? 0.022 : 0.014), ...polar(R * (0.98 + (r - 0.98) * p), 0.8)));
    ctx.restore();
  }
  ctx.restore();
}
/** 彗星繞著跑；front＝在前面的半圈 */
export function comets(ctx: Ctx, s: Scene, front: boolean): void {
  const on = span(s.t, s.a.land[0], s.a.land[1]) * leaving(s);
  if (on <= 0) return;
  const { R } = s;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = on;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(-0.5 + i * 1.05);
    for (let j = 0; j < 26; j++) {
      const a = s.t * (2.6 + i * 0.5) + i * 2.2 - j * 0.045;
      if (Math.sin(a) > 0 !== front) continue;
      const q = 1 - j / 26;
      ctx.fillStyle = alpha(j < 2 ? s.tint.hi : i % 2 ? s.tint.b : s.tint.a, q * 0.8);
      ctx.fill(disc(R * 0.034 * q, R * 1.3 * Math.cos(a), R * 0.36 * Math.sin(a)));
    }
    ctx.restore();
  }
  ctx.restore();
}
/** 衝擊波 */
export function shock(ctx: Ctx, s: Scene): void {
  const { R } = s;
  for (const [i, wait] of [0, 0.14].entries()) {
    const p = span(since(s), wait, wait + 0.6);
    if (p <= 0 || p >= 1) continue;
    ctx.strokeStyle = alpha(i ? s.tint.a : s.tint.hi, (1 - p) ** 1.4);
    ctx.lineWidth = R * (0.055 * (1 - p) + 0.004);
    ctx.stroke(disc(R * (0.7 + 0.72 * easeOut(p))));
  }
}

/** 四角星 */
const star4 = (r: number, thin = 0.16): Path2D => {
  const p = new Path2D();
  p.moveTo(0, -r);
  for (let i = 1; i <= 4; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 4;
    p.quadraticCurveTo(...polar(r * thin, a - TAU / 8), ...polar(r, a));
  }
  p.closePath();
  return p;
};
/** 星光一閃：四角星加一條斜斜的光 */
export function glints(ctx: Ctx, s: Scene): void {
  const { R } = s;
  const gap = Math.max(0.5, (s.a.exit[0] - s.a.land[0]) / 4);
  for (let i = 0; i < 8; i++) {
    const p = span(since(s), 0.12 + i * gap, 0.12 + i * gap + 0.46);
    if (p <= 0 || p >= 1) continue;
    const size = Math.sin(p * Math.PI) ** 0.7;
    /* 前兩下在字的左上、右下，之後隨機 */
    const [x, y] =
      i === 0
        ? [-0.6, -0.42]
        : i === 1
          ? [0.58, 0.36]
          : polar(0.62 + 0.3 * hashUnit(s.seed, i, 81), hashUnit(s.seed, i, 80) * TAU);
    const color = i % 2 ? s.tint.b : s.tint.a;
    ctx.save();
    ctx.translate(x * R, y * R);
    ctx.rotate(0.35 + p * 0.5);
    glow(ctx, color, R * 0.16 * s.k, () => {
      ctx.fillStyle = mix(color, '#ffffff', 0.35);
      ctx.fill(star4(R * 0.27 * size));
      ctx.fillStyle = '#ffffff';
      ctx.fill(star4(R * 0.14 * size, 0.12));
    });
    ctx.rotate(-0.95 - p * 0.5);
    const long = R * (0.4 + 0.55 * p) * size;
    const g = ctx.createLinearGradient(-long, 0, long, 0);
    g.addColorStop(0, alpha(color, 0));
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-long, -R * 0.007, long * 2, R * 0.014);
    ctx.restore();
  }
}

/** 一片飛出去的東西 */
function particle(ctx: Ctx, kind: ParticleId, r: number, color: string, i: number): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const p = new Path2D();
  switch (kind) {
    case 'spark':
      ctx.fill(i % 3 ? disc(r * 0.45) : star4(r * 1.25));
      return;
    case 'star':
      ctx.fill(
        polyPath(Array.from({ length: 10 }, (_, j) => polar(j % 2 ? r * 0.46 : r, (j / 10) * TAU))),
      );
      return;
    case 'petal':
      p.moveTo(0, r);
      p.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.8, -r, -r * 0.12, -r * 0.85);
      p.lineTo(0, -r * 0.6);
      p.lineTo(r * 0.12, -r * 0.85);
      p.bezierCurveTo(r * 0.8, -r, r * 1.1, r * 0.2, 0, r);
      ctx.fill(p);
      return;
    case 'feather':
      p.moveTo(0, r * 1.5);
      p.bezierCurveTo(-r * 0.75, r * 0.4, -r * 0.5, -r, 0, -r * 1.5);
      p.bezierCurveTo(r * 0.55, -r * 0.8, r * 0.65, r * 0.3, 0, r * 1.5);
      ctx.fill(p);
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(0, r * 2.1);
      ctx.lineTo(0, r);
      ctx.stroke();
      return;
    case 'shard':
      ctx.fill(
        polyPath([
          [0, -r * 1.3],
          [r * (0.4 + 0.4 * hashUnit(i, 1)), r * 0.2],
          [-r * 0.2, r],
          [-r * (0.3 + 0.4 * hashUnit(i, 2)), -r * 0.1],
        ]),
      );
      return;
    case 'bubble':
      ctx.lineWidth = r * 0.2;
      ctx.stroke(disc(r * 0.8));
      ctx.fill(disc(r * 0.16, -r * 0.3, -r * 0.3));
      return;
    case 'flake':
      ctx.lineWidth = r * 0.17;
      ctx.lineCap = 'round';
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * TAU;
        p.moveTo(0, 0);
        p.lineTo(...polar(r, a));
        p.moveTo(...polar(r * 0.55, a));
        p.lineTo(...polar(r * 0.85, a + 0.42));
        p.moveTo(...polar(r * 0.55, a));
        p.lineTo(...polar(r * 0.85, a - 0.42));
      }
      ctx.stroke(p);
      return;
    case 'note':
      p.ellipse(-r * 0.35, r * 0.75, r * 0.42, r * 0.3, -0.35, 0, TAU);
      ctx.fill(p);
      ctx.fillRect(-r * 0.02, -r, r * 0.13, r * 1.75);
      ctx.fill(
        polyPath([
          [0, -r],
          [r * 0.75, -r * 0.45],
          [r * 0.68, r * 0.05],
          [0, -r * 0.5],
        ]),
      );
      return;
  }
}
/** 往外噴、慢慢落下 */
export function burst(ctx: Ctx, s: Scene): void {
  const { R } = s;
  const kind = s.d.particle;
  const falls = kind === 'petal' || kind === 'feather' || kind === 'flake' || kind === 'shard';
  const life = Math.max(0.9, s.a.exit[1] - s.a.land[0]);
  const age = since(s) + 0.08;
  if (age > 0) {
    for (let i = 0; i < 46; i++) {
      const wait = 0.16 * hashUnit(s.seed, i, 90);
      const p = clamp01((age - wait) / (life * (0.45 + 0.55 * hashUnit(s.seed, i, 91))));
      if (p <= 0 || p >= 1) continue;
      const a = hashUnit(s.seed, i, 92) * TAU;
      const far =
        R * (0.95 + 0.48 * Math.sqrt(hashUnit(s.seed, i, 93)) * easeOut(Math.min(1, p * 1.5)));
      const [x, y] = polar(far, a + 0.25 * p * hashSigned(s.seed, i, 94));
      const r = R * (0.026 + 0.034 * hashUnit(s.seed, i, 95)) * (1 - p * 0.35);
      ctx.save();
      ctx.translate(
        x + (falls ? R * 0.05 * Math.sin(p * 9 + i) : 0),
        y + (falls ? R * 0.24 * p * p : 0),
      );
      ctx.rotate(i + p * 5 * hashSigned(s.seed, i, 96));
      /* 薄的東西邊飄邊翻面 */
      if (kind === 'petal' || kind === 'shard')
        ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(p * 8 + i)), 1);
      ctx.globalAlpha =
        Math.min(1, (1 - p) * 2.2) * (kind === 'spark' ? 0.6 + 0.4 * Math.sin(s.t * 18 + i) : 1);
      particle(ctx, kind, r, [s.tint.a, s.tint.hi, mix(s.tint.b, '#ffffff', 0.15)][i % 3]!, i);
      ctx.restore();
    }
  }
}
/** 墨往下滴：從形狀的下緣流下來 */
export function drips(ctx: Ctx, s: Scene): void {
  const { R } = s;
  const p0 = since(s);
  if (p0 <= 0) return;
  ctx.save();
  ctx.globalAlpha = leaving(s);
  ctx.fillStyle = mix(s.tint.a, s.tint.lo, 0.3);
  for (let i = 0; i < 9; i++) {
    const p = easeInOut(
      clamp01((p0 - 0.25 * hashUnit(s.seed, i, 100)) / (0.9 + 0.9 * hashUnit(s.seed, i, 101))),
    );
    if (p <= 0) continue;
    const x = R * (-0.72 + (i / 8) * 1.44 + 0.07 * hashSigned(s.seed, i, 102));
    const top = Math.sqrt(Math.max(0, R * R * 0.94 - x * x)) - R * 0.03;
    const w = R * (0.022 + 0.032 * hashUnit(s.seed, i, 103));
    /* 形狀中間的下緣比較低，留的空間少 */
    const len = Math.min(R * (0.14 + 0.42 * hashUnit(s.seed, i, 104)), R * 1.4 - top) * p;
    const d = new Path2D();
    d.moveTo(x - w * 1.9, top - w);
    d.quadraticCurveTo(x - w * 0.6, top + w, x - w * 0.55, top + len * 0.7);
    d.bezierCurveTo(
      x - w * 1.3,
      top + len + w * 0.6,
      x + w * 1.3,
      top + len + w * 0.6,
      x + w * 0.55,
      top + len * 0.7,
    );
    d.quadraticCurveTo(x + w * 0.6, top + w, x + w * 1.9, top - w);
    d.closePath();
    ctx.fill(d);
  }
  ctx.restore();
}

/** 裂痕：從一點往外裂；挖空成真的縫，旁邊留一道亮邊 */
export function cracks(ctx: Ctx, s: Scene): void {
  const p = easeOut(span(since(s), 0.05, 0.5));
  if (p <= 0) return;
  const { R } = s;
  const [ox, oy] = [
    R * 0.3 * hashSigned(s.seed, 1, 110),
    -R * (0.15 + 0.3 * hashUnit(s.seed, 2, 110)),
  ];
  const path = new Path2D();
  const n = 8;
  const walk = (
    x: number,
    y: number,
    a: number,
    len: number,
    w: number,
    level: number,
    id: number,
  ) => {
    const steps = 6;
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const q = i / steps;
      if (q > p) break;
      const ww = w * (1 - q) + R * 0.002;
      left.push([x + ww * Math.sin(a), y - ww * Math.cos(a)]);
      right.push([x - ww * Math.sin(a), y + ww * Math.cos(a)]);
      a += hashSigned(s.seed, id * 10 + i, 111) * 0.62;
      if (level < 2 && i > 0 && hashUnit(s.seed, id * 10 + i, 112) > 0.5)
        walk(x, y, a + (i % 2 ? 0.9 : -0.9), len * 0.4, w * 0.5, level + 1, id * 7 + i + 100);
      x += (Math.cos(a) * len) / steps;
      y += (Math.sin(a) * len) / steps;
    }
    if (left.length > 1) path.addPath(polyPath([...left, ...right.reverse()]));
  };
  for (let i = 0; i < n; i++)
    walk(
      ox,
      oy,
      (i / n) * TAU + 0.4 * hashSigned(s.seed, i, 113),
      R * (1 + 0.5 * hashUnit(s.seed, i, 114)),
      R * 0.024,
      0,
      i + 1,
    );
  ctx.save();
  ctx.strokeStyle = alpha(s.tint.hi, 0.6);
  ctx.lineWidth = R * 0.009;
  ctx.stroke(path);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.fill(path);
  ctx.restore();
}

/** 字到位的瞬間震一下 */
export function shakeAt(s: Scene): [number, number] {
  const q = since(s) - 0.1;
  if (q < 0 || q > 0.7) return [0, 0];
  const n = timeSlot(s.t, 24);
  const amp = s.R * 0.07 * Math.exp(-q * 5);
  return [hashSigned(s.seed, n, 120) * amp, hashSigned(s.seed, n, 121) * amp];
}
/** 忽明忽暗 */
export function flickerAt(s: Scene): number {
  if (since(s) < 0) return 1;
  const v = hashUnit(s.seed, timeSlot(s.t, 13), 130);
  return v < 0.22 ? 0.25 : v < 0.4 ? 0.65 : 1;
}
/** 雜訊的強度：字到位後先亂一陣，之後偶爾再來一下 */
export function glitchAt(s: Scene): number {
  const q = since(s);
  if (q < 0) return 0;
  if (q < 0.42) return 1 - q * 1.2;
  return hashUnit(s.seed, timeSlot(s.t, 5), 140) > 0.62 ? 0.55 : 0;
}
/** 把畫好的整張切成橫條錯開、挖掉一些方塊（單位是像素） */
export function glitch(from: Layer, ctx: Ctx, s: Scene, power: number): void {
  const W = from.width;
  const H = from.height;
  const n = timeSlot(s.t, 16);
  const src = from as CanvasImageSource;
  let y = 0;
  let i = 0;
  while (y < H) {
    const h = Math.max(2, Math.round(H * (0.012 + 0.07 * hashUnit(s.seed, n, i + 200))));
    const move = hashUnit(s.seed, n, i + 300) < 0.45 * power;
    const dx = move ? Math.round(hashSigned(s.seed, n, i + 400) * W * 0.07 * power) : 0;
    if (dx) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(src, 0, y, W, h, dx * 2, y, W, h);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(src, 0, y, W, h, dx, y, W, h);
    y += h;
    i++;
  }
  /* 字的附近掉一些方塊，像壞掉的畫面 */
  const u = Math.max(2, Math.round(H * 0.011));
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  for (let j = 0; j < 90 * power; j++) {
    const x = Math.round((W * (0.5 + 0.27 * hashSigned(s.seed, n, j + 500))) / u) * u;
    const yy = Math.round((H * (0.5 + 0.13 * hashSigned(s.seed, n, j + 900))) / u) * u;
    ctx.fillRect(x, yy, u * (1 + (j % 3)), u);
  }
  ctx.restore();
}
