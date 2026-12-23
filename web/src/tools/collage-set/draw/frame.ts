/** 框：場景視窗、角色框、立繪框共用。外形（mask）和樣式（style）分開，任意搭配 */

import { rng } from '@/core/artlib/photo/plate';
import type { DrawableImage } from '@/core/image';
import { imageSize } from '@/core/image';
import type { FrameStyle, Mask } from '../model';
import {
  along,
  blend,
  type Ctx,
  grainOver,
  insetPath,
  layer,
  lum,
  maskPath,
  maskPts,
  rgba,
  toPath,
} from './base';
import { crumpleFill, gridFill, holoFill, marbleFill, mixFill } from './fill';

export interface FrameSpec {
  style: FrameStyle;
  mask: Mask;
  w: number;
  h: number;
  /** 框、裡面的底、點綴 */
  a: string;
  b: string;
  c: string;
  line: number;
  seed: number;
  /** 小字的字型 */
  small: string;
  /** 雕花框的圖（館藏的畫框，已經上好色） */
  carved: DrawableImage | null;
  k: number;
}
/** 裡面的內容（座標是整個框）；o＝框裡能用的範圍 */
type Inside = (ctx: Ctx, o: { x: number; y: number; w: number; h: number }) => void;

const isBox = (m: Mask) => m === 'rect' || m === 'round' || m === 'notch';
/** 電腦視窗上面那一條、播放器下面的面板多高 */
const bar = (f: FrameSpec) => Math.max(18, Math.min(f.w, f.h) * 0.075);
const h2 = (f: { w: number; h: number }) =>
  Math.min(f.h * 0.3, Math.max(46, Math.min(f.w, f.h) * 0.2));
/** 框的下面有字或按鈕的那一截多高（名字要寫在它上面） */
export const printedFoot = (style: string, w: number, h: number): number =>
  style === 'ticket' ? h * 0.28 : style === 'player' ? h2({ w, h }) : 0;
/** 樣式會把內容往內縮多少（px） */
function padding(f: FrameSpec): [t: number, r: number, b: number, l: number] {
  const m = Math.min(f.w, f.h);
  const n = f.line;
  switch (f.style) {
    case 'metal':
      return [n * 2.4, n * 2.4, n * 2.4, n * 2.4];
    case 'shoji':
      return [n * 2.2, n * 2.2, n * 2.2, n * 2.2];
    case 'ornate': {
      const q = m * (isBox(f.mask) ? 0.065 : 0.13);
      return [q, q, q, q];
    }
    case 'monitor':
      return [n * 3, n * 3, n * 3, n * 3];
    case 'board':
      return [n * 2.2, n * 2.2, n * 2.2, n * 2.2];
    case 'film':
      return [f.h * 0.085, n, f.h * 0.085, n];
    case 'photo':
      return [m * 0.045, m * 0.045, isBox(f.mask) ? m * 0.16 : m * 0.045, m * 0.045];
    case 'double':
      return [n * 3, n * 3, n * 3, n * 3];
    case 'sticker':
      return [n * 1.6, n * 1.6, n * 1.6, n * 1.6];
    case 'window': {
      const q = Math.max(1.5, n * 0.5);
      return [bar(f) + q, q + n * 0.8, q + n * 0.8, q + n * 0.8];
    }
    case 'player':
      return [m * 0.05, m * 0.05, h2(f), m * 0.05];
    case 'ticket':
      return [m * 0.05, m * 0.05, f.h * 0.28, m * 0.05];
    case 'lace':
      return [m * 0.05, m * 0.05, m * 0.05, m * 0.05];
    default:
      return [0, 0, 0, 0];
  }
}
/** 九宮格：四個角不變形，四邊拉長 */
function nine(ctx: Ctx, img: DrawableImage, w: number, h: number, edge: number): void {
  const s = imageSize(img);
  const q = Math.min(s.width, s.height) * 0.3;
  const xs = [0, q, s.width - q, s.width];
  const ys = [0, q, s.height - q, s.height];
  const X = [0, edge, w - edge, w];
  const Y = [0, edge, h - edge, h];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      if (i === 1 && j === 1) continue;
      ctx.drawImage(
        img as CanvasImageSource,
        xs[i]!,
        ys[j]!,
        xs[i + 1]! - xs[i]!,
        ys[j + 1]! - ys[j]!,
        X[i]!,
        Y[j]!,
        X[i + 1]! - X[i]! + 0.6,
        Y[j + 1]! - Y[j]! + 0.6,
      );
    }
}
const stroke = (ctx: Ctx, p: Path2D, color: string | CanvasGradient, width: number) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(p);
};
/** 斜斜的金屬漸層：亮暗交錯 */
function steel(ctx: Ctx, w: number, h: number, a: string): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, w * 0.7, h);
  const hi = blend(a, '#ffffff', 0.55);
  const lo = blend(a, '#000000', 0.55);
  [a, hi, lo, a, hi, blend(a, '#000000', 0.3), lo, hi, a].forEach((c, i) => {
    g.addColorStop(i / 8, c);
  });
  return g;
}

const PRINTED = new Set(['window', 'player', 'ticket']);
const BOXY = new Set(['rect', 'round', 'notch', 'torn', 'wavy', 'stub']);
const WINDOWS = ['untitled', 'chapter_01', 'memo.txt', 'NOW PLAYING', 'photo.bmp', 'secret'];
/** 播放器的五顆鈕：隨機、上一首、播放、下一首、愛心（中心、大小、間隔） */
export function buttons(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  gap: number,
  pen: string,
  hot: string,
): void {
  ctx.save();
  ctx.fillStyle = pen;
  ctx.strokeStyle = pen;
  ctx.lineWidth = Math.max(1.4, r * 0.2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const u = x + s * gap;
    ctx.beginPath();
    ctx.moveTo(u + s * r * 0.45, y);
    ctx.lineTo(u - s * r * 0.55, y - r * 0.62);
    ctx.lineTo(u - s * r * 0.55, y + r * 0.62);
    ctx.fill();
    ctx.fillRect(u + (s > 0 ? r * 0.45 : -r * 0.63), y - r * 0.62, r * 0.18, r * 1.24);
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 1.5, 0, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.8, y);
  ctx.lineTo(x - r * 0.46, y - r * 0.74);
  ctx.lineTo(x - r * 0.46, y + r * 0.74);
  ctx.fill();
  /* 隨機播放 */
  const u = x - gap * 2 + r * 0.2;
  ctx.beginPath();
  ctx.moveTo(u - r * 0.8, y - r * 0.4);
  ctx.bezierCurveTo(u, y - r * 0.4, u, y + r * 0.4, u + r * 0.7, y + r * 0.4);
  ctx.moveTo(u - r * 0.8, y + r * 0.4);
  ctx.bezierCurveTo(u, y + r * 0.4, u, y - r * 0.4, u + r * 0.7, y - r * 0.4);
  for (const s of [-1, 1]) {
    ctx.moveTo(u + r * 0.4, y + s * r * 0.4 - r * 0.28);
    ctx.lineTo(u + r * 0.74, y + s * r * 0.4);
    ctx.lineTo(u + r * 0.4, y + s * r * 0.4 + r * 0.28);
  }
  ctx.stroke();
  ctx.fillStyle = hot;
  const p = new Path2D();
  p.addPath(maskPath('heart', r * 1.6, r * 1.45), { e: x + gap * 2 - r, f: y - r * 0.7 });
  ctx.fill(p);
  ctx.restore();
}

export function drawFrame(ctx: Ctx, f: FrameSpec, inside?: Inside): void {
  const { w, h, a, b, c, line: n, style, seed } = f;
  /* 有字和按鈕的框只配得上方方的外形 */
  const mask = PRINTED.has(style) && !BOXY.has(f.mask) ? 'round' : f.mask;
  const m = Math.min(w, h);
  const outer = maskPath(mask, w, h, seed);
  const [pt, pr, pb, pl] = padding(f);
  const o = { x: pl, y: pt, w: w - pl - pr, h: h - pt - pb };
  const hole = new Path2D();
  hole.addPath(maskPath(mask === 'stub' ? 'round' : mask, o.w, o.h, seed), { e: o.x, f: o.y });
  const dark = lum(b) < 0.5;

  /* ---------- 後面 ---------- */
  ctx.save();
  if (style === 'board') {
    /* 看板：後面的桁架和兩支腳 */
    ctx.strokeStyle = blend(a, b, 0.25);
    ctx.lineWidth = Math.max(2, n * 0.7);
    const legs = [w * 0.16, w * 0.84];
    const foot = h * 1.42;
    for (const x of legs) {
      ctx.fillStyle = blend(a, '#000000', 0.25);
      ctx.fillRect(x - n * 1.1, h * 0.9, n * 2.2, foot - h * 0.9);
    }
    ctx.beginPath();
    const top = h * 1.03;
    const low = h * 1.13;
    const cells = 14;
    for (let i = 0; i < cells; i++) {
      const x = w * 0.04 + (w * 0.92 * i) / cells;
      const q = (w * 0.92) / cells;
      ctx.moveTo(x, i % 2 ? top : low);
      ctx.lineTo(x + q, i % 2 ? low : top);
    }
    ctx.moveTo(w * 0.04, top);
    ctx.lineTo(w * 0.96, top);
    ctx.moveTo(w * 0.04, low);
    ctx.lineTo(w * 0.96, low);
    ctx.stroke();
    /* 上面的燈 */
    for (let i = 0; i < 5; i++) {
      const x = w * (0.12 + i * 0.19);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x, -h * 0.09, x + w * 0.022, -h * 0.085);
      ctx.stroke();
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.012, -h * 0.1);
      ctx.lineTo(x + w * 0.05, -h * 0.07);
      ctx.lineTo(x + w * 0.014, -h * 0.045);
      ctx.fill();
    }
  }
  if (style === 'neon') {
    ctx.shadowColor = a;
    ctx.shadowBlur = 34 * f.k;
    stroke(ctx, outer, a, n * 1.4);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  /* ---------- 底與內容 ---------- */
  ctx.save();
  if (style === 'photo') {
    ctx.fillStyle = a;
    ctx.fill(outer);
  } else if (style === 'metal' || style === 'board' || style === 'monitor') {
    ctx.fillStyle = steel(ctx, w, h, a);
    ctx.fill(outer);
  } else if (style === 'sticker') {
    /* 白邊的貼紙，貼在底下有一點影子 */
    ctx.shadowColor = rgba('#000000', 0.4);
    ctx.shadowBlur = n * 1.6 * f.k;
    ctx.shadowOffsetY = n * 0.5 * f.k;
    ctx.fillStyle = a;
    ctx.fill(outer);
  } else if (style === 'window' || style === 'ticket' || style === 'player') {
    ctx.fillStyle = style === 'player' ? blend(a, '#ffffff', 0.08) : a;
    ctx.fill(outer);
  } else if (style === 'film') {
    ctx.fillStyle = a;
    ctx.fill(outer);
  }
  ctx.restore();
  ctx.save();
  ctx.clip(hole);
  if (style === 'glass') {
    const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
    g.addColorStop(0, rgba(b, 0.5));
    g.addColorStop(0.5, rgba(b, 0.22));
    g.addColorStop(1, rgba(b, 0.42));
    ctx.fillStyle = g;
  } else if (style === 'plain' || style === 'photo') ctx.fillStyle = b;
  else {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, blend(b, dark ? '#ffffff' : '#000000', 0.07));
    g.addColorStop(1, b);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);
  inside?.(ctx, o);
  if (style === 'glass') {
    /* 斜的反光 */
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, q, s] of [
      [0.08, 0.16, 0.13],
      [0.3, 0.05, 0.1],
      [0.74, 0.12, 0.07],
    ] as const) {
      ctx.fillStyle = rgba('#ffffff', s);
      ctx.beginPath();
      ctx.moveTo(w * x + h * 0.3, 0);
      ctx.lineTo(w * (x + q) + h * 0.3, 0);
      ctx.lineTo(w * (x + q) - h * 0.3, h);
      ctx.lineTo(w * x - h * 0.3, h);
      ctx.fill();
    }
  }
  if (style === 'monitor') {
    ctx.fillStyle = rgba('#000000', 0.16);
    for (let y = o.y; y < h; y += 5) ctx.fillRect(0, y, w, 2);
  }
  if (style === 'shoji') {
    /* 細格子留在四周，中間空出來看畫面 */
    ctx.strokeStyle = a;
    ctx.lineWidth = Math.max(1.5, n * 0.42);
    const step = Math.max(28, m * 0.11);
    const cols = Math.max(2, Math.round(o.w / step));
    const rows = Math.max(2, Math.round(o.h / step));
    const cw = o.w / cols;
    const ch = o.h / rows;
    const rim = Math.max(1, Math.round(Math.min(cols, rows) * 0.18));
    ctx.beginPath();
    for (let i = 1; i < cols; i++) {
      const full = i <= rim || i >= cols - rim;
      const x = o.x + i * cw;
      if (full) {
        ctx.moveTo(x, o.y);
        ctx.lineTo(x, o.y + o.h);
      } else {
        ctx.moveTo(x, o.y);
        ctx.lineTo(x, o.y + rim * ch);
        ctx.moveTo(x, o.y + o.h - rim * ch);
        ctx.lineTo(x, o.y + o.h);
      }
    }
    for (let j = 1; j < rows; j++) {
      const full = j <= rim || j >= rows - rim;
      const y = o.y + j * ch;
      if (full) {
        ctx.moveTo(o.x, y);
        ctx.lineTo(o.x + o.w, y);
      } else {
        ctx.moveTo(o.x, y);
        ctx.lineTo(o.x + rim * cw, y);
        ctx.moveTo(o.x + o.w - rim * cw, y);
        ctx.lineTo(o.x + o.w, y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  /* ---------- 框 ---------- */
  ctx.save();
  ctx.lineJoin = 'miter';
  const pen = lum(a) > 0.55 ? blend(a, '#000000', 0.78) : blend(a, '#ffffff', 0.88);
  switch (style) {
    case 'plain':
      break;
    case 'sticker':
      stroke(ctx, outer, rgba('#000000', 0.16), Math.max(1, n * 0.12));
      break;
    case 'window': {
      /* 舊電腦的視窗：上面一條標題列、三個鈕 */
      const q = bar(f);
      const s = q * 0.42;
      ctx.save();
      ctx.clip(outer);
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, w, q);
      ctx.fillStyle = lum(c) > 0.55 ? blend(c, '#000000', 0.8) : blend(c, '#ffffff', 0.9);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = Math.max(1.4, q * 0.07);
      for (let i = 0; i < 3; i++) {
        const x = w - q * 0.75 - i * q * 0.78;
        const y = q / 2;
        ctx.strokeRect(x - s * 0.62, y - s * 0.62, s * 1.24, s * 1.24);
        ctx.beginPath();
        if (!i) {
          ctx.moveTo(x - s * 0.3, y - s * 0.3);
          ctx.lineTo(x + s * 0.3, y + s * 0.3);
          ctx.moveTo(x + s * 0.3, y - s * 0.3);
          ctx.lineTo(x - s * 0.3, y + s * 0.3);
        } else if (i === 1) ctx.rect(x - s * 0.3, y - s * 0.28, s * 0.6, s * 0.56);
        else {
          ctx.moveTo(x - s * 0.3, y + s * 0.28);
          ctx.lineTo(x + s * 0.3, y + s * 0.28);
        }
        ctx.stroke();
      }
      ctx.font = `700 ${q * 0.5}px ${f.small}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`${WINDOWS[seed % WINDOWS.length]}`, q * 0.5, q * 0.54, w * 0.5);
      ctx.restore();
      stroke(ctx, outer, pen, Math.max(1.5, n * 0.5));
      ctx.lineWidth = Math.max(1.2, n * 0.35);
      ctx.strokeStyle = pen;
      ctx.beginPath();
      ctx.moveTo(0, q);
      ctx.lineTo(w, q);
      ctx.stroke();
      stroke(ctx, hole, rgba(pen, 0.6), Math.max(1, n * 0.25));
      break;
    }
    case 'player': {
      /* 下面是播放器：時間軸、五顆鈕 */
      const q = h2(f);
      const y = h - q;
      const L = m * 0.09;
      const at = 0.2 + rng(seed)() * 0.6;
      ctx.fillStyle = pen;
      ctx.strokeStyle = pen;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, q * 0.035);
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(L, y + q * 0.27);
      ctx.lineTo(w - L, y + q * 0.27);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(L, y + q * 0.27);
      ctx.lineTo(L + (w - L * 2) * at, y + q * 0.27);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(L + (w - L * 2) * at, y + q * 0.27, q * 0.07, 0, 7);
      ctx.fill();
      ctx.fillStyle = pen;
      const t = q * 0.12;
      ctx.font = `600 ${t}px ${f.small}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(`0${1 + (seed % 4)}:${10 + (seed % 49)}`, L, y + q * 0.44);
      ctx.textAlign = 'right';
      ctx.fillText(`0${4 + (seed % 3)}:${10 + ((seed * 7) % 49)}`, w - L, y + q * 0.44);
      buttons(ctx, w / 2, y + q * 0.7, q * 0.15, Math.min(q * 0.55, (w - L * 2) / 5), pen, c);
      stroke(ctx, outer, pen, Math.max(1.5, n * 0.45));
      stroke(ctx, hole, rgba(pen, 0.5), Math.max(1, n * 0.25));
      break;
    }
    case 'ticket': {
      /* 下面是撕下來的那一截：虛線、編號、條碼 */
      const y = h * 0.72;
      const q = h * 0.28;
      ctx.strokeStyle = pen;
      ctx.fillStyle = pen;
      stroke(ctx, hole, rgba(pen, 0.55), Math.max(1, n * 0.3));
      ctx.setLineDash([m * 0.03, m * 0.026]);
      ctx.lineWidth = Math.max(1.5, n * 0.4);
      ctx.beginPath();
      ctx.moveTo(m * 0.1, y);
      ctx.lineTo(w - m * 0.1, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const L = m * 0.09;
      const s = Math.min(q * 0.34, w * 0.13);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `700 ${s}px ${f.small}`;
      ctx.fillText(
        `No.${String((seed * 137 + 208) % 1000).padStart(3, '0')}`,
        L,
        y + q * 0.33,
        w * 0.5,
      );
      ctx.fillStyle = c;
      ctx.font = `600 ${s * 0.45}px ${f.small}`;
      ctx.fillText('ADMIT ONE', L, y + q * 0.72, w * 0.4);
      ctx.fillStyle = pen;
      const r = rng(seed);
      for (let x = w * 0.58; x < w - L; ) {
        const v = (1 + Math.floor(r() * 3)) * (w / 190);
        ctx.fillRect(x, y + q * 0.2, Math.min(v, w - L - x), q * 0.56);
        x += v + (1 + Math.floor(r() * 2)) * (w / 190);
      }
      stroke(ctx, outer, rgba(pen, 0.8), Math.max(1.2, n * 0.35));
      break;
    }
    case 'double':
      stroke(ctx, outer, a, n * 1.5);
      stroke(ctx, insetPath(mask, w, h, n * 3, seed), a, Math.max(1, n * 0.5));
      break;
    case 'metal':
    case 'board': {
      stroke(ctx, outer, rgba('#ffffff', 0.4), Math.max(1, n * 0.25));
      stroke(ctx, hole, rgba('#000000', 0.7), Math.max(1.5, n * 0.5));
      stroke(
        ctx,
        insetPath(mask, w, h, n * 0.7, seed),
        rgba('#000000', 0.35),
        Math.max(1, n * 0.2),
      );
      if (style === 'metal') {
        const r = Math.max(2, n * 0.62);
        for (const p of along(
          maskPts(mask, w - n * 2.4, h - n * 2.4, seed),
          Math.max(m * 0.42, 60),
        )) {
          const x = p.x + n * 1.2;
          const y = p.y + n * 1.2;
          ctx.fillStyle = blend(a, '#000000', 0.6);
          ctx.beginPath();
          ctx.arc(x, y + r * 0.2, r, 0, 7);
          ctx.fill();
          ctx.fillStyle = blend(a, '#ffffff', 0.45);
          ctx.beginPath();
          ctx.arc(x - r * 0.15, y - r * 0.15, r * 0.66, 0, 7);
          ctx.fill();
        }
      }
      break;
    }
    case 'glass':
      stroke(ctx, outer, rgba(a, 0.85), Math.max(1.5, n * 0.7));
      stroke(ctx, insetPath(mask, w, h, n * 2.2, seed), rgba(a, 0.28), Math.max(1, n * 0.4));
      break;
    case 'neon':
      ctx.shadowColor = a;
      ctx.shadowBlur = 16 * f.k;
      stroke(ctx, outer, blend(a, '#ffffff', 0.5), n);
      ctx.shadowBlur = 0;
      stroke(ctx, insetPath(mask, w, h, n * 3.2, seed), rgba(a, 0.55), Math.max(1, n * 0.4));
      break;
    case 'shoji':
      stroke(ctx, insetPath(mask, w, h, n * 1.1, seed), a, n * 2.2);
      stroke(ctx, hole, rgba('#000000', 0.35), Math.max(1, n * 0.3));
      break;
    case 'ornate': {
      const q = m * 0.13;
      if (f.carved && isBox(mask)) {
        nine(ctx, f.carved, w, h, q * 1.35);
        stroke(ctx, insetPath('rect', w, h, q * 1.12, seed), rgba(b, 0.6), Math.max(1, n * 0.5));
      } else {
        stroke(ctx, insetPath(mask, w, h, q * 0.5, seed), a, q * 0.72);
        stroke(ctx, insetPath(mask, w, h, q * 0.5, seed), blend(a, b, 0.55), q * 0.4);
        const list = along(maskPts(mask, w - q, h - q, seed), q * 0.78);
        ctx.fillStyle = a;
        ctx.strokeStyle = b;
        ctx.lineWidth = Math.max(1, q * 0.05);
        for (const p of list) {
          ctx.save();
          ctx.translate(p.x + q / 2, p.y + q / 2);
          ctx.rotate((p.a * Math.PI) / 180);
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-q * 0.36, 0);
            ctx.bezierCurveTo(-q * 0.2, s * q * 0.5, q * 0.24, s * q * 0.46, q * 0.36, 0);
            ctx.bezierCurveTo(q * 0.1, s * q * 0.16, -q * 0.12, s * q * 0.16, -q * 0.36, 0);
            ctx.fill();
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(q * 0.39, 0, q * 0.1, 0, 7);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        stroke(ctx, insetPath(mask, w, h, q, seed), a, Math.max(1.5, n * 0.5));
      }
      break;
    }
    case 'lace': {
      const q = m * 0.05;
      const list = along(maskPts(mask, w - q, h - q, seed), q * 1.7);
      ctx.fillStyle = a;
      for (const p of list) {
        ctx.beginPath();
        ctx.arc(p.x + q / 2, p.y + q / 2, q, 0, 7);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'destination-out';
      for (const p of list) {
        const t = ((p.a - 90) * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(
          p.x + q / 2 + Math.cos(t) * q * 0.42,
          p.y + q / 2 + Math.sin(t) * q * 0.42,
          q * 0.26,
          0,
          7,
        );
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      stroke(ctx, insetPath(mask, w, h, q, seed), a, Math.max(2, q * 0.34));
      ctx.setLineDash([q * 0.3, q * 0.34]);
      stroke(ctx, insetPath(mask, w, h, q * 1.6, seed), a, Math.max(1, q * 0.13));
      ctx.setLineDash([]);
      break;
    }
    case 'monitor': {
      stroke(ctx, hole, rgba('#000000', 0.8), n * 0.6);
      stroke(ctx, outer, rgba('#ffffff', 0.35), Math.max(1, n * 0.25));
      const s = Math.max(11, m * 0.034);
      ctx.font = `600 ${s}px ${f.small}`;
      ctx.textBaseline = 'middle';
      const y = o.y + s * 1.5;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(o.x + s * 1.3, y, s * 0.42, 0, 7);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.85);
      ctx.textAlign = 'left';
      ctx.fillText('REC', o.x + s * 2.1, y);
      ctx.textAlign = 'right';
      ctx.fillText(`CAM-0${(seed % 8) + 1}  03:1${seed % 10}:27`, o.x + o.w - s, y);
      const L = m * 0.07;
      ctx.strokeStyle = rgba('#ffffff', 0.6);
      ctx.lineWidth = Math.max(1, n * 0.3);
      ctx.beginPath();
      for (const [x, u] of [
        [o.x + s, 1],
        [o.x + o.w - s, -1],
      ] as const) {
        ctx.moveTo(x, o.y + o.h - s - L);
        ctx.lineTo(x, o.y + o.h - s);
        ctx.lineTo(x + u * L, o.y + o.h - s);
      }
      ctx.stroke();
      break;
    }
    case 'film': {
      ctx.globalCompositeOperation = 'destination-out';
      const r = f.h * 0.085;
      const step = r * 0.95;
      const count = Math.floor(w / step);
      const off = (w - count * step) / 2;
      for (let i = 0; i < count; i++)
        for (const y of [r * 0.25, h - r * 0.75]) {
          ctx.beginPath();
          ctx.roundRect(off + i * step + step * 0.22, y, step * 0.56, r * 0.5, r * 0.1);
          ctx.fill();
        }
      break;
    }
    case 'photo': {
      stroke(ctx, hole, rgba('#000000', 0.25), 1);
      if (isBox(mask)) {
        ctx.save();
        ctx.translate(w / 2, 0);
        ctx.rotate(((rng(seed)() - 0.5) * 12 * Math.PI) / 180);
        ctx.fillStyle = rgba(c, 0.72);
        ctx.fillRect(-w * 0.15, -m * 0.045, w * 0.3, m * 0.09);
        ctx.restore();
      }
      break;
    }
    case 'hud': {
      stroke(ctx, outer, rgba(a, 0.55), Math.max(1, n * 0.45));
      /* 粗的四角、刻度、右上的小字 */
      const L = m * 0.13;
      ctx.strokeStyle = a;
      ctx.lineWidth = n * 1.5;
      if (isBox(mask)) {
        const g = n * 1.6;
        ctx.beginPath();
        for (const [x, y, u, v] of [
          [-g, -g, 1, 1],
          [w + g, -g, -1, 1],
          [w + g, h + g, -1, -1],
          [-g, h + g, 1, -1],
        ] as const) {
          ctx.moveTo(x + u * L, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + v * L);
        }
        ctx.stroke();
        ctx.lineWidth = Math.max(1, n * 0.4);
        ctx.beginPath();
        for (let i = 1; i < 24; i++) {
          const x = w * 0.2 + (w * 0.6 * i) / 24;
          const t = i % 4 ? 5 : 11;
          ctx.moveTo(x, h + g + 4);
          ctx.lineTo(x, h + g + 4 + t);
        }
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.fillRect(w * 0.36, -g - n, w * 0.28, n * 2);
        const s = Math.max(9, m * 0.03);
        ctx.font = `600 ${s}px ${f.small}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = a;
        ctx.fillText(`SYS.${String(seed * 137 + 1024).slice(-4)} // ONLINE`, w - L * 1.2, -g - 2);
      } else {
        stroke(ctx, insetPath(mask, w, h, n * 3, seed), rgba(a, 0.4), Math.max(1, n * 0.4));
        ctx.fillStyle = a;
        for (const p of along(maskPts(mask, w, h, seed), Math.max(40, m * 0.5))) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.a * Math.PI) / 180);
          ctx.fillRect(-m * 0.05, -n * 1.1, m * 0.1, n * 2.2);
          ctx.restore();
        }
      }
      break;
    }
    default:
      stroke(ctx, outer, a, n);
  }
  ctx.restore();
}

const FANCY = new Set(['grid', 'mix', 'holo', 'marble', 'crumple']);
/** 圖形的填法 */
export function drawShape(
  ctx: Ctx,
  s: {
    style: string;
    mask: Mask;
    w: number;
    h: number;
    a: string;
    b: string;
    c: string;
    line: number;
    amount: number;
    seed: number;
    grain: number;
  },
  k: number,
): void {
  const { w, h, a, b, line: n, style, mask, seed } = s;
  const p = maskPath(mask, w, h, seed);
  const m = Math.min(w, h);
  if (style === 'outline') {
    stroke(ctx, p, a, n);
    return;
  }
  if (style === 'double') {
    stroke(ctx, p, a, n);
    stroke(
      ctx,
      insetPath(mask, w, h, n * 3 + (m * s.amount) / 1000, seed),
      a,
      Math.max(1, n * 0.5),
    );
    return;
  }
  const { canvas, ctx: g } = layer(w, h, k);
  if (style === 'solid') {
    g.fillStyle = a;
    g.fill(p);
  } else if (style === 'fade' || style === 'grain') {
    /* 上濃下淡；顆粒＝淡的地方碎成點 */
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, a);
    f.addColorStop(Math.max(0.02, 1 - s.amount / 100), a);
    f.addColorStop(1, style === 'fade' ? rgba(a, 0) : b);
    g.fillStyle = f;
    g.fill(p);
    if (style === 'grain') {
      const r = rng(seed);
      g.save();
      g.clip(p);
      const size = Math.max(1.4, m / 420);
      const count = Math.min(26000, Math.round((w * h) / (size * size * 26)));
      for (let i = 0; i < count; i++) {
        const y = r() ** 0.7 * h;
        const t = (y / h - (1 - s.amount / 100)) / Math.max(0.05, s.amount / 100);
        g.fillStyle = r() < t ? b : a;
        const q = size * (0.6 + r());
        g.fillRect(r() * w, y, q, q);
      }
      g.restore();
    }
  } else if (FANCY.has(style)) {
    g.save();
    g.clip(p);
    const put = (q: CanvasImageSource) => {
      g.imageSmoothingQuality = 'high';
      g.drawImage(q, 0, 0, w, h);
    };
    if (style === 'grid') gridFill(g, w, h, a, b, s.amount, Math.max(1.6, n));
    else if (style === 'mix') mixFill(g, w, h, [a, b, s.c], seed);
    else if (style === 'holo') holoFill(g, w, h, a, s.c, seed);
    else if (style === 'marble')
      put(marbleFill(w, h, k, [a, b, s.c], s.amount, seed) as CanvasImageSource);
    else put(crumpleFill(w, h, k, a, s.amount, seed) as CanvasImageSource);
    g.restore();
  } else {
    g.save();
    g.clip(p);
    const step = 6 + (s.amount / 100) * 40;
    g.fillStyle = a;
    g.strokeStyle = a;
    if (style === 'stripes' || style === 'hatch') {
      g.lineWidth = style === 'hatch' ? Math.max(1, n * 0.6) : step / 2;
      g.beginPath();
      for (let x = -h; x < w + h; x += step) {
        g.moveTo(x, h);
        g.lineTo(x + h, 0);
      }
      if (style === 'hatch')
        for (let x = -h; x < w + h; x += step) {
          g.moveTo(x, 0);
          g.lineTo(x + h, h);
        }
      g.stroke();
    } else if (style === 'check') {
      for (let y = 0, j = 0; y < h; y += step, j++)
        for (let x = j % 2 ? step : 0; x < w; x += step * 2) g.fillRect(x, y, step, step);
    } else {
      for (let y = 0, j = 0; y < h + step; y += step * 0.86, j++)
        for (let x = j % 2 ? step / 2 : 0; x < w + step; x += step) {
          const r = step * 0.56 * (1 - y / h) ** 0.8;
          if (!(r > 0.3)) continue;
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        }
    }
    g.restore();
  }
  grainOver(g, w, h, s.grain / 100);
  ctx.drawImage(canvas as CanvasImageSource, 0, 0, w, h);
}
export { toPath };
