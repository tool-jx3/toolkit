/** 書架的圖：一本一條書背，顏色依系統，沒買的是虛線框 */
import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth } from '@/core/vector';
import { fitSize, lightness, line, linear, mix, rect, text, vertical } from '@/core/vector/kit';
import { type Book, KIND_LABEL, keyOf, nameOf } from './model';

const COLORS = [
  '#7a3b3b',
  '#2f5d62',
  '#8a6a2f',
  '#3f4e7a',
  '#5b7044',
  '#7c4a72',
  '#a8643a',
  '#34495e',
  '#6d6a5f',
  '#94763c',
  '#4c7a6b',
  '#8c4f5e',
];
export const MAX_DRAWN = 400;
const W = 1200;
const PAD = 40;
const SHELF = 300;

const hash = (s: string): number => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ (c.codePointAt(0) ?? 0), 16777619);
  /* 相近的字（第 1 集、第 2 集）也要分散 */
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};
const isWide = (s: string) => /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(s);

function spine(b: Book, x: number, base: number, color: string): { w: number; items: Shape[] } {
  /* 集數寫在書背下面，上面只寫系列名稱 */
  const name = b.volume !== null && b.series.trim() && !b.wish ? b.series.trim() : nameOf(b);
  const h = hash(b.series.trim() ? keyOf(b.series) : name);
  const w = 40 + (h % 5) * 4;
  const tall = 218 + ((h >>> 4) % 6) * 8;
  const y = base - tall;
  const ghost = b.wish || !!b.lentTo.trim();
  const face = ghost ? '#efe4cf' : color;
  const ink = ghost ? '#6b5b45' : lightness(face) > 0.6 ? '#2c2a26' : '#fbf6ea';
  const items: Shape[] = [
    rect(x + 1, y, w - 2, tall, {
      fill: ghost
        ? face
        : linear(
            x,
            0,
            x + w,
            0,
            [0, mix(face, '#000000', 0.28)],
            [0.18, mix(face, '#ffffff', 0.12)],
            [0.8, face],
            [1, mix(face, '#000000', 0.3)],
          ),
      radius: 3,
      ...(ghost ? { stroke: '#8d7a5c', width: 1.5, dash: [5, 4] } : {}),
    }),
  ];
  if (!ghost)
    for (const at of [16, tall - 40])
      items.push(
        line(x + 1, y + at, x + w - 1, y + at, { stroke: '#e7d3a1', width: 2, opacity: 0.75 }),
      );
  const tag = b.wish ? '想買' : b.lentTo.trim() ? '借出' : b.volume !== null ? `${b.volume}` : '';
  if (tag)
    items.push(
      text(tag, x + w / 2, y + tall - 20, fitSize(tag, 17, w - 10), {
        anchor: 'middle',
        weight: 700,
        fill: ink,
      }),
    );
  const top = y + 26;
  const room = tall - 74;
  const mid = x + w / 2;
  if (isWide(name)) {
    const chars = [...name];
    const size = Math.max(11, Math.min(20, room / (chars.length * 1.12)));
    const fit = Math.floor(room / (size * 1.12));
    const shown = chars.length > fit ? `${chars.slice(0, fit - 1).join('')}…` : name;
    items.push(...vertical(shown, mid, top + size / 2, size, { fill: ink, weight: 700 }));
  } else {
    const size = fitSize(name, 19, room, 11);
    let shown = name;
    while (shown.length > 1 && estimateTextWidth(shown, size) > room) shown = shown.slice(0, -2);
    items.push(
      text(shown === name ? name : `${shown.trimEnd()}…`, mid, top, size, {
        rotate: 90,
        weight: 700,
        fill: ink,
      }),
    );
  }
  return { w, items };
}

export function shelfPicture(title: string, books: readonly Book[]): Picture {
  const list = books.slice(0, MAX_DRAWN);
  const groupOf = (b: Book) => b.system.trim() || KIND_LABEL[b.kind];
  const names = [...new Set(list.map(groupOf))];
  const colorOf = new Map(names.map((n, i) => [n, COLORS[i % COLORS.length]!]));
  const ink = '#3a2c1e';
  const wish = list.filter((b) => b.wish).length;
  const sum = [`${list.length - wish} 本`, wish ? `想買 ${wish} 本` : '']
    .filter(Boolean)
    .join('，');
  const head = title.trim() || '書架';
  const items: Shape[] = [
    text(head, PAD, 60, fitSize(head, 42, W - PAD * 2 - 280), { weight: 900, fill: ink }),
    text(sum, W - PAD, 62, 22, { anchor: 'end', fill: '#7a664c' }),
  ];
  let y = 104;
  let i = 0;
  do {
    const base = y + SHELF - 24;
    items.push(rect(PAD - 14, y, W - PAD * 2 + 28, SHELF - 24, { fill: '#d9c39c', radius: 2 }));
    items.push(rect(PAD - 14, y, W - PAD * 2 + 28, 14, { fill: '#000000', opacity: 0.12 }));
    let x = PAD;
    while (i < list.length) {
      const b = list[i]!;
      const s = spine(b, x, base, colorOf.get(groupOf(b))!);
      if (x + s.w > W - PAD) break;
      items.push(...s.items);
      x += s.w;
      i++;
    }
    items.push(
      rect(PAD - 22, base, W - PAD * 2 + 44, 18, { fill: '#8b6138', radius: 2 }),
      rect(PAD - 22, base, W - PAD * 2 + 44, 4, { fill: '#b58552', radius: 2 }),
    );
    y += SHELF;
  } while (i < list.length);
  /* 圖例：哪個顏色是哪個系統 */
  y += 14;
  let x = PAD;
  for (const n of names) {
    const w = 34 + estimateTextWidth(n, 19) + 26;
    if (x + w > W - PAD && x > PAD) {
      x = PAD;
      y += 34;
    }
    items.push(
      rect(x, y - 9, 18, 18, { fill: colorOf.get(n), radius: 3 }),
      text(n, x + 26, y, 19, { fill: ink }),
    );
    x += w;
  }
  if (books.length > MAX_DRAWN) {
    y += 34;
    items.push(
      text(`只畫前 ${MAX_DRAWN} 本，共 ${books.length} 本`, PAD, y, 18, { fill: '#7a664c' }),
    );
  }
  return { width: W, height: y + 36, background: '#f1e4cb', items };
}
