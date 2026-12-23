/** 雪、雨、花瓣、散景、煙、整個畫面的光與雜點、連線；t 是一輪的進度，頭尾接得起來 */

import { clamp, lerp, rng, step } from '@/core/artlib/photo/plate';
import { makeCanvas } from '@/core/image';
import type { FallStyle } from '../model';
import { type Ctx, type Layer, layer, rgba, speckle } from './base';

const TAU = Math.PI * 2;
const COUNT: Record<FallStyle, number> = {
  snow: 5,
  rain: 5,
  petal: 1.2,
  ember: 2.2,
  dust: 4,
  bokeh: 0.7,
  bubble: 1,
  feather: 0.5,
  paper: 0.8,
};
const wrap1 = (v: number) => ((v % 1) + 1) % 1;

export function drawFall(
  ctx: Ctx,
  o: {
    style: FallStyle;
    w: number;
    h: number;
    a: string;
    b: string;
    amount: number;
    power: number;
    seed: number;
    times: number;
  },
  t: number,
): void {
  const { w, h, a, b, style, times } = o;
  const r = rng(o.seed * 7 + 3);
  const n = Math.round(
    COUNT[style] * (6 + o.amount * 1.4) * Math.max(0.25, Math.min(1.6, (w * h) / 2_000_000)),
  );
  const size = 0.5 + o.power / 60;
  const up = style === 'ember' || style === 'bubble';
  for (let i = 0; i < n; i++) {
    const x0 = r();
    const y0 = r();
    const deep = r();
    const q1 = r();
    const q2 = r();
    /* 近的大、快（整數圈，才接得起來） */
    const laps =
      style === 'rain'
        ? times * 3 + Math.floor(deep * 3)
        : style === 'dust' || style === 'bokeh'
          ? 0
          : times * (deep > 0.72 ? 2 : 1);
    const sway = Math.sin(TAU * (t * (1 + Math.floor(q1 * 2)) + q2));
    let y = wrap1(y0 + (up ? -1 : 1) * laps * t);
    let x = x0 + sway * (style === 'rain' ? 0 : 0.012 + 0.02 * q1);
    if (style === 'dust' || style === 'bokeh') y += Math.cos(TAU * (t + q1)) * 0.012;
    if (style === 'rain') x = wrap1(x0 - y * 0.06);
    x *= w;
    y = lerp(-0.08, 1.08, y) * h;
    ctx.save();
    switch (style) {
      case 'snow': {
        const s = (0.8 + deep ** 3 * 7) * size;
        ctx.globalAlpha *= 0.35 + deep * 0.65;
        if (s > 4.5) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, s * 1.5);
          g.addColorStop(0, a);
          g.addColorStop(0.5, rgba(a, 0.7));
          g.addColorStop(1, rgba(a, 0));
          ctx.fillStyle = g;
          ctx.fillRect(x - s * 1.5, y - s * 1.5, s * 3, s * 3);
        } else {
          ctx.fillStyle = a;
          ctx.beginPath();
          ctx.arc(x, y, s, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case 'rain': {
        const L = (24 + deep * 80) * size;
        ctx.globalAlpha *= 0.16 + deep * 0.4;
        ctx.strokeStyle = a;
        ctx.lineWidth = 0.7 + deep * 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - L * 0.1, y + L);
        ctx.stroke();
        break;
      }
      case 'petal': {
        const s = (7 + deep * 16) * size;
        const spin = TAU * (t * (1 + Math.floor(q2 * 2)) + q1);
        ctx.translate(x, y);
        ctx.rotate(spin);
        ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(spin + q2 * 3)));
        ctx.fillStyle = q2 < 0.3 ? b : a;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.9, -s * 0.7, s * 0.7, s * 0.6, 0, s);
        ctx.bezierCurveTo(-s * 0.7, s * 0.6, -s * 0.9, -s * 0.7, -s * 0.12, -s * 0.72);
        ctx.fill();
        break;
      }
      case 'ember': {
        const s = (0.9 + deep ** 2 * 3.4) * size;
        ctx.globalAlpha *=
          (0.4 + 0.6 * Math.abs(Math.sin(TAU * (t * 2 + q1)))) * clamp(y / h + 0.25);
        ctx.fillStyle = deep > 0.6 ? b : a;
        ctx.shadowColor = a;
        ctx.shadowBlur = s * 4;
        ctx.beginPath();
        ctx.ellipse(x, y, s * 0.7, s * 1.3, sway * 0.6, 0, TAU);
        ctx.fill();
        break;
      }
      case 'dust': {
        const s = (0.5 + deep ** 4 * 3.4) * size;
        ctx.globalAlpha *= 0.25 + 0.7 * Math.abs(Math.sin(TAU * (t + q1)));
        ctx.fillStyle = a;
        ctx.beginPath();
        ctx.arc(x, y, s, 0, TAU);
        ctx.fill();
        break;
      }
      case 'bokeh': {
        const s = (14 + deep ** 2 * 90) * size;
        ctx.globalAlpha *= (0.1 + q1 * 0.32) * (0.7 + 0.3 * Math.sin(TAU * (t + q2)));
        const c = q2 < 0.35 ? b : a;
        const g = ctx.createRadialGradient(x, y, 0, x, y, s);
        g.addColorStop(0, rgba(c, 0.55));
        g.addColorStop(0.82, rgba(c, 0.75));
        g.addColorStop(0.93, rgba(c, 0.95));
        g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - s, y - s, s * 2, s * 2);
        break;
      }
      case 'bubble': {
        const s = (3 + deep ** 3 * 34) * size;
        ctx.globalAlpha *= 0.75;
        ctx.strokeStyle = a;
        ctx.lineWidth = Math.max(0.8, s * 0.07);
        const g = ctx.createRadialGradient(x + s * 0.2, y + s * 0.2, s * 0.3, x, y, s);
        g.addColorStop(0, rgba(a, 0));
        g.addColorStop(1, rgba(a, 0.32));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, s * 0.72, 3.5, 4.4);
        ctx.stroke();
        break;
      }
      case 'feather': {
        const s = (24 + deep * 44) * size;
        ctx.translate(x, y);
        ctx.rotate(sway * 0.9 + q1 * TAU);
        ctx.fillStyle = q2 < 0.3 ? b : a;
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.bezierCurveTo(-s * 0.4, -s * 0.36, s * 0.6, -s * 0.34, s, -s * 0.03);
        ctx.bezierCurveTo(s * 0.5, s * 0.2, -s * 0.4, s * 0.24, -s, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = s * 0.02;
        ctx.beginPath();
        ctx.moveTo(-s * 1.1, s * 0.02);
        ctx.quadraticCurveTo(0, -s * 0.06, s * 0.9, -s * 0.03);
        for (const u of [-0.3, 0.05, 0.4]) {
          ctx.moveTo(s * u, -s * 0.05);
          ctx.lineTo(s * (u + 0.24), -s * 0.36);
          ctx.moveTo(s * u, 0);
          ctx.lineTo(s * (u + 0.2), s * 0.3);
        }
        ctx.stroke();
        break;
      }
      default: {
        const s = (8 + deep * 26) * size;
        const spin = TAU * (t * (1 + Math.floor(q2 * 2)) + q1);
        ctx.translate(x, y);
        ctx.rotate(spin);
        ctx.scale(1, Math.max(0.08, Math.abs(Math.cos(spin * 1 + q2 * 6))));
        ctx.fillStyle = q2 < 0.4 ? b : a;
        ctx.beginPath();
        ctx.moveTo(-s * (0.5 + q1 * 0.3), -s * 0.4);
        ctx.lineTo(s * 0.6, -s * (0.3 + q2 * 0.3));
        ctx.lineTo(s * (0.4 + q1 * 0.3), s * 0.45);
        ctx.lineTo(-s * 0.6, s * (0.2 + q2 * 0.4));
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/* ---------- 煙 ---------- */

let fogTile: Layer | null = null;
/** 四邊接得起來的霧（256 × 256，只有不透明度） */
function fog(): Layer {
  if (fogTile) return fogTile;
  const n = 256;
  const v = new Float32Array(n * n);
  let sum = 0;
  let amp = 1;
  for (let cells = 3; cells <= 48; cells *= 2) {
    const r = rng(cells + 11);
    const g = Float32Array.from({ length: cells * cells }, () => r());
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x / n) * cells;
        const w = (y / n) * cells;
        const i = Math.floor(u);
        const j = Math.floor(w);
        const fx = step(0, 1, u - i);
        const fy = step(0, 1, w - j);
        const at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)]!;
        v[y * n + x]! +=
          amp *
          lerp(lerp(at(i, j), at(i + 1, j), fx), lerp(at(i, j + 1), at(i + 1, j + 1), fx), fy);
      }
    sum += amp;
    amp *= 0.55;
  }
  const c = makeCanvas(n, n);
  const ctx = c.getContext('2d') as Ctx;
  const img = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    img.data[i * 4] = 255;
    img.data[i * 4 + 1] = 255;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = step(0.4, 0.78, v[i]! / sum) * 255;
  }
  ctx.putImageData(img, 0, 0);
  fogTile = c;
  return c;
}
export function drawSmoke(
  ctx: Ctx,
  o: {
    style: string;
    w: number;
    h: number;
    a: string;
    amount: number;
    seed: number;
    times: number;
  },
  t: number,
  k: number,
): void {
  const { w, h, a } = o;
  /* 煙本來就糊，畫小一點省時間 */
  const { canvas, ctx: c } = layer(w, h, Math.min(k, 480 / Math.max(w, h)));
  const tile = fog();
  const up = o.style === 'plume';
  const fill = (scale: number, dx: number, dy: number, alpha: number) => {
    const p = c.createPattern(tile as CanvasImageSource, 'repeat')!;
    p.setTransform(new DOMMatrix([scale * (up ? 0.7 : 1.5), 0, 0, scale, dx, dy]));
    c.globalAlpha = alpha;
    c.fillStyle = p;
    c.fillRect(0, 0, w, h);
  };
  const s = Math.max(1.4, Math.min(w, h) / 190);
  const go = t * o.times * 256;
  const off = o.seed * 61;
  if (up) {
    fill(s, off, -go * s, 0.9);
    fill(s * 1.6, off * 2, -go * s * 1.6 + 90, 0.7);
  } else {
    fill(s, (go * s * 1.5 + off) % (256 * s * 1.5), off, 0.85);
    fill(s * 1.7, -go * s * 1.7 * 1.5 + off, off * 3, 0.65);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = a;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in';
  const edge = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stops: readonly (readonly [number, number])[],
  ) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    for (const [at, v] of stops) g.addColorStop(at, `rgba(0,0,0,${v})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };
  if (up) {
    edge(0, 0, 0, h, [
      [0, 0],
      [0.35, 0.7],
      [0.85, 1],
      [1, 0],
    ]);
    edge(0, 0, w, 0, [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ]);
  } else {
    edge(0, 0, 0, h, [
      [0, 0],
      [0.5, 0.9],
      [0.72, 1],
      [1, 0],
    ]);
    edge(0, 0, w, 0, [
      [0, 0],
      [0.18, 1],
      [0.82, 1],
      [1, 0],
    ]);
  }
  ctx.save();
  ctx.globalAlpha *= clamp(0.15 + o.amount / 90);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas as CanvasImageSource, 0, 0, w, h);
  ctx.restore();
}

/* ---------- 整個畫面的光與雜點 ---------- */

export function drawWash(
  ctx: Ctx,
  o: { style: string; w: number; h: number; a: string; amount: number; seed: number },
): void {
  const { w, h, a } = o;
  const q = o.amount / 100;
  switch (o.style) {
    case 'vignette': {
      ctx.save();
      ctx.scale(w / 2, h / 2);
      const g = ctx.createRadialGradient(1, 1, 0.25 + (1 - q) * 0.6, 1, 1, 1.42);
      g.addColorStop(0, rgba(a, 0));
      g.addColorStop(1, rgba(a, Math.min(1, 0.35 + q * 0.75)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 2, 2);
      ctx.restore();
      break;
    }
    case 'grain':
      ctx.save();
      ctx.globalAlpha *= q * 0.75;
      ctx.fillStyle = ctx.createPattern(speckle() as CanvasImageSource, 'repeat')!;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    case 'scan':
      ctx.fillStyle = rgba(a, 0.08 + q * 0.4);
      for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1.8);
      break;
    case 'rise':
    case 'drop': {
      const up = o.style === 'rise';
      const g = ctx.createLinearGradient(0, up ? h : 0, 0, up ? 0 : h);
      g.addColorStop(0, a);
      g.addColorStop(0.25, rgba(a, 0.72));
      g.addColorStop(0.6, rgba(a, 0.22));
      g.addColorStop(1, rgba(a, 0));
      ctx.save();
      ctx.globalAlpha *= 0.2 + q * 0.8;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }
    case 'rays': {
      const r = rng(o.seed);
      const { canvas, ctx: c } = layer(w, h, 160 / Math.max(w, h));
      for (let i = 0; i < 9; i++) {
        const x = r() * w * 1.1;
        const s = w * (0.015 + r() * 0.07);
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, rgba(a, (0.25 + r() * 0.5) * (0.3 + q)));
        g.addColorStop(1, rgba(a, 0));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + s, 0);
        c.lineTo(x + s * 2.6 - h * 0.35, h);
        c.lineTo(x - s * 1.2 - h * 0.35, h);
        c.fill();
      }
      ctx.save();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas as CanvasImageSource, 0, 0, w, h);
      ctx.restore();
      break;
    }
    default: {
      ctx.save();
      ctx.scale(w / 2, h / 2);
      const g = ctx.createRadialGradient(1, 1, 0, 1, 1, 1);
      g.addColorStop(0, rgba(a, Math.min(1, 0.2 + q * 0.8)));
      g.addColorStop(0.5, rgba(a, 0.32 * (0.2 + q)));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 2, 2);
      ctx.restore();
    }
  }
}

/* ---------- 連線 ---------- */

export function drawNet(
  ctx: Ctx,
  o: {
    style: string;
    w: number;
    h: number;
    a: string;
    c: string;
    line: number;
    amount: number;
    seed: number;
  },
  t: number,
): void {
  const { w, h, a, c, line: n, style } = o;
  const r = rng(o.seed * 5 + 1);
  ctx.strokeStyle = a;
  ctx.fillStyle = a;
  ctx.lineWidth = Math.max(0.8, n * 0.5);
  if (style === 'orbit') {
    const count = Math.max(2, Math.round(2 + o.amount / 18));
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < count; i++) {
      const q = (i + 1) / count;
      const tilt = (r() - 0.5) * 0.35;
      ctx.beginPath();
      ctx.ellipse(0, 0, (w / 2) * q, (h / 2) * q, tilt, 0, TAU);
      ctx.setLineDash(i % 2 ? [n * 2, n * 3] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      const p = TAU * (t * (i % 2 ? -1 : 1) + r());
      const x = Math.cos(p) * (w / 2) * q;
      const y = Math.sin(p) * (h / 2) * q;
      ctx.beginPath();
      ctx.arc(
        x * Math.cos(tilt) - y * Math.sin(tilt),
        x * Math.sin(tilt) + y * Math.cos(tilt),
        n * (1.2 + r() * 2.4),
        0,
        TAU,
      );
      ctx.fill();
    }
    return;
  }
  if (style === 'fan') {
    const count = Math.max(6, Math.round(8 + o.amount * 0.7));
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const q = (i / count) * TAU;
      const e = 0.16 + r() * 0.3;
      ctx.moveTo(w / 2 + (Math.cos(q) * w * e) / 2, h / 2 + (Math.sin(q) * h * e) / 2);
      ctx.lineTo(w / 2 + (Math.cos(q) * w) / 2, h / 2 + (Math.sin(q) * h) / 2);
    }
    ctx.stroke();
    return;
  }
  const count = Math.max(4, Math.round(4 + o.amount / 7));
  const pts = Array.from({ length: count }, (_, i) => {
    const x = style === 'thread' ? (i + 0.2 + r() * 0.6) / count : r();
    return [n * 2 + x * (w - n * 4), n * 2 + r() * (h - n * 4)] as const;
  });
  if (style === 'net') pts.sort((p, q) => p[0] - q[0]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  /* 星座：幾顆再多連一條 */
  for (let i = 0; i + 2 < count; i += 3) {
    ctx.moveTo(...(pts[i] as [number, number]));
    ctx.lineTo(...(pts[i + 2] as [number, number]));
  }
  if (style === 'thread') {
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(1.2, n * 0.7);
  }
  ctx.stroke();
  pts.forEach(([x, y], i) => {
    const s = n * (0.9 + r() * 1.6);
    if (style === 'thread') {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, n * 1.9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.7);
      ctx.beginPath();
      ctx.arc(x - n * 0.6, y - n * 0.6, n * 0.6, 0, TAU);
      ctx.fill();
      return;
    }
    ctx.save();
    ctx.globalAlpha *= 0.55 + 0.45 * Math.sin(TAU * (t + i / count));
    ctx.beginPath();
    ctx.arc(x, y, s * 2.4, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  });
}
