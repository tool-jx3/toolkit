/** 流行拼貼風的小裝飾：愛心、緞帶、貼紙、票券、郵戳、播放列、墨雲… */

import { rng } from '@/core/artlib/photo/plate';
import type { Hud } from '../model';
import { blend, type Ctx, lum, maskPath, type Pt, rgba, toPath } from './base';
import { buttons } from './frame';
import { fitText, flow, type HudSpec, ribbonPath, spark, TAU } from './pen';

export type PopHud =
  | 'heart'
  | 'hearts'
  | 'bow'
  | 'ribbon'
  | 'loops'
  | 'tape'
  | 'lacebar'
  | 'scribble'
  | 'starburst'
  | 'burst'
  | 'flower'
  | 'butterfly'
  | 'cubes'
  | 'confetti'
  | 'bubble'
  | 'badge'
  | 'postmark'
  | 'ticket'
  | 'receipt'
  | 'player'
  | 'cursor'
  | 'staff'
  | 'comet'
  | 'planets'
  | 'ink'
  | 'streams';
const _known: readonly PopHud[] extends readonly Hud[] ? true : never = true;
void _known;

/** 看底色選字的顏色 */
const onTop = (c: string, dark: string, light: string) => (lum(c) > 0.52 ? dark : light);
const darker = (a: string, b: string) => (lum(a) < lum(b) ? a : b);
const lighter = (a: string, b: string) => (lum(a) < lum(b) ? b : a);

/** 直的一格一格的條碼 */
function bars(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  const r = rng(seed);
  const u = Math.max(1, w / 95);
  for (let q = x; q < x + w; ) {
    const v = (1 + Math.floor(r() * 3)) * u;
    ctx.fillRect(q, y, Math.min(v, x + w - q), h);
    q += v + (1 + Math.floor(r() * 2)) * u;
  }
}
/** 地球的經緯線 */
function globe(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  for (const q of [0.36, 0.74]) {
    ctx.moveTo(x + r * q, y);
    ctx.ellipse(x, y, r * q, r, 0, 0, TAU);
  }
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  for (const v of [-0.62, 0, 0.62]) {
    const s = Math.sqrt(1 - v * v) * r;
    ctx.moveTo(x - s, y + v * r);
    ctx.quadraticCurveTo(x, y + v * r + v * r * 0.18, x + s, y + v * r);
  }
  ctx.stroke();
}

export const POP_DRAW: Record<PopHud, (ctx: Ctx, o: HudSpec) => void> = {
  heart: (ctx, { w, h, line, amount }) => {
    /* 多少：0 空心，越多越往裡面一圈一圈 */
    const n = Math.round(amount / 25);
    ctx.lineJoin = 'round';
    if (!n) {
      ctx.lineWidth = line;
      ctx.stroke(maskPath('heart', w, h));
      return;
    }
    ctx.fill(maskPath('heart', w, h));
    for (let i = 1; i < n; i++) {
      const s = 1 - i / (n + 0.4);
      ctx.save();
      ctx.translate((w * (1 - s)) / 2, (h * (1 - s)) / 2 - h * 0.02 * i);
      ctx.globalCompositeOperation = i % 2 ? 'destination-out' : 'source-over';
      ctx.fill(maskPath('heart', w * s, h * s));
      ctx.restore();
    }
  },
  hearts: (ctx, { w, h, a, c, line, amount, seed }) => {
    const r = rng(seed);
    const n = Math.round(4 + amount / 5);
    for (let i = 0; i < n; i++) {
      const s = Math.min(w, h) * (0.07 + r() ** 2 * 0.2);
      ctx.save();
      ctx.translate(r() * (w - s) + s / 2, r() * (h - s) + s / 2);
      ctx.rotate((r() - 0.5) * 1.1);
      const p = maskPath('heart', s, s * 0.92);
      ctx.translate(-s / 2, -s / 2);
      const q = r() < 0.4 ? c : a;
      ctx.fillStyle = q;
      ctx.strokeStyle = q;
      ctx.lineWidth = Math.max(1.2, line * 0.8);
      ctx.lineJoin = 'round';
      if (r() < 0.45) ctx.stroke(p);
      else ctx.fill(p);
      ctx.restore();
    }
  },
  bow: (ctx, { w, h, a, line }) => {
    const deep = blend(a, '#000000', 0.32);
    const hi = blend(a, '#ffffff', 0.4);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, line * 0.6);
    ctx.strokeStyle = deep;
    const X = w / 2;
    const Y = h * 0.36;
    for (const s of [-1, 1]) {
      const x = (v: number) => X + s * v * w;
      const y = (v: number) => Y + v * h;
      /* 垂下來的兩條，尾巴剪成燕尾 */
      ctx.fillStyle = blend(a, deep, 0.35);
      ctx.beginPath();
      ctx.moveTo(x(0.01), y(0));
      ctx.bezierCurveTo(x(0.1), y(0.2), x(0.09), y(0.42), x(0.2), y(0.64));
      ctx.lineTo(x(0.255), y(0.5));
      ctx.lineTo(x(0.335), y(0.56));
      ctx.bezierCurveTo(x(0.2), y(0.36), x(0.2), y(0.12), x(0.06), y(-0.02));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      /* 圈圈 */
      const g = ctx.createLinearGradient(x(0), 0, x(0.5), 0);
      g.addColorStop(0, deep);
      g.addColorStop(0.32, a);
      g.addColorStop(0.62, hi);
      g.addColorStop(1, a);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x(0), y(0));
      ctx.bezierCurveTo(x(0.14), y(-0.3), x(0.4), y(-0.46), x(0.48), y(-0.26));
      ctx.bezierCurveTo(x(0.53), y(-0.08), x(0.5), y(0.12), x(0.43), y(0.23));
      ctx.bezierCurveTo(x(0.34), y(0.32), x(0.14), y(0.12), x(0), y(0));
      ctx.fill();
      ctx.stroke();
      /* 圈圈裡面看得到的背面、皺褶 */
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.moveTo(x(0.16), y(-0.01));
      ctx.bezierCurveTo(x(0.28), y(-0.16), x(0.4), y(-0.19), x(0.42), y(-0.1));
      ctx.bezierCurveTo(x(0.44), y(0.04), x(0.36), y(0.12), x(0.16), y(-0.01));
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x(0.05), y(-0.03));
      ctx.quadraticCurveTo(x(0.13), y(-0.14), x(0.22), y(-0.2));
      ctx.moveTo(x(0.05), y(0.03));
      ctx.quadraticCurveTo(x(0.13), y(0.09), x(0.22), y(0.13));
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(X - w * 0.06, 0, X + w * 0.06, 0);
    g.addColorStop(0, deep);
    g.addColorStop(0.45, hi);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(X - w * 0.06, Y - h * 0.12, w * 0.12, h * 0.24, w * 0.035);
    ctx.fill();
    ctx.stroke();
  },
  ribbon: (ctx, { w, h, a, b, line, text, small }) => {
    /* 中間一條、兩端折到後面 */
    const deep = blend(a, '#000000', 0.38);
    const q = h * 0.24;
    const e = Math.min(w * 0.16, h * 1.6);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.strokeStyle = deep;
    for (const s of [0, 1]) {
      const x = (v: number) => (s ? w - v : v);
      ctx.fillStyle = blend(a, '#000000', 0.18);
      ctx.beginPath();
      ctx.moveTo(x(0), q);
      ctx.lineTo(x(e * 1.3), q);
      ctx.lineTo(x(e * 1.3), h);
      ctx.lineTo(x(0), h);
      ctx.lineTo(x(e * 0.36), (h + q) / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.moveTo(x(e * 0.8), h - q);
      ctx.lineTo(x(e * 1.3), h - q);
      ctx.lineTo(x(e * 1.3), h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.rect(e * 0.8, 0, w - e * 1.6, h - q);
    ctx.fill();
    ctx.stroke();
    if (!text) return;
    fitText(ctx, text, w - e * 2, (h - q) * 0.56, small, 700);
    ctx.fillStyle = onTop(a, darker(b, '#1b1420'), lighter(b, '#ffffff'));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, (h - q) * 0.53);
  },
  loops: (ctx, { w, h, a, amount, seed }) => {
    /* 一筆畫的緞帶：繞圈，翻過去的地方變窄 */
    const r = rng(seed);
    const n = Math.max(1, Math.round(1 + amount / 25));
    const width = Math.min(h * 0.17, (w / n) * 0.16);
    const p = r() * 0.6;
    const pts: Pt[] = Array.from({ length: 220 }, (_, i) => {
      const t = i / 219;
      const u = t * n * TAU + p;
      return [
        w * 0.08 + t * w * 0.84 - Math.sin(u) * (w / n) * 0.26,
        h / 2 + Math.cos(u) * h * 0.34 + Math.sin(t * TAU) * h * 0.06,
      ];
    });
    const deep = blend(a, '#000000', 0.3);
    /* 分段畫，後面的壓在前面的上面 */
    const seg = 11;
    for (let i = 0; i < pts.length - 1; i += seg) {
      const part = pts.slice(Math.max(0, i - 1), i + seg + 2);
      const f = (i + seg / 2) / pts.length;
      const face = Math.sin(f * n * TAU + p + 0.6);
      const at = (t: number) => {
        const u = ((i - 1 + t * (part.length - 1)) / pts.length) * n * TAU + p + 0.6;
        return width * (0.24 + 0.76 * Math.abs(Math.sin(u)));
      };
      ctx.fillStyle = face < 0 ? deep : blend(a, '#ffffff', 0.12 * face);
      ctx.fill(ribbonPath(part, at));
    }
  },
  tape: (ctx, { w, h, a, c, amount, seed }) => {
    /* 兩端鋸齒、半透明、上面有花樣 */
    const n = Math.max(4, Math.round(h / 7));
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) pts.push([i % 2 ? 0 : h * 0.09, (h * i) / n]);
    for (let i = n; i >= 0; i--) pts.push([w - (i % 2 ? 0 : h * 0.09), (h * i) / n]);
    const p = toPath(pts);
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = rgba(a, 0.88);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = rgba(c, 0.85);
    ctx.strokeStyle = rgba(c, 0.85);
    const s = h * (0.2 + (amount / 100) * 0.5);
    const kind = seed % 4;
    if (kind === 0)
      for (let y = 0, j = 0; y < h + s; y += s * 0.8, j++)
        for (let x = j % 2 ? s / 2 : 0; x < w + s; x += s) {
          ctx.beginPath();
          ctx.arc(x, y, s * 0.2, 0, TAU);
          ctx.fill();
        }
    else if (kind === 1) {
      ctx.lineWidth = s * 0.42;
      ctx.beginPath();
      for (let x = -h; x < w; x += s) {
        ctx.moveTo(x, h);
        ctx.lineTo(x + h, 0);
      }
      ctx.stroke();
    } else if (kind === 2) {
      ctx.globalAlpha = 0.5;
      for (let x = 0; x < w; x += s) ctx.fillRect(x, 0, s / 2, h);
      for (let y = 0; y < h; y += s) ctx.fillRect(0, y, w, s / 2);
      ctx.globalAlpha = 1;
    } else
      for (let x = s * 0.6; x < w; x += s * 1.5) {
        const m = Math.min(s, h * 0.6);
        const q = new Path2D();
        q.addPath(maskPath('heart', m, m * 0.92), { e: x - m / 2, f: (h - m * 0.92) / 2 });
        ctx.fill(q);
      }
    ctx.fillStyle = rgba('#ffffff', 0.16);
    ctx.fillRect(0, 0, w, h * 0.32);
    ctx.restore();
  },
  lacebar: (ctx, { w, h, a, line }) => {
    /* 一排扇形，裡面有洞；上面穿緞帶的格子 */
    const n = Math.max(2, Math.round(w / (h * 0.95)));
    const s = w / n;
    const top = h * 0.34;
    ctx.fillRect(0, 0, w, top);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      ctx.moveTo(i * s, top - 1);
      ctx.bezierCurveTo(i * s, h * 1.18, (i + 1) * s, h * 1.18, (i + 1) * s, top - 1);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * s;
      for (let j = -2; j <= 2; j++) {
        const q = (j / 5.2) * Math.PI + Math.PI / 2;
        const u = x + Math.cos(q) * s * 0.34;
        const v = top + Math.sin(q) * (h - top) * 0.7;
        ctx.moveTo(u + s * 0.045, v);
        ctx.arc(u, v, s * 0.045, 0, TAU);
      }
      for (let j = 0; j < 5; j++) {
        const q = (j / 5) * TAU - Math.PI / 2;
        const u = x + Math.cos(q) * s * 0.095;
        const v = top + (h - top) * 0.3 + Math.sin(q) * s * 0.095;
        ctx.moveTo(u + s * 0.055, v);
        ctx.ellipse(u, v, s * 0.066, s * 0.04, q, 0, TAU);
      }
      for (let j = 0; j < 4; j++)
        ctx.rect(i * s + (j + 0.28) * (s / 4), top * 0.3, s * 0.11, top * 0.42);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = Math.max(1, line * 0.4);
    ctx.strokeStyle = rgba(a, 0.9);
    ctx.setLineDash([s * 0.05, s * 0.05]);
    ctx.beginPath();
    ctx.moveTo(0, top * 1.12);
    ctx.lineTo(w, top * 1.12);
    ctx.stroke();
    ctx.setLineDash([]);
  },
  scribble: (ctx, { w, h, line, amount, seed }) => {
    const r = rng(seed);
    const n = Math.round(5 + amount / 5);
    const pts: Pt[] = Array.from({ length: n * 2 }, (_, i) => {
      const t = i / (n * 2 - 1);
      return [
        w * (0.05 + t * 0.8 + (i % 2 ? 0.1 : -0.02) + (r() - 0.5) * 0.06),
        h * (i % 2 ? 0.08 + r() * 0.16 : 0.92 - r() * 0.16),
      ];
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = line;
    ctx.beginPath();
    flow(ctx, pts);
    ctx.stroke();
  },
  starburst: (ctx, { w, h, a, amount, line }) => {
    /* 又尖又長的芒，長短交錯；中間一點點亮 */
    const n = 4 + Math.round(amount / 25) * 2;
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const q = (i / (n * 2)) * TAU - Math.PI / 2;
      const L = i % 2 ? 0.1 : i % 4 ? 0.56 : 1;
      if (i) ctx.lineTo(Math.cos(q) * L, Math.sin(q) * L);
      else ctx.moveTo(Math.cos(q) * L, Math.sin(q) * L);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = blend(a, '#ffffff', 0.7);
    ctx.lineWidth = (line * 0.4) / Math.min(w, h);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU - Math.PI / 2;
      const L = i % 2 ? 0.4 : 0.74;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(q) * L, Math.sin(q) * L);
    }
    ctx.stroke();
  },
  burst: (ctx, { w, h, a, b, line, seed, text, small }) => {
    const p = maskPath('burst', w, h, seed);
    ctx.lineJoin = 'miter';
    ctx.fill(p);
    ctx.strokeStyle = b;
    ctx.lineWidth = line;
    ctx.save();
    ctx.translate(w * 0.05, h * 0.05);
    ctx.scale(0.9, 0.9);
    ctx.stroke(p);
    ctx.restore();
    if (!text) return;
    fitText(ctx, text, w * 0.56, h * 0.26, small, 800);
    ctx.fillStyle = onTop(a, darker(b, '#15121a'), lighter(b, '#ffffff'));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  },
  flower: (ctx, { w, h, a, c, line, amount, seed }) => {
    const n = 5 + Math.round(amount / 34);
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(seed * 0.7);
    ctx.strokeStyle = blend(a, '#000000', 0.3);
    ctx.lineWidth = Math.max(1, line * 0.4);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i / n) * TAU);
      ctx.beginPath();
      const q = (r * 2.5) / n;
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-q, -r * 0.45, -q * 0.9, -r, 0, -r * 0.98);
      ctx.bezierCurveTo(q * 0.9, -r, q, -r * 0.45, 0, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.3);
      ctx.lineTo(0, -r * 0.62);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, TAU);
    ctx.fill();
  },
  butterfly: (ctx, { w, h, a, line, amount }) => {
    /* 兩邊對稱；線條的翅脈，多少＝填滿的濃淡 */
    ctx.lineWidth = Math.max(1, line * 0.7);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2, 0);
      ctx.scale((s * w) / 2, h);
      const up = new Path2D();
      up.moveTo(0.03, 0.42);
      up.bezierCurveTo(0.2, 0.12, 0.6, -0.04, 0.96, 0.03);
      up.bezierCurveTo(1.02, 0.16, 0.92, 0.42, 0.66, 0.53);
      up.bezierCurveTo(0.44, 0.58, 0.2, 0.52, 0.03, 0.46);
      const low = new Path2D();
      low.moveTo(0.04, 0.48);
      low.bezierCurveTo(0.24, 0.52, 0.5, 0.56, 0.68, 0.68);
      low.bezierCurveTo(0.74, 0.82, 0.62, 0.88, 0.52, 0.86);
      low.bezierCurveTo(0.5, 0.94, 0.44, 1, 0.36, 0.98);
      low.bezierCurveTo(0.22, 0.86, 0.08, 0.68, 0.04, 0.52);
      ctx.globalAlpha = amount / 100;
      ctx.fill(up);
      ctx.fill(low);
      ctx.globalAlpha = 1;
      const veins = new Path2D();
      for (const [x, y] of [
        [0.92, 0.08],
        [0.9, 0.26],
        [0.8, 0.41],
        [0.6, 0.5],
      ] as const) {
        veins.moveTo(0.05, 0.44);
        veins.quadraticCurveTo(x * 0.5, y * 0.55 + 0.16, x, y);
      }
      for (const [x, y] of [
        [0.66, 0.72],
        [0.52, 0.84],
        [0.36, 0.94],
      ] as const) {
        veins.moveTo(0.05, 0.5);
        veins.quadraticCurveTo(x * 0.55, y * 0.8, x, y);
      }
      const m = new DOMMatrix([(s * w) / 2, 0, 0, h, w / 2, 0]);
      ctx.restore();
      const real = new Path2D();
      for (const q of [up, low]) real.addPath(q, m);
      ctx.strokeStyle = a;
      ctx.stroke(real);
      const v = new Path2D();
      v.addPath(veins, m);
      ctx.save();
      ctx.strokeStyle = amount > 50 ? blend(a, '#000000', 0.45) : a;
      ctx.lineWidth = Math.max(0.8, line * 0.35);
      ctx.stroke(v);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.36);
      ctx.quadraticCurveTo(w / 2 + s * w * 0.04, h * 0.16, w / 2 + s * w * 0.13, h * 0.13);
      ctx.stroke();
    }
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.52, Math.max(2, w * 0.022), h * 0.18, 0, 0, TAU);
    ctx.fill();
  },
  cubes: (ctx, { w, h, a, b, c, amount }) => {
    /* 一排小方塊；直的框就直排 */
    const tall = h > w;
    const long = tall ? h : w;
    const s = Math.min(tall ? w : h, long / 2);
    const n = Math.max(1, Math.round(1 + amount / 25));
    const gap = n > 1 ? (long - s * n) / (n - 1) : 0;
    [...Array(n).keys()].forEach((i) => {
      ctx.fillStyle = [a, c, blend(a, b, 0.5)][i % 3]!;
      const p = i * (s + gap);
      ctx.fillRect(tall ? 0 : p, tall ? p : 0, s, s);
    });
  },
  confetti: (ctx, { w, h, a, b, c, amount, seed, line }) => {
    const r = rng(seed);
    const n = Math.round(12 + amount * 0.9);
    const colors = [a, c, a, b, c];
    for (let i = 0; i < n; i++) {
      const s = 7 + r() ** 2 * 20;
      ctx.save();
      ctx.translate(r() * w, r() * h);
      ctx.rotate(r() * TAU);
      const q = colors[Math.floor(r() * colors.length)]!;
      ctx.fillStyle = q;
      ctx.strokeStyle = q;
      ctx.lineWidth = Math.max(1.4, line * 0.7);
      const kind = Math.floor(r() * 5);
      ctx.beginPath();
      if (kind === 0) ctx.rect(-s / 2, -s / 5, s, s / 2.5);
      else if (kind === 1) {
        ctx.moveTo(0, -s * 0.5);
        ctx.lineTo(s * 0.45, s * 0.35);
        ctx.lineTo(-s * 0.45, s * 0.35);
      } else if (kind === 2) ctx.arc(0, 0, s * 0.28, 0, TAU);
      if (kind < 3) ctx.fill();
      else if (kind === 3) {
        flow(ctx, [
          [-s * 0.7, 0],
          [-s * 0.3, -s * 0.24],
          [s * 0.1, s * 0.2],
          [s * 0.6, -s * 0.1],
        ]);
        ctx.stroke();
      } else {
        ctx.rect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
        ctx.stroke();
      }
      ctx.restore();
    }
  },
  bubble: (ctx, { w, h, b, line, text, small, seed }) => {
    const H = h * 0.82;
    const s = seed % 2 ? 0.24 : 0.72;
    const p = new Path2D();
    p.roundRect(line, line, w - line * 2, H - line * 2, Math.min(H * 0.42, w * 0.2));
    const tail = new Path2D();
    tail.moveTo(w * s - h * 0.1, H - line * 1.6);
    tail.quadraticCurveTo(w * s, h * 0.94, w * s - h * 0.12, h - line);
    tail.quadraticCurveTo(w * s + h * 0.12, h * 0.95, w * s + h * 0.13, H - line * 1.6);
    ctx.strokeStyle = b;
    ctx.lineWidth = line * 2;
    ctx.lineJoin = 'round';
    ctx.stroke(p);
    ctx.stroke(tail);
    ctx.fill(p);
    ctx.fill(tail);
    if (text) {
      fitText(ctx, text, w * 0.82, H * 0.42, small, 700);
      ctx.fillStyle = b;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, H / 2);
      return;
    }
    ctx.fillStyle = b;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(w / 2 + i * H * 0.26, H / 2, H * 0.075, 0, TAU);
      ctx.fill();
    }
  },
  badge: (ctx, { w, h, a, b, c, line, text, small, amount }) => {
    /* 花邊的圓徽章：裡面圓點底、中間一條字 */
    const r = Math.min(w, h) / 2;
    ctx.translate(w / 2 - r, h / 2 - r);
    ctx.fill(maskPath('scallop', r * 2, r * 2));
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r * 0.78, 0, TAU);
    ctx.clip();
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, r * 2, r * 2);
    ctx.fillStyle = c;
    const s = r * (0.14 + ((100 - amount) / 100) * 0.16);
    for (let y = 0, j = 0; y < r * 2; y += s * 0.87, j++)
      for (let x = j % 2 ? s / 2 : 0; x < r * 2; x += s) {
        ctx.beginPath();
        ctx.arc(x, y, s * 0.24, 0, TAU);
        ctx.fill();
      }
    if (text) {
      ctx.fillStyle = a;
      ctx.fillRect(0, r * 0.72, r * 2, r * 0.56);
      fitText(ctx, text, r * 1.36, r * 0.36, small, 700);
      ctx.fillStyle = onTop(a, darker(b, '#15121a'), lighter(b, '#ffffff'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, r, r * 1.02);
    }
    ctx.restore();
    ctx.strokeStyle = b;
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.beginPath();
    ctx.arc(r, r, r * 0.84, 0, TAU);
    ctx.stroke();
  },
  postmark: (ctx, { w, h, line, text, small, seed }) => {
    /* 地球郵戳：環形字、經緯線、旁邊的波浪銷印 */
    const r = Math.min(w * 0.5, h) / 2;
    const x = r;
    const y = h / 2;
    ctx.lineWidth = Math.max(1, line * 0.7);
    ctx.beginPath();
    ctx.arc(x, y, r - line, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.8, line * 0.4);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, TAU);
    ctx.stroke();
    globe(ctx, x, y, r * 0.52);
    const ring = `${(text || 'POST OFFICE').toUpperCase()} ★ `;
    const s = r * 0.21;
    ctx.font = `700 ${s}px ${small}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const all = [
      ...ring.repeat(Math.max(1, Math.round((TAU * r * 0.78) / ctx.measureText(ring).width))),
    ];
    all.forEach((ch, i) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i / all.length) * TAU + seed);
      ctx.fillText(ch, 0, -r * 0.785);
      ctx.restore();
    });
    ctx.lineWidth = Math.max(1, line * 0.7);
    ctx.beginPath();
    const from = x + r * 1.04;
    for (let j = -2; j <= 2; j++)
      for (let i = 0; i <= 60; i++) {
        const u = from + ((w - from) * i) / 60;
        const v = y + j * r * 0.27 + Math.sin((i / 60) * TAU * 2.5) * r * 0.075;
        if (i) ctx.lineTo(u, v);
        else ctx.moveTo(u, v);
      }
    ctx.stroke();
  },
  ticket: (ctx, { w, h, a, b, c, line, text, small, seed }) => {
    /* 橫的小票券：左邊大字、右邊撕下來的編號 */
    const cut = w * 0.72;
    const bite = h * 0.1;
    const p = new Path2D();
    p.moveTo(0, 0);
    p.lineTo(cut - bite, 0);
    p.arc(cut, 0, bite, Math.PI, 0, true);
    p.lineTo(w, 0);
    p.lineTo(w, h);
    p.lineTo(cut + bite, h);
    p.arc(cut, h, bite, 0, Math.PI, true);
    p.lineTo(0, h);
    p.closePath();
    ctx.fill(p);
    const pen = onTop(a, darker(b, '#17131c'), lighter(b, '#ffffff'));
    ctx.fillStyle = pen;
    ctx.strokeStyle = pen;
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.strokeRect(h * 0.08, h * 0.08, cut - h * 0.2, h * 0.84);
    ctx.setLineDash([h * 0.05, h * 0.05]);
    ctx.beginPath();
    ctx.moveTo(cut, bite * 1.4);
    ctx.lineTo(cut, h - bite * 1.4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = (cut - h * 0.04) / 2;
    fitText(ctx, 'ADMISSION TICKET', cut * 0.6, h * 0.12, small);
    ctx.fillText('ADMISSION TICKET', x, h * 0.24);
    fitText(ctx, text || 'WELCOME', cut * 0.78, h * 0.34, small, 800);
    ctx.fillText(text || 'WELCOME', x, h * 0.52);
    ctx.fillStyle = c;
    for (let i = -2; i <= 2; i++) spark(ctx, x + i * h * 0.2, h * 0.78, h * 0.065, 0.2);
    ctx.fillStyle = pen;
    ctx.save();
    ctx.translate((cut + w) / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    const no = `No.${String((seed * 137 + 208) % 1000).padStart(3, '0')}`;
    fitText(ctx, no, h * 0.8, (w - cut) * 0.34, small, 700);
    ctx.fillText(no, 0, -(w - cut) * 0.18);
    bars(ctx, -h * 0.36, (w - cut) * 0.06, h * 0.72, (w - cut) * 0.26, seed);
    ctx.restore();
  },
  receipt: (ctx, { w, h, a, b, c, line, text, small, seed }) => {
    /* 上下波浪邊的收據：店名、一行一行、九宮格的星星、條碼 */
    ctx.fill(maskPath('wavy', w, h));
    const pen = onTop(a, darker(b, '#1a161f'), lighter(b, '#ffffff'));
    const L = w * 0.1;
    const r = rng(seed);
    ctx.fillStyle = pen;
    ctx.strokeStyle = pen;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const s = fitText(ctx, text || 'THANK YOU', w * 0.74, w * 0.13, small, 700);
    ctx.fillText(text || 'THANK YOU', w / 2, h * 0.09 + s * 0.3);
    ctx.lineWidth = Math.max(1, line * 0.4);
    const rule = (y: number) => {
      ctx.setLineDash([w * 0.02, w * 0.02]);
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(w - L, y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    rule(h * 0.17);
    const f = Math.min(w * 0.062, h * 0.034);
    ctx.font = `500 ${f}px ${small}`;
    ['CHAPTER', 'CLUE', 'DICE', 'SAN', 'TOTAL'].forEach((q, i) => {
      const y = h * (0.215 + i * 0.05);
      ctx.textAlign = 'left';
      ctx.fillText(q, L, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.floor(r() * 90 + 10)}.${Math.floor(r() * 90 + 10)}`, w - L, y);
    });
    rule(h * 0.465);
    const q = Math.min((w - L * 2) / 3, (h * 0.32) / 3);
    const x0 = w / 2 - q * 1.5;
    const y0 = h * 0.49;
    for (let i = 0; i < 9; i++) {
      const x = x0 + (i % 3) * q;
      const y = y0 + Math.floor(i / 3) * q;
      ctx.strokeRect(x, y, q, q);
      ctx.fillStyle = i % 2 ? pen : c;
      if (i % 2) {
        ctx.beginPath();
        ctx.arc(x + q / 2, y + q / 2, q * 0.1, 0, TAU);
        ctx.fill();
      } else spark(ctx, x + q / 2, y + q / 2, q * 0.36, 0.16);
    }
    ctx.fillStyle = pen;
    bars(ctx, L, h * 0.85, w - L * 2, h * 0.075, seed + 3);
  },
  player: (ctx, { w, h, a, c, line, text, small, amount, t, seed }) => {
    /* 播放列：曲名、會走的時間軸、五顆鈕 */
    const y = h * 0.42;
    const at = (amount / 100 + t) % 1;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.5, line);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(line, y);
    ctx.lineTo(w - line, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(line, y);
    ctx.lineTo(line + (w - line * 2) * at, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(line + (w - line * 2) * at, y, line * 2.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = a;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const s = h * 0.17;
    fitText(ctx, text || 'NOW PLAYING', w * 0.86, s * 1.15, small, 700);
    ctx.fillText(text || 'NOW PLAYING', 0, h * 0.14);
    ctx.font = `500 ${s * 0.62}px ${small}`;
    const all = 150 + (seed % 120);
    const now = Math.floor(all * at);
    const clock = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
    ctx.fillText(clock(now), 0, h * 0.58);
    ctx.textAlign = 'right';
    ctx.fillText(clock(all), w, h * 0.58);
    buttons(ctx, w / 2, h * 0.8, h * 0.1, Math.min(h * 0.38, w / 5), a, c);
  },
  cursor: (ctx, { w, h, a, b }) => {
    /* 像素的滑鼠箭頭：# 是框、. 是裡面 */
    const map = [
      '#          ',
      '##         ',
      '#.#        ',
      '#..#       ',
      '#...#      ',
      '#....#     ',
      '#.....#    ',
      '#......#   ',
      '#.......#  ',
      '#........# ',
      '#.....#####',
      '#..#..#    ',
      '#.# #..#   ',
      '##  #..#   ',
      '#    #..#  ',
      '     #..#  ',
      '      ##   ',
    ];
    const s = Math.min(w / 11, h / 17);
    map.forEach((row, y) => {
      [...row].forEach((q, x) => {
        if (q === ' ') return;
        ctx.fillStyle = q === '#' ? a : b;
        ctx.fillRect(x * s, y * s, s + 0.4, s + 0.4);
      });
    });
  },
  staff: (ctx, { w, h, a, c, line, seed, amount }) => {
    /* 會飄的五線譜：線沿著波走，音符站在線上 */
    const bend = h * 0.2 * (amount / 50);
    const at = (x: number, j: number) =>
      h / 2 + (j - 2) * h * 0.085 + Math.sin((x / w) * TAU * 0.9 + 0.5) * bend * 0.5;
    ctx.lineWidth = Math.max(1, line * 0.5);
    ctx.beginPath();
    for (let j = 0; j < 5; j++)
      for (let i = 0; i <= 80; i++) {
        const x = (w * i) / 80;
        if (i) ctx.lineTo(x, at(x, j));
        else ctx.moveTo(x, at(x, j));
      }
    ctx.stroke();
    const r = rng(seed);
    const n = Math.max(3, Math.round(w / (h * 0.62)));
    const s = h * 0.055;
    ctx.lineWidth = Math.max(1.2, line * 0.7);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.4 + r() * 0.3)) / n;
      const j = r() * 4;
      const y = at(x, j);
      const up = j > 2 ? -1 : 1;
      ctx.fillStyle = r() < 0.3 ? c : a;
      ctx.strokeStyle = ctx.fillStyle;
      const L = h * 0.3 * up;
      const two = r() < 0.45;
      const gap = s * 4;
      for (const q of two ? [0, gap] : [0]) {
        ctx.beginPath();
        ctx.ellipse(x + q, y, s * 1.15, s * 0.82, -0.4, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + q - up * s, y);
        ctx.lineTo(x + q - up * s, y + L);
        ctx.stroke();
      }
      const X = x - up * s;
      ctx.beginPath();
      if (two) {
        ctx.moveTo(X, y + L);
        ctx.lineTo(X + gap, y + L);
        ctx.lineTo(X + gap, y + L - up * s * 0.9);
        ctx.lineTo(X, y + L - up * s * 0.9);
        ctx.fill();
      } else {
        ctx.moveTo(X, y + L);
        ctx.quadraticCurveTo(X + s * 0.6, y + L * 0.72, X + s * 2, y + L * 0.6);
        ctx.quadraticCurveTo(X + s * 1.1, y + L * 0.62, X, y + L * 0.74);
        ctx.fill();
      }
    }
  },
  comet: (ctx, { w, h, a, amount }) => {
    /* 右上往左下的尾巴，頭在左下 */
    const r = Math.min(w, h) * 0.07;
    const x = r * 2;
    const y = h - r * 2;
    const n = Math.round(2 + amount / 20);
    for (let i = 0; i < n; i++) {
      const q = n > 1 ? i / (n - 1) - 0.5 : 0;
      const ex = w * (1 - Math.abs(q) * 0.7) - (q > 0 ? w * 0.12 : 0);
      const ey = q * h * 0.36 + (1 - ex / w) * h * 0.5;
      const g = ctx.createLinearGradient(x, y, ex, ey);
      g.addColorStop(0, rgba(a, 0.95));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      const d = Math.atan2(ey - y, ex - x) + Math.PI / 2;
      const s = r * (0.5 + 0.5 * (1 - Math.abs(q) * 2));
      const ox = x + Math.cos(d) * q * r * 1.5;
      const oy = y + Math.sin(d) * q * r * 1.5;
      ctx.moveTo(ox + Math.cos(d) * s, oy + Math.sin(d) * s);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ox - Math.cos(d) * s, oy - Math.sin(d) * s);
      ctx.fill();
    }
    ctx.fillStyle = a;
    spark(ctx, x, y, r * 2, 0.3);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.95, 0, TAU);
    ctx.fill();
  },
  planets: (ctx, { w, h, a, c, line, seed }) => {
    /* 一排小小的天體圖示 */
    const n = Math.max(1, Math.round(w / (h * 1.25)));
    const r = h * 0.36;
    ctx.lineWidth = Math.max(1, line * 0.6);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate((w * (i + 0.5)) / n, h / 2);
      const kind = (i + seed) % 5;
      ctx.beginPath();
      if (kind === 0) {
        /* 有環的 */
        ctx.arc(0, 0, r * 0.62, 0, TAU);
        ctx.fill();
        ctx.rotate(-0.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.2, r * 0.3, 0, 0, TAU);
        ctx.strokeStyle = c;
        ctx.stroke();
      } else if (kind === 1) {
        /* 軌道 */
        for (const q of [0.45, 0.75, 1.05]) {
          ctx.moveTo(r * q, 0);
          ctx.arc(0, 0, r * q, 0, TAU);
        }
        ctx.stroke();
        ctx.fillStyle = c;
        for (const [q, s] of [
          [0.75, 0.6],
          [1.05, 3.7],
        ] as const) {
          ctx.beginPath();
          ctx.arc(Math.cos(s) * r * q, Math.sin(s) * r * q, r * 0.16, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = a;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.18, 0, TAU);
        ctx.fill();
      } else if (kind === 2) {
        /* 新月 */
        ctx.arc(0, 0, r * 0.85, 0.7, TAU - 0.7);
        ctx.quadraticCurveTo(-r * 0.35, 0, r * 0.85 * Math.cos(0.7), r * 0.85 * Math.sin(0.7));
        ctx.fill();
      } else if (kind === 3) {
        /* 太陽 */
        ctx.arc(0, 0, r * 0.42, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        for (let j = 0; j < 12; j++) {
          const q = (j / 12) * TAU;
          ctx.moveTo(Math.cos(q) * r * 0.6, Math.sin(q) * r * 0.6);
          ctx.lineTo(
            Math.cos(q) * r * (j % 2 ? 0.82 : 1.05),
            Math.sin(q) * r * (j % 2 ? 0.82 : 1.05),
          );
        }
        ctx.stroke();
      } else {
        /* 一半亮的 */
        ctx.arc(0, 0, r * 0.8, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
      }
      ctx.restore();
    }
  },
  ink: (ctx, { w, h, a, b, line, amount, seed }) => {
    /* 墨雲：一團一團捲起來的雲，底是平的，捲紋用底色勾 */
    const r = rng(seed);
    const n = Math.round(4 + amount / 14);
    const balls = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const s = Math.sin(t * Math.PI) ** 0.6;
      const R = Math.min(h * 0.46, (w / n) * 1.15) * (0.5 + s * 0.42 + r() * 0.2);
      return {
        x: R + t * (w - R * 2),
        y: h - R * 0.55 - s * (h * 0.94 - R * 1.6) * (0.55 + r() * 0.45),
        R,
      };
    });
    const p = new Path2D();
    for (const q of balls) {
      p.moveTo(q.x + q.R, q.y);
      p.arc(q.x, q.y, q.R, 0, TAU);
    }
    const low = balls.map((q) => q.y);
    p.moveTo(balls[0]!.x, low[0]!);
    for (const q of balls) p.lineTo(q.x, q.y);
    p.lineTo(balls[n - 1]!.x, h * 0.98);
    p.lineTo(balls[0]!.x, h * 0.98);
    p.closePath();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-4, -h, w + 8, h * 1.98);
    ctx.clip();
    ctx.fill(p);
    ctx.strokeStyle = b;
    ctx.lineCap = 'round';
    for (const [i, q] of balls.entries()) {
      const s = i % 2 ? 1 : -1;
      ctx.lineWidth = Math.max(1.2, line);
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const t = j / 40;
        const u = -Math.PI * 0.1 + t * TAU * 1.35;
        const R = q.R * 0.82 * (1 - t * 0.82);
        const x = q.x + Math.cos(u) * R * s;
        const y = q.y - Math.sin(u) * R;
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    /* 下面拖出來的橫線 */
    ctx.strokeStyle = a;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.4, line * 1.1);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const y = h * (0.9 + i * 0.045);
      ctx.moveTo(w * (0.02 + r() * 0.1), y);
      ctx.lineTo(w * (0.8 + r() * 0.18), y);
    }
    ctx.stroke();
  },
  streams: (ctx, { w, h, line, amount, seed }) => {
    /* 平行的長曲線，像水流 */
    const r = rng(seed);
    const n = Math.round(4 + amount / 9);
    const p1 = r() * TAU;
    const s1 = 0.6 + r() * 0.5;
    const s2 = 1.4 + r() * 0.6;
    const amp = h * 0.3;
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let j = 0; j < n; j++) {
      const q = n > 1 ? j / (n - 1) - 0.5 : 0;
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const wide = 0.42 + 0.58 * Math.sin(t * Math.PI * 1.15 + 0.2) ** 2;
        const y =
          h / 2 +
          Math.sin(t * TAU * s1 + p1) * amp * 0.62 +
          Math.sin(t * TAU * s2 + p1 * 2) * amp * 0.24 +
          q * h * 0.42 * wide;
        if (i) ctx.lineTo(w * t, y);
        else ctx.moveTo(0, y);
      }
    }
    ctx.stroke();
  },
};
