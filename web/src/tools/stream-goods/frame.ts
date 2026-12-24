/** 框、底紋、字：四種成品共用的畫法 */
import { estimateTextWidth, num, type Shape } from '@/core/vector';
import { charm as charmShape } from '@/core/vector/charms';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  path,
  polygon,
  rect,
  text,
} from '@/core/vector/kit';
import type { Corner, Theme } from './themes';

/** 同樣的字級，有些字型特別寬 */
const WIDE: Record<string, number> = {
  'Press Start 2P': 0.6,
  Orbitron: 0.82,
  Cinzel: 0.94,
  Poppins: 0.92,
  Caveat: 1.2,
  'Cormorant Garamond': 1.12,
};
/** 估計寬度時的倍率 */
const ROOM: Record<string, number> = {
  'Press Start 2P': 1.9,
  Orbitron: 1.4,
  Poppins: 1.12,
  Cinzel: 1.2,
};
export type FontRole = 'body' | 'head' | 'num';
export interface Say {
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  role?: FontRole;
  weight?: number;
  /** 放不下就縮小 */
  max?: number;
  opacity?: number;
}
/** 一行字；y 是字的中線 */
export function say(
  t: Theme,
  words: string,
  x: number,
  y: number,
  size: number,
  o: Say = {},
): Shape {
  const role = o.role ?? 'body';
  const latin = role === 'num' && /^[\x20-\x7e–：～]*$/.test(words);
  const family = latin ? t.num : role === 'head' || role === 'num' ? t.head : t.body;
  let s = size * (WIDE[family] ?? 1);
  if (o.max) {
    const w = estimateTextWidth(words, s) * (ROOM[family] ?? 1.02);
    if (w > o.max) s = Math.max(8, (s * o.max) / w);
  }
  return text(words, x, y + s * (latin ? 0.04 : 0.01), s, {
    fill: o.fill ?? t.text,
    anchor: o.anchor ?? 'start',
    /* 名稱裡有數字開頭的字，不加引號瀏覽器不認得 */
    family: / \d/.test(family) ? `"${family}"` : family,
    weight: o.weight ?? (role === 'body' ? (t.weight === 400 ? 400 : 500) : t.weight),
    opacity: o.opacity,
  });
}

/** 一個框的外形 */
export function outline(corner: Corner, x: number, y: number, w: number, h: number): string {
  const m = Math.min(w, h);
  const [r, b] = [x + w, y + h];
  const n = (...v: number[]) => v.map(num).join(' ');
  switch (corner) {
    case 'square':
    case 'tape':
      return `M${n(x, y)}H${num(r)}V${num(b)}H${num(x)}Z`;
    case 'round': {
      const c = Math.min(28, m * 0.24);
      return `M${n(x + c, y)}H${num(r - c)}Q${n(r, y, r, y + c)}V${num(b - c)}Q${n(r, b, r - c, b)}H${num(x + c)}Q${n(x, b, x, b - c)}V${num(y + c)}Q${n(x, y, x + c, y)}Z`;
    }
    case 'cut': {
      const c = Math.min(26, m * 0.22);
      return polygon([
        [x + c, y],
        [r, y],
        [r, b - c],
        [r - c, b],
        [x, b],
        [x, y + c],
      ]);
    }
    case 'ticket': {
      const c = Math.min(20, m * 0.17);
      return `M${n(x + c, y)}H${num(r - c)}A${n(c, c, 0, 0, 0, r, y + c)}V${num(b - c)}A${n(c, c, 0, 0, 0, r - c, b)}H${num(x + c)}A${n(c, c, 0, 0, 0, x, b - c)}V${num(y + c)}A${n(c, c, 0, 0, 0, x + c, y)}Z`;
    }
    case 'pixel': {
      const p = Math.max(3, Math.min(8, m * 0.06));
      return polygon([
        [x + 2 * p, y],
        [r - 2 * p, y],
        [r - 2 * p, y + p],
        [r - p, y + p],
        [r - p, y + 2 * p],
        [r, y + 2 * p],
        [r, b - 2 * p],
        [r - p, b - 2 * p],
        [r - p, b - p],
        [r - 2 * p, b - p],
        [r - 2 * p, b],
        [x + 2 * p, b],
        [x + 2 * p, b - p],
        [x + p, b - p],
        [x + p, b - 2 * p],
        [x, b - 2 * p],
        [x, y + 2 * p],
        [x + p, y + 2 * p],
        [x + p, y + p],
        [x + 2 * p, y + p],
      ]);
    }
    case 'scallop': {
      /* 每一邊排整數個半圓 */
      const step = Math.max(12, Math.min(26, m * 0.2));
      const side = (len: number) => Math.max(2, Math.round(len / step));
      const [a, c] = [side(w), side(h)];
      const [dx, dy] = [w / a, h / c];
      let d = `M${n(x, y)}`;
      for (let i = 1; i <= a; i++) d += `A${n(dx / 2, dx / 2.6, 0, 0, 1, x + dx * i, y)}`;
      for (let i = 1; i <= c; i++) d += `A${n(dy / 2.6, dy / 2, 0, 0, 1, r, y + dy * i)}`;
      for (let i = 1; i <= a; i++) d += `A${n(dx / 2, dx / 2.6, 0, 0, 1, r - dx * i, b)}`;
      for (let i = 1; i <= c; i++) d += `A${n(dy / 2.6, dy / 2, 0, 0, 1, x, b - dy * i)}`;
      return `${d}Z`;
    }
  }
}
export interface Box {
  fill?: string;
  stroke?: string;
  width?: number;
  /** 不要裡面那圈線 */
  plain?: boolean;
  opacity?: number;
}
/** 一張卡片：影子、底、邊、裡面的細線 */
export function box(t: Theme, x: number, y: number, w: number, h: number, o: Box = {}): Shape[] {
  const d = outline(t.corner, x, y, w, h);
  const width = o.width ?? Math.max(2, Math.min(5, h * 0.03));
  const edge = o.stroke ?? t.main;
  const items: Shape[] = [];
  if (t.glow)
    for (const [k, a] of [
      [5, 0.1],
      [3.2, 0.16],
      [1.9, 0.24],
    ] as const)
      items.push(path(d, { stroke: edge, width: width * k, opacity: a, join: 'round' }));
  else
    items.push({
      type: 'group',
      y: Math.min(8, h * 0.05),
      items: [path(d, { fill: '#000000', opacity: 0.1 })],
    });
  items.push(path(d, { fill: o.fill ?? t.card, stroke: edge, width, join: 'round' }));
  if (t.double && !o.plain && h > 60) {
    const g = t.corner === 'scallop' ? 9 : 8;
    items.push(
      path(
        outline(t.corner === 'scallop' ? 'round' : t.corner, x + g, y + g, w - g * 2, h - g * 2),
        {
          stroke: alpha(edge, 0.45),
          width: 1.6,
          dash: t.corner === 'scallop' ? [6, 5] : undefined,
        },
      ),
    );
  }
  if (t.corner === 'tape' && !o.plain) {
    const l = Math.min(90, w * 0.24);
    items.push({
      type: 'group',
      x: x + w / 2,
      y,
      rotate: -2,
      items: [rect(-l / 2, -11, l, 22, { fill: alpha(t.sub, 0.72) })],
    });
  }
  return o.opacity === undefined ? items : [{ type: 'group', items, opacity: o.opacity }];
}

/** 整張的底：漸層＋底紋 */
export function backdrop(t: Theme, w: number, h: number): Shape[] {
  const [a, b] = t.bg;
  const items: Shape[] = [rect(0, 0, w, h, { fill: linear(0, 0, 0, h, [0, a], [1, b]) })];
  const tint = (o: number) => alpha(t.main, o);
  const { next: r } = createRandom(7);
  switch (t.pattern) {
    case 'dots':
      for (let y = 0, j = 0; y <= h + 40; y += 44, j++)
        for (let x = j % 2 ? 22 : 0; x <= w + 20; x += 44)
          items.push(circle(x, y, 6, { fill: '#ffffff', opacity: 0.55 }));
      break;
    case 'checks':
      for (let y = 0; y < h; y += 80) items.push(rect(0, y, w, 40, { fill: tint(0.1) }));
      for (let x = 0; x < w; x += 80) items.push(rect(x, 0, 40, h, { fill: tint(0.1) }));
      break;
    case 'stripes':
      for (let x = -h; x < w; x += 64)
        items.push(
          path(
            polygon([
              [x, h],
              [x + 26, h],
              [x + 26 + h, 0],
              [x + h, 0],
            ]),
            { fill: tint(0.05) },
          ),
        );
      break;
    case 'grid':
      for (let x = 0; x <= w; x += 48)
        items.push(line(x, 0, x, h, { stroke: tint(0.16), width: 1.5 }));
      for (let y = 0; y <= h; y += 48)
        items.push(line(0, y, w, y, { stroke: tint(0.16), width: 1.5 }));
      break;
    case 'charms':
      for (let y = 40, j = 0; y < h + 40; y += 110, j++)
        for (let x = j % 2 ? 90 : 20; x < w + 40; x += 140)
          items.push(charmShape(t.charm, x, y, 40, { fill: tint(0.14) }, r() * 50 - 25));
      break;
    case 'stars':
      for (let i = 0; i < (w * h) / 9000; i++) {
        const s = r();
        items.push(
          circle(r() * w, r() * h, 0.8 + s * s * 3, { fill: '#ffffff', opacity: 0.25 + r() * 0.6 }),
        );
      }
      for (let i = 0; i < 14; i++)
        items.push(
          charmShape('star', r() * w, r() * h, 14 + r() * 22, { fill: tint(0.6) }, r() * 40),
        );
      break;
    case 'waves': {
      const s = 60;
      for (let y = h + s, j = 0; y > h * 0.52; y -= s * 0.5, j++)
        for (let x = j % 2 ? 0 : s; x <= w + s; x += s * 2)
          for (const k of [1, 0.68, 0.36])
            items.push(
              circle(x, y, s * k, {
                fill: k === 1 ? alpha(b, 0.9) : undefined,
                stroke: tint(0.22),
                width: 2.5,
              }),
            );
      break;
    }
    case 'scan':
      for (let y = 0; y < h; y += 6)
        items.push(rect(0, y, w, 2, { fill: '#000000', opacity: 0.28 }));
      break;
    case 'diamonds':
      for (let y = 0, j = 0; y <= h + 60; y += 45, j++)
        for (let x = j % 2 ? 45 : 0; x <= w + 45; x += 90)
          items.push(
            path(
              polygon([
                [x, y - 14],
                [x + 10, y],
                [x, y + 14],
                [x - 10, y],
              ]),
              { fill: tint(0.12) },
            ),
          );
      break;
    case 'none':
      break;
  }
  return items;
}
/** 標題兩邊的小圖案 */
export const mark = (
  t: Theme,
  x: number,
  y: number,
  size: number,
  fill = t.sub,
  rotate = 0,
): Shape => charmShape(t.charm, x, y, size, { fill }, rotate);
