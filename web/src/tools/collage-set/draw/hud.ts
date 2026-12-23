/** 散落在畫面上的小裝飾（大括號、準星、儀表、和風紋樣…）；t 是一輪的進度，有些會動 */

import { rng } from '@/core/artlib/photo/plate';
import type { Hud } from '../model';
import { type Ctx, rgba } from './base';

export interface HudSpec {
  w: number;
  h: number;
  a: string;
  b: string;
  c: string;
  line: number;
  amount: number;
  seed: number;
  text: string;
  small: string;
  /** 0～1 */
  t: number;
}
/** 會跟著時間變的（其他的只要畫一次） */
export const LIVE_HUDS: readonly Hud[] = [
  'radar',
  'gauge',
  'wave',
  'bars',
  'dial',
  'code',
  'hazard',
];
const TAU = Math.PI * 2;

function spark(ctx: Ctx, x: number, y: number, r: number, thin = 0.12): void {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const q = a + Math.PI / 4;
    if (!i) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    const e = a + Math.PI / 2;
    ctx.quadraticCurveTo(
      x + Math.cos(q) * r * thin,
      y + Math.sin(q) * r * thin,
      x + Math.cos(e) * r,
      y + Math.sin(e) * r,
    );
  }
  ctx.fill();
}
const fitText = (
  ctx: Ctx,
  text: string,
  max: number,
  size: number,
  small: string,
  weight = 600,
): number => {
  ctx.font = `${weight} ${size}px ${small}`;
  const w = ctx.measureText(text).width;
  const s = w > max ? (size * max) / w : size;
  ctx.font = `${weight} ${s}px ${small}`;
  return s;
};

export const HUD_DRAW: Record<Hud, (ctx: Ctx, o: HudSpec) => void> = {
  brace: (ctx, { w, h, line }) => {
    ctx.lineWidth = line;
    ctx.beginPath();
    const q = Math.min(w, h * 0.25);
    ctx.moveTo(w, 0);
    ctx.bezierCurveTo(w * 0.35, 0, w * 0.5, q * 0.5, w * 0.5, q);
    ctx.lineTo(w * 0.5, h / 2 - q);
    ctx.bezierCurveTo(w * 0.5, h / 2 - q * 0.3, w * 0.3, h / 2, 0, h / 2);
    ctx.bezierCurveTo(w * 0.3, h / 2, w * 0.5, h / 2 + q * 0.3, w * 0.5, h / 2 + q);
    ctx.lineTo(w * 0.5, h - q);
    ctx.bezierCurveTo(w * 0.5, h - q * 0.5, w * 0.35, h, w, h);
    ctx.stroke();
  },
  corners: (ctx, { w, h, line, amount }) => {
    const L = (Math.min(w, h) * (10 + amount * 0.6)) / 100;
    ctx.lineWidth = line;
    ctx.beginPath();
    for (const [x, y, u, v] of [
      [0, 0, 1, 1],
      [w, 0, -1, 1],
      [w, h, -1, -1],
      [0, h, 1, -1],
    ] as const) {
      ctx.moveTo(x + u * L, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + v * L);
    }
    ctx.stroke();
  },
  angle: (ctx, { w, h, line }) => {
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.stroke();
    ctx.fillRect(line * 2.4, line * 2.4, Math.min(w, h) * 0.12, Math.min(w, h) * 0.12);
  },
  tri: (ctx, { w, h }) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(0, h);
    ctx.fill();
  },
  tris: (ctx, { w, h, amount }) => {
    const n = Math.max(2, Math.round(3 + amount / 12));
    const q = w / n;
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = 1 - (i / n) * 0.75;
      ctx.beginPath();
      ctx.moveTo(i * q, 0);
      ctx.lineTo(i * q + q * 0.8, h / 2);
      ctx.lineTo(i * q, h);
      ctx.fill();
    }
  },
  slashes: (ctx, { w, h, amount }) => {
    const n = Math.max(2, Math.round(3 + amount / 6));
    const q = (w - h * 0.5) / n;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * q + h * 0.5, 0);
      ctx.lineTo(i * q + h * 0.5 + q * 0.45, 0);
      ctx.lineTo(i * q + q * 0.45, h);
      ctx.lineTo(i * q, h);
      ctx.fill();
    }
  },
  chevrons: (ctx, { w, h, line, amount }) => {
    const n = Math.max(2, Math.round(2 + amount / 14));
    const q = (w - h / 2) / n;
    ctx.lineWidth = line;
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = 0.25 + (0.75 * (i + 1)) / n;
      ctx.beginPath();
      ctx.moveTo(i * q, 0);
      ctx.lineTo(i * q + h / 2, h / 2);
      ctx.lineTo(i * q, h);
      ctx.stroke();
    }
  },
  boxx: (ctx, { w, h, line }) => {
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.rect(line / 2, line / 2, w - line, h - line);
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
  },
  xs: (ctx, { w, h, line, amount }) => {
    const n = Math.max(1, Math.round(1 + amount / 14));
    const q = Math.min(h, w / n);
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = n > 1 ? ((w - q) * i) / (n - 1) : (w - q) / 2;
      const y = (h - q) / 2;
      ctx.moveTo(x + q * 0.15, y + q * 0.15);
      ctx.lineTo(x + q * 0.85, y + q * 0.85);
      ctx.moveTo(x + q * 0.85, y + q * 0.15);
      ctx.lineTo(x + q * 0.15, y + q * 0.85);
    }
    ctx.stroke();
  },
  plus: (ctx, { w, h, line, amount }) => {
    const step = 26 + (100 - amount) * 0.9;
    const cols = Math.max(1, Math.round(w / step));
    const rows = Math.max(1, Math.round(h / step));
    const r = step * 0.16;
    ctx.lineWidth = line * 0.7;
    ctx.beginPath();
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = ((i + 0.5) * w) / cols;
        const y = ((j + 0.5) * h) / rows;
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r);
        ctx.lineTo(x, y + r);
      }
    ctx.stroke();
  },
  dots: (ctx, { w, h, line, amount }) => {
    const step = 10 + (100 - amount) * 0.5;
    const cols = Math.max(1, Math.round(w / step));
    const rows = Math.max(1, Math.round(h / step));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        ctx.beginPath();
        ctx.arc(((i + 0.5) * w) / cols, ((j + 0.5) * h) / rows, line * 0.7, 0, TAU);
        ctx.fill();
      }
  },
  cross: (ctx, { w, h, line }) => {
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, TAU);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.setLineDash([r * 0.05, r * 0.05]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, line * 0.9), 0, TAU);
    ctx.fill();
  },
  radar: (ctx, { w, h, line, a, t, seed }) => {
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    ctx.lineWidth = Math.max(1, line * 0.6);
    for (const q of [1, 0.7, 0.4]) {
      ctx.globalAlpha = q === 1 ? 1 : 0.45;
      ctx.beginPath();
      ctx.arc(0, 0, r * q * 0.94, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(-r * 0.94, 0);
    ctx.lineTo(r * 0.94, 0);
    ctx.moveTo(0, -r * 0.94);
    ctx.lineTo(0, r * 0.94);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const q = (i / 72) * TAU;
      const L = i % 6 ? 0.03 : 0.07;
      ctx.moveTo(Math.cos(q) * r * 0.94, Math.sin(q) * r * 0.94);
      ctx.lineTo(Math.cos(q) * r * (0.94 - L), Math.sin(q) * r * (0.94 - L));
    }
    ctx.stroke();
    const head = t * TAU - Math.PI / 2;
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = rgba(a, (0.5 * (28 - i)) / 28);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.94, head - (i + 1) * 0.045, head - i * 0.045);
      ctx.fill();
    }
    const rand = rng(seed);
    for (let i = 0; i < 5; i++) {
      const q = rand() * TAU;
      const d = r * (0.2 + rand() * 0.62);
      const age = ((((head - q) / TAU) % 1) + 1) % 1;
      ctx.fillStyle = rgba(a, 1 - age * 0.9);
      ctx.beginPath();
      ctx.arc(Math.cos(q) * d, Math.sin(q) * d, Math.max(2, r * 0.03), 0, TAU);
      ctx.fill();
    }
  },
  gauge: (ctx, { w, h, line, a, c, t, amount }) => {
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    const from = Math.PI * 0.75;
    const all = Math.PI * 1.5;
    const v = amount / 100 + Math.sin(t * TAU) * 0.035 + Math.sin(t * TAU * 3) * 0.012;
    ctx.lineWidth = Math.max(1, line * 0.7);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const q = from + (all * i) / 40;
      const L = i % 5 ? 0.07 : 0.15;
      ctx.moveTo(Math.cos(q) * r * 0.96, Math.sin(q) * r * 0.96);
      ctx.lineTo(Math.cos(q) * r * (0.96 - L), Math.sin(q) * r * (0.96 - L));
    }
    ctx.stroke();
    ctx.lineWidth = r * 0.09;
    ctx.strokeStyle = rgba(a, 0.22);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, from, from + all);
    ctx.stroke();
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, from, from + all * Math.min(1, Math.max(0, v)));
    ctx.stroke();
    const q = from + all * v;
    ctx.strokeStyle = a;
    ctx.lineWidth = Math.max(1.5, line);
    ctx.beginPath();
    ctx.moveTo(-Math.cos(q) * r * 0.12, -Math.sin(q) * r * 0.12);
    ctx.lineTo(Math.cos(q) * r * 0.6, Math.sin(q) * r * 0.6);
    ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.07, 0, TAU);
    ctx.fill();
  },
  ruler: (ctx, { w, h, line }) => {
    const long = Math.max(w, h);
    const across = Math.min(w, h);
    if (h > w) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.lineWidth = Math.max(1, line * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(long, 0);
    const n = Math.round(long / 9);
    for (let i = 0; i <= n; i++) {
      const x = (long * i) / n;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, across * (i % 10 ? (i % 5 ? 0.35 : 0.6) : 1));
    }
    ctx.stroke();
  },
  barcode: (ctx, { w, h, seed, text, small }) => {
    const r = rng(seed);
    const s = text ? h * 0.2 : 0;
    let x = 0;
    while (x < w) {
      const q = (1 + Math.floor(r() * 4)) * (w / 170);
      ctx.fillRect(x, 0, Math.min(q, w - x), h - s * 1.2);
      x += q + (1 + Math.floor(r() * 3)) * (w / 170);
    }
    if (text) {
      fitText(ctx, text, w, s, small);
      ctx.textBaseline = 'bottom';
      ctx.fillText(text, 0, h);
    }
  },
  code: (ctx, { w, h, seed, text, small, t }) => {
    const r = rng(seed);
    const lines = text ? text.split('\n') : [];
    const size = lines.length ? h / lines.length / 1.35 : 15;
    const rows = Math.max(1, Math.floor(h / (size * 1.35)));
    const cols = Math.floor(w / (size * 0.62));
    ctx.font = `500 ${size}px ${small}`;
    ctx.textBaseline = 'top';
    const head = Math.floor(t * rows);
    for (let j = 0; j < rows; j++) {
      let s = lines[j] ?? '';
      if (!lines.length) {
        const n = Math.floor(cols * (0.35 + r() * 0.65));
        for (let i = 0; i < n; i++)
          s += r() < 0.16 ? ' ' : '0123456789ABCDEF:/.-'[Math.floor(r() * 20)];
      }
      ctx.globalAlpha = lines.length ? 1 : j === head ? 1 : 0.5;
      ctx.fillText(s, 0, j * size * 1.35, w);
    }
  },
  table: (ctx, { w, h, line, a, c, seed, small, amount }) => {
    const rows = Math.max(3, Math.round(3 + amount / 12));
    const r = rng(seed);
    const q = h / rows;
    ctx.lineWidth = Math.max(1, line * 0.4);
    ctx.font = `600 ${q * 0.48}px ${small}`;
    ctx.textBaseline = 'middle';
    const keys = [
      'TEMP',
      'DEPTH',
      'SAN',
      'NOISE',
      'PULSE',
      'LIGHT',
      'RISK',
      'HOUR',
      'DIST',
      'MASS',
      'CODE',
    ];
    for (let i = 0; i < rows; i++) {
      const y = i * q;
      ctx.strokeStyle = rgba(a, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, y + q);
      ctx.lineTo(w, y + q);
      ctx.stroke();
      ctx.fillStyle = a;
      ctx.textAlign = 'left';
      ctx.fillText(keys[i % keys.length]!, 0, y + q / 2);
      const v = r();
      ctx.fillStyle = rgba(a, 0.25);
      ctx.fillRect(w * 0.42, y + q * 0.38, w * 0.38, q * 0.24);
      ctx.fillStyle = i === 2 ? c : a;
      ctx.fillRect(w * 0.42, y + q * 0.38, w * 0.38 * v, q * 0.24);
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(v * 99)).padStart(2, '0'), w, y + q / 2);
    }
  },
  wave: (ctx, { w, h, line, seed, t }) => {
    const r = rng(seed);
    const p = Array.from(
      { length: 5 },
      (_, i) => [1 + i * 2, r() * TAU, 1 / (i + 1.2), 1 + (i % 3)] as const,
    );
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const u = x / w;
      let y = 0;
      for (const [f, o, q, s] of p) y += Math.sin(u * TAU * f + o + t * TAU * s) * q;
      const v = h / 2 + y * h * 0.2 * Math.sin(u * Math.PI);
      if (x) ctx.lineTo(x, v);
      else ctx.moveTo(x, v);
    }
    ctx.stroke();
  },
  bars: (ctx, { w, h, seed, t, amount }) => {
    const n = Math.round(10 + amount * 0.6);
    const r = rng(seed);
    const q = w / n;
    for (let i = 0; i < n; i++) {
      const o = r() * TAU;
      const v =
        0.12 +
        Math.abs(Math.sin((i / n) * Math.PI)) *
          (0.35 + 0.5 * Math.abs(Math.sin(o + t * TAU * (1 + (i % 2)))));
      ctx.fillRect(i * q, h - h * v, q * 0.6, h * v);
    }
  },
  spark: (ctx, { w, h }) => {
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    spark(ctx, 0, 0, 1, 0.1);
  },
  sparks: (ctx, { w, h, seed, amount }) => {
    const r = rng(seed);
    const n = Math.round(4 + amount / 5);
    for (let i = 0; i < n; i++) {
      const q = Math.min(Math.min(w, h) * 0.2, 7 + r() ** 4 * 62);
      ctx.globalAlpha = 0.45 + r() * 0.55;
      spark(ctx, q + r() * (w - q * 2), q + r() * (h - q * 2), q, 0.1);
    }
  },
  arrow: (ctx, { w, h, line }) => {
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w - h / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w - h / 2, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(line * 1.5, h / 2, line * 1.8, 0, TAU);
    ctx.fill();
  },
  ringtext: (ctx, { w, h, text, small, line }) => {
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    const s = r * 0.17;
    const base = `${text || 'THE LAST NIGHT'} · `;
    ctx.font = `600 ${s}px ${small}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const one = ctx.measureText(base).width;
    const around = TAU * r * 0.88;
    const n = Math.max(1, Math.round(around / one));
    const chars = [...base.repeat(n)];
    const wide = chars.map((c) => ctx.measureText(c).width);
    const k = around / wide.reduce((p, q) => p + q, 0);
    let at = 0;
    chars.forEach((c, i) => {
      const q = ((at + (wide[i]! * k) / 2) / around) * TAU - Math.PI / 2;
      at += wide[i]! * k;
      ctx.save();
      ctx.rotate(q + Math.PI / 2);
      ctx.fillText(c, 0, -r * 0.88);
      ctx.restore();
    });
    ctx.lineWidth = Math.max(1, line * 0.5);
    for (const q of [0.995, 0.76]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * q, 0, TAU);
      ctx.stroke();
    }
  },
  hazard: (ctx, { w, h, b, t }) => {
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.fillStyle = b;
    const q = h * 1.1;
    for (let x = -q * 3 + t * q * 2; x < w + h; x += q * 2) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.lineTo(x + h + q, 0);
      ctx.lineTo(x + q, h);
      ctx.fill();
    }
  },
  dial: (ctx, { w, h, line, t, small }) => {
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(0, 0, r - line, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, line * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, TAU);
    for (let i = 0; i < 60; i++) {
      const q = (i / 60) * TAU;
      ctx.moveTo(Math.cos(q) * r * 0.86, Math.sin(q) * r * 0.86);
      ctx.lineTo(Math.cos(q) * r * (i % 5 ? 0.82 : 0.76), Math.sin(q) * r * (i % 5 ? 0.82 : 0.76));
    }
    ctx.stroke();
    ctx.font = `600 ${r * 0.17}px ${small}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => {
      const q = (i / 12) * TAU - Math.PI / 2;
      ctx.save();
      ctx.translate(Math.cos(q) * r * 0.62, Math.sin(q) * r * 0.62);
      ctx.rotate(q + Math.PI / 2);
      ctx.fillText(s, 0, 0);
      ctx.restore();
    });
    for (const [q, L, s] of [
      [t * TAU - 1, 0.46, 1.6],
      [-t * TAU * 2 + 2.2, 0.72, 0.9],
    ] as const) {
      ctx.lineWidth = line * s;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(q) * r * 0.12, -Math.sin(q) * r * 0.12);
      ctx.lineTo(Math.cos(q) * r * L, Math.sin(q) * r * L);
      ctx.stroke();
    }
  },
  moons: (ctx, { w, h, line, a }) => {
    const n = 7;
    const q = w / n;
    const r = Math.min(q * 0.38, h / 2 - line);
    ctx.lineWidth = Math.max(1, line * 0.5);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * q;
      const y = h / 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
      const p = i / (n - 1);
      const s = Math.cos(p * Math.PI * 2);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, p > 0.5);
      ctx.ellipse(x, y, r * Math.abs(s), r, 0, Math.PI / 2, -Math.PI / 2, p <= 0.5 ? s > 0 : s < 0);
      if (i && i < n - 1) ctx.fill();
    }
  },
  divider: (ctx, { w, h, line }) => {
    const y = h / 2;
    const r = h * 0.36;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w / 2 - r * 2.2, y);
    ctx.moveTo(w / 2 + r * 2.2, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    spark(ctx, w / 2, y, r, 0.18);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2 + s * r * 1.6, y);
      ctx.rotate(Math.PI / 4);
      const q = r * 0.32;
      ctx.fillRect(-q / 2, -q / 2, q, q);
      ctx.restore();
    }
  },
  flourish: (ctx, { w, h, line }) => {
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.translate(w / 2, h / 2);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale((s * w) / 200, h / 60);
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.bezierCurveTo(24, -34, 52, 24, 72, 2);
      ctx.bezierCurveTo(84, -12, 66, -26, 58, -12);
      ctx.moveTo(40, -2);
      ctx.bezierCurveTo(58, -28, 82, -20, 98, -2);
      ctx.moveTo(26, -6);
      ctx.bezierCurveTo(30, 18, 48, 28, 60, 18);
      ctx.bezierCurveTo(68, 8, 54, 4, 50, 12);
      ctx.restore();
      ctx.stroke();
    }
    spark(ctx, 0, 0, h * 0.2, 0.2);
  },
  seigaiha: (ctx, { w, h, line, amount }) => {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    const r = 18 + amount * 0.6;
    ctx.lineWidth = Math.max(1, line * 0.55);
    for (let y = 0, j = 0; y < h + r * 2; y += r * 0.5, j++)
      for (let x = j % 2 ? 0 : -r; x < w + r; x += r * 2) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI, TAU);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fill();
        ctx.restore();
        for (const q of [1, 0.7, 0.4]) {
          ctx.beginPath();
          ctx.arc(x, y, r * q, Math.PI, TAU);
          ctx.stroke();
        }
      }
  },
  asanoha: (ctx, { w, h, line, amount }) => {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    const s = 26 + amount * 0.7;
    const H = (s * Math.sqrt(3)) / 2;
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.beginPath();
    for (let j = -1; j * H < h + H; j++)
      for (let i = -1; i * s < w + s * 2; i++) {
        const x = i * s + (j % 2 ? s / 2 : 0);
        const y = j * H;
        for (const up of [true, false]) {
          const p = up
            ? [
                [x, y],
                [x + s, y],
                [x + s / 2, y + H],
              ]
            : [
                [x + s / 2, y + H],
                [x + s, y],
                [x + s * 1.5, y + H],
              ];
          const cx = (p[0]![0]! + p[1]![0]! + p[2]![0]!) / 3;
          const cy = (p[0]![1]! + p[1]![1]! + p[2]![1]!) / 3;
          for (let q = 0; q < 3; q++) {
            ctx.moveTo(p[q]![0]!, p[q]![1]!);
            ctx.lineTo(p[(q + 1) % 3]![0]!, p[(q + 1) % 3]![1]!);
            ctx.moveTo(cx, cy);
            ctx.lineTo(p[q]![0]!, p[q]![1]!);
          }
        }
      }
    ctx.stroke();
  },
  cloud: (ctx, { w, h, line, b, seed, amount }) => {
    /* 和雲：幾條圓頭的橫帶疊起來 */
    const r = rng(seed);
    const n = Math.max(2, Math.round(2 + amount / 25));
    const q = h / n;
    for (let i = 0; i < n; i++) {
      const L = w * (0.45 + r() * 0.5);
      const x = (w - L) * r();
      ctx.beginPath();
      ctx.roundRect(x, i * q + q * 0.06, L, q * 0.88, q * 0.44);
      ctx.fill();
      ctx.strokeStyle = b;
      ctx.lineWidth = Math.max(1, line * 0.6);
      ctx.beginPath();
      ctx.arc(x + q * 0.6, i * q + q / 2, q * 0.24, 0.6, TAU);
      ctx.lineTo(x + L * 0.7, i * q + q * 0.5);
      ctx.stroke();
    }
  },
  splat: (ctx, { w, h, seed, amount }) => {
    const r = rng(seed);
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 200, h / 200);
    const n = 46;
    const pts = Array.from({ length: n }, (_, i) => {
      const q = (i / n) * TAU;
      const spike = r() < 0.3 ? r() * 40 : 0;
      const d = 34 + r() * 12 + spike;
      return [Math.cos(q) * d, Math.sin(q) * d] as const;
    });
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [u, v] = pts[(i + 1) % n]!;
      if (!i) ctx.moveTo((x + u) / 2, (y + v) / 2);
      else ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
    });
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 16 + amount * 0.5; i++) {
      const q = r() * TAU;
      const d = 46 + r() ** 0.6 * 52;
      const s = 0.6 + r() ** 3 * 7;
      ctx.beginPath();
      ctx.ellipse(Math.cos(q) * d, Math.sin(q) * d, s * (1 + r()), s, q, 0, TAU);
      ctx.fill();
    }
  },
  scratch: (ctx, { w, h, seed, line, amount }) => {
    const r = rng(seed);
    const n = Math.round(6 + amount * 0.5);
    for (let i = 0; i < n; i++) {
      const x = r() * w;
      const y = r() * h;
      const q = -0.5 + (r() - 0.5) * 0.5;
      const L = (0.1 + r() * 0.5) * w;
      ctx.lineWidth = line * (0.15 + r() ** 3 * 1.2);
      ctx.globalAlpha = 0.3 + r() * 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (Math.cos(q) * L) / 2,
        y + (Math.sin(q) * L) / 2 + (r() - 0.5) * 12,
        x + Math.cos(q) * L,
        y + Math.sin(q) * L,
      );
      ctx.stroke();
    }
  },
  crack: (ctx, { w, h, seed, line, amount }) => {
    /* 玻璃裂痕：從一點放射，中間再橫著接起來 */
    const r = rng(seed);
    const n = Math.round(9 + amount * 0.12);
    const cx = w / 2;
    const cy = h / 2;
    const rays = Array.from({ length: n }, (_, i) => {
      const q = ((i + (r() - 0.5) * 0.7) / n) * TAU;
      const L = 0.5 + r() * 0.5;
      return Array.from({ length: 7 }, (_, j) => {
        const d = (j / 6) ** 1.4 * L;
        const e = q + (r() - 0.5) * 0.16;
        return [cx + Math.cos(e) * d * (w / 2), cy + Math.sin(e) * d * (h / 2)] as const;
      });
    });
    ctx.lineJoin = 'round';
    for (const ray of rays) {
      ctx.lineWidth = line * (0.4 + r() * 0.8);
      ctx.beginPath();
      ray.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(0.8, line * 0.4);
    for (const j of [2, 3, 5])
      rays.forEach((ray, i) => {
        if (r() < 0.25) return;
        const p = ray[j]!;
        const s = rays[(i + 1) % n]![j]!;
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(s[0], s[1]);
        ctx.stroke();
      });
  },
  chain: (ctx, { w, h, line }) => {
    const long = Math.max(w, h);
    const across = Math.min(w, h);
    if (h > w) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
    }
    const L = across * 1.7;
    const n = Math.max(1, Math.round(long / (L * 0.72)));
    const step = (long - L) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) {
      const x = i * step;
      if (i % 2) {
        ctx.lineWidth = Math.max(2, line * 1.4);
        ctx.beginPath();
        ctx.moveTo(x + L * 0.08, across / 2);
        ctx.lineTo(x + L * 0.92, across / 2);
        ctx.stroke();
      } else {
        ctx.lineWidth = Math.max(2, line);
        ctx.beginPath();
        ctx.roundRect(
          x + line / 2,
          line / 2 + across * 0.06,
          L - line,
          across * 0.88 - line,
          across * 0.44,
        );
        ctx.stroke();
      }
    }
  },
  torii: (ctx, { w, h }) => {
    ctx.beginPath();
    /* 笠木：兩端翹起來 */
    ctx.moveTo(0, h * 0.015);
    ctx.quadraticCurveTo(w / 2, h * 0.115, w, h * 0.015);
    ctx.lineTo(w * 0.965, h * 0.125);
    ctx.quadraticCurveTo(w / 2, h * 0.205, w * 0.035, h * 0.125);
    ctx.closePath();
    /* 貫、額束 */
    ctx.rect(w * 0.08, h * 0.29, w * 0.84, h * 0.055);
    ctx.rect(w * 0.47, h * 0.15, w * 0.06, h * 0.15);
    /* 兩根往內收的柱子 */
    for (const s of [0, 1]) {
      const x = (v: number) => w * (s ? 1 - v : v);
      ctx.moveTo(x(0.185), h * 0.13);
      ctx.lineTo(x(0.245), h * 0.13);
      ctx.lineTo(x(0.215), h);
      ctx.lineTo(x(0.14), h);
      ctx.closePath();
    }
    ctx.fill();
  },
  sunrays: (ctx, { w, h, amount }) => {
    const n = Math.round(8 + amount / 4);
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a), Math.sin(a));
      ctx.lineTo(Math.cos(a + Math.PI / n), Math.sin(a + Math.PI / n));
      ctx.closePath();
    }
    ctx.fill();
  },
};
