/**
 * 拍好之後畫上去的：筆畫、貼紙、文字。
 * 每一個都屬於某一格或整張相紙（從哪裡開始畫就是誰的），座標以那一塊的中心為 0、寬度為 1000，
 * 換版面時會跟著那一格走。
 */
import type { AssetImageRef } from '@/core/assets';
import { type Ctx, flower, heart, type Picture, star, tint } from './backdrop';
import { cellsOf, layoutOf, type PaperDoc } from './sheet';
import { drawSticker, type StickerId } from './stickers';

export const PEN_LABEL = {
  pen: '圓筆',
  outline: '白邊筆',
  marker: '螢光筆',
  neon: '霓虹筆',
  crayon: '蠟筆',
  dash: '縫線',
  candy: '糖果',
  dots: '圓點',
  hearts: '愛心',
  stars: '星星',
  flowers: '小花',
  glitter: '亮粉',
  eraser: '橡皮擦',
} as const;
export type PenId = keyof typeof PEN_LABEL;
export const PENS = Object.keys(PEN_LABEL) as PenId[];
export const TEXT_LOOK = {
  outline: '白邊字',
  hollow: '色邊字',
  plain: '普通',
  bubble: '對話框',
  tag: '標籤',
} as const;
export type TextLook = keyof typeof TEXT_LOOK;

interface Owned {
  id: string;
  /** 第幾格；-1＝整張相紙 */
  on: number;
}
export interface Stroke extends Owned {
  kind: 'pen';
  pen: PenId;
  c: string;
  w: number;
  p: number[];
}
export interface Placed extends Owned {
  x: number;
  y: number;
  size: number;
  turn: number;
  flip: boolean;
  c: string;
}
export interface Sticker extends Placed {
  kind: 'pic';
  pic: StickerId | 'image';
  image: AssetImageRef | null;
}
export interface Words extends Placed {
  kind: 'text';
  text: string;
  look: TextLook;
}
export type Mark = Stroke | Sticker | Words;
export const MAX_MARKS = 300;
export const MAX_POINTS = 600;

export interface Owner {
  cx: number;
  cy: number;
  /** 1000 分之一的寬度 */
  k: number;
}
export function ownerOf(p: PaperDoc, on: number): Owner | null {
  const l = layoutOf(p.layout);
  if (on < 0) return { cx: l.w / 2, cy: l.h / 2, k: l.w / 1000 };
  const c = cellsOf(p)[on];
  return c ? { cx: c[0] + c[2] / 2, cy: c[1] + c[3] / 2, k: c[2] / 1000 } : null;
}
/** 相紙上的這一點在哪一格 */
export function cellAt(p: PaperDoc, x: number, y: number): number {
  return cellsOf(p).findIndex(([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h);
}

function path(c: Ctx, p: readonly number[]): void {
  c.beginPath();
  c.moveTo(p[0] as number, p[1] as number);
  if (p.length < 4) {
    c.lineTo((p[0] as number) + 0.01, p[1] as number);
    return;
  }
  for (let i = 2; i < p.length - 2; i += 2) {
    const [x, y, u, v] = [p[i], p[i + 1], p[i + 2], p[i + 3]] as [number, number, number, number];
    c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
  }
  c.lineTo(p[p.length - 2] as number, p[p.length - 1] as number);
}
/** 沿著線每隔一段放一個 */
function along(
  p: readonly number[],
  gap: number,
  put: (x: number, y: number, a: number, i: number) => void,
): void {
  let left = 0;
  let n = 0;
  if (p.length < 4) {
    put(p[0] as number, p[1] as number, 0, 0);
    return;
  }
  for (let i = 0; i < p.length - 2; i += 2) {
    const [x, y, u, v] = [p[i], p[i + 1], p[i + 2], p[i + 3]] as [number, number, number, number];
    const d = Math.hypot(u - x, v - y);
    const a = Math.atan2(v - y, u - x);
    let t = left;
    while (t <= d) {
      put(x + ((u - x) * t) / (d || 1), y + ((v - y) * t) / (d || 1), a, n++);
      t += gap;
    }
    left = t - d;
  }
}
const wild = (i: number, s: number): number => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** 一筆（座標已經換到這一塊的單位） */
export function drawStroke(c: Ctx, s: Pick<Stroke, 'pen' | 'c' | 'w' | 'p'>): void {
  const { w } = s;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = s.c;
  const line = (width: number, color?: string) => {
    if (color) c.strokeStyle = color;
    c.lineWidth = width;
    path(c, s.p);
    c.stroke();
  };
  const px = c.getTransform().a || 1;
  switch (s.pen) {
    case 'eraser':
      c.globalCompositeOperation = 'destination-out';
      line(w * 2, '#000');
      break;
    case 'marker':
      c.globalAlpha = 0.5;
      c.lineCap = 'butt';
      line(w * 2.4);
      break;
    case 'outline':
      line(w * 2.1, '#ffffff');
      line(w, s.c);
      break;
    case 'neon':
      c.shadowColor = s.c;
      c.shadowBlur = w * 1.7 * px;
      line(w * 1.15, s.c);
      line(w * 1.15, s.c);
      c.shadowBlur = 0;
      line(w * 0.5, tint(s.c, 0.88));
      break;
    case 'crayon':
      c.globalAlpha = 0.34;
      for (let k = 0; k < 7; k++) {
        c.save();
        c.translate((wild(k, 1) - 0.5) * w * 0.8, (wild(k, 2) - 0.5) * w * 0.8);
        c.setLineDash([w * (0.9 + wild(k, 3) * 2.4), w * (0.1 + wild(k, 4) * 0.28)]);
        line(w * 0.52);
        c.restore();
      }
      break;
    case 'dash':
      c.setLineDash([w * 2.2, w * 2]);
      line(w);
      break;
    case 'candy':
      line(w * 1.7, '#ffffff');
      line(w * 1.35, s.c);
      c.setLineDash([w * 0.1, w * 1.5]);
      c.lineCap = 'round';
      line(w * 0.6, '#ffffff');
      break;
    case 'dots':
      along(s.p, w * 1.9, (x, y) => {
        c.beginPath();
        c.arc(x, y, w * 0.68, 0, Math.PI * 2);
        c.fill();
      });
      break;
    case 'hearts':
    case 'stars':
      along(s.p, w * 3.1, (x, y, _a, i) => {
        c.save();
        c.translate(x, y);
        c.rotate((wild(i, 5) - 0.5) * 0.7);
        const r = w * (1.05 + wild(i, 6) * 0.3);
        c.lineWidth = w * 0.7;
        c.lineJoin = 'round';
        c.strokeStyle = '#ffffff';
        if (s.pen === 'hearts') heart(c, 0, 0, r);
        else star(c, 0, 0, r * 1.25, 5, 0.52);
        c.stroke();
        c.fill();
        c.restore();
      });
      break;
    case 'flowers':
      along(s.p, w * 3.5, (x, y, a, i) => {
        c.save();
        c.translate(x, y);
        c.rotate(a + i);
        flower(c, 0, 0, w * 1.9, i % 3 === 2 ? '#ffffff' : s.c, i % 3 === 2 ? s.c : '#ffd45e');
        c.restore();
      });
      break;
    case 'glitter':
      along(s.p, w * 0.16, (x, y, _a, i) => {
        const r = w * (0.12 + wild(i, 3) ** 2 * 0.62);
        const [dx, dy] = [(wild(i, 1) - 0.5) * w * 3, (wild(i, 2) - 0.5) * w * 3];
        c.fillStyle = [s.c, tint(s.c, 0.5), '#ffffff', tint(s.c, 0.25)][i % 4] as string;
        star(c, x + dx, y + dy, r, 4, 0.34);
        c.fill();
      });
      break;
    default:
      line(w);
  }
  c.restore();
}

/** 文字占多大（單位同座標；size＝字高） */
function layoutWords(c: Ctx, m: Words, font: (px: number) => string) {
  c.font = font(m.size);
  const lines = m.text.split('\n').slice(0, 5);
  const wide = Math.max(m.size * 0.4, ...lines.map((s) => c.measureText(s).width));
  return { lines, w: wide, h: lines.length * m.size * 1.16 };
}
function drawWords(c: Ctx, m: Words, font: (px: number) => string): void {
  const { lines, w, h } = layoutWords(c, m, font);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const s = m.size;
  const each = (put: (t: string, y: number) => void) => {
    for (const [i, t] of lines.entries())
      put(t, (i - (lines.length - 1) / 2) * s * 1.16 + s * 0.05);
  };
  let ink = m.c;
  if (m.look === 'bubble' || m.look === 'tag') {
    const [a, b] = [w / 2 + s * 0.55, h / 2 + s * 0.24];
    c.beginPath();
    if (m.look === 'bubble') {
      c.roundRect(-a, -b, a * 2, b * 2, Math.min(a, b) * 0.9);
      c.moveTo(-a * 0.5, b * 0.7);
      c.quadraticCurveTo(-a * 0.55, b * 1.35, -a * 0.72, b + s * 0.62);
      c.quadraticCurveTo(-a * 0.3, b * 1.3, -a * 0.12, b * 0.7);
      c.fillStyle = '#ffffff';
      c.strokeStyle = m.c;
      c.lineWidth = s * 0.13;
      c.stroke();
      c.fill();
    } else {
      c.roundRect(-a, -b, a * 2, b * 2, s * 0.2);
      c.fillStyle = m.c;
      c.fill();
      ink = '#ffffff';
    }
  }
  if (m.look === 'outline' || m.look === 'hollow') {
    c.strokeStyle = m.look === 'outline' ? '#ffffff' : m.c;
    c.lineWidth = s * 0.24;
    each((t, y) => c.strokeText(t, 0, y));
    if (m.look === 'hollow') ink = '#ffffff';
  }
  c.fillStyle = ink;
  each((t, y) => c.fillText(t, 0, y));
}
export interface MarkTools {
  font: (px: number) => string;
  image: (id: string) => Picture | null;
}
/** 貼紙、文字的外框大小（座標單位） */
export function sizeOf(m: Sticker | Words, font: (px: number) => string): [number, number] {
  if (m.kind === 'pic') {
    const k = m.pic === 'image' && m.image ? m.image.width / m.image.height : 1;
    return k >= 1 ? [m.size, m.size / k] : [m.size * k, m.size];
  }
  const c = document.createElement('canvas').getContext('2d');
  if (!c) return [m.size, m.size];
  const { w, h } = layoutWords(c, m, font);
  const pad = m.look === 'bubble' || m.look === 'tag' ? m.size : m.size * 0.2;
  return [w + pad, h + pad * 0.5];
}

let scratch: HTMLCanvasElement | null = null;
/** 全部畫上去。c 已經縮放成相紙的單位；px＝一個單位是幾個像素 */
export function drawMarks(
  c: Ctx,
  p: PaperDoc,
  marks: readonly Mark[],
  tools: MarkTools,
  px: number,
  skip?: string,
): void {
  const at = (x: Ctx, m: Mark, draw: () => void) => {
    const o = ownerOf(p, m.on);
    if (!o) return;
    x.save();
    x.translate(o.cx, o.cy);
    x.scale(o.k, o.k);
    draw();
    x.restore();
  };
  const strokes = marks.filter((m): m is Stroke => m.kind === 'pen');
  if (strokes.length) {
    const l = layoutOf(p.layout);
    /* 橡皮擦只擦筆畫：筆畫先畫在自己的一層 */
    const erase = strokes.some((s) => s.pen === 'eraser');
    if (erase) {
      scratch ??= document.createElement('canvas');
      scratch.width = Math.max(1, Math.round(l.w * px));
      scratch.height = Math.max(1, Math.round(l.h * px));
      const x = scratch.getContext('2d');
      if (x) {
        x.scale(px, px);
        for (const s of strokes) at(x, s, () => drawStroke(x, s));
        c.drawImage(scratch, 0, 0, l.w, l.h);
      }
    } else for (const s of strokes) at(c, s, () => drawStroke(c, s));
  }
  for (const m of marks) {
    if (m.kind === 'pen' || m.id === skip) continue;
    at(c, m, () => {
      c.translate(m.x, m.y);
      c.rotate((m.turn * Math.PI) / 180);
      if (m.kind === 'text') {
        drawWords(c, m, tools.font);
        return;
      }
      if (m.flip) c.scale(-1, 1);
      if (m.pic === 'image') {
        const img = m.image ? tools.image(m.image.id) : null;
        const [w, h] = sizeOf(m, tools.font);
        if (img) c.drawImage(img, -w / 2, -h / 2, w, h);
        return;
      }
      drawSticker(c, m.pic, m.c, m.size, px);
    });
  }
}
