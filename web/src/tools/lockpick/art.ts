/** 主持人的解答圖：每一圈用哪幾支、轉到哪裡 */
import { num, type Picture, type Shape } from '@/core/vector';
import { circle, fitSize, line, path, text } from '@/core/vector/kit';
import type { Built } from './model';
import { SLOTS, turned } from './rules';
import { LEVEL_LABEL } from './strings';

const INK = '#23262b';
export const PICK_COLORS = [
  '#c8372d',
  '#2f6fb5',
  '#2f855a',
  '#c98a12',
  '#6b46c1',
  '#0f7f88',
  '#b83280',
  '#6b5b3e',
  '#4a7c10',
  '#935116',
  '#3c4f9e',
  '#8a1c4a',
];
const wedge = (cx: number, cy: number, r0: number, r1: number, i: number): string => {
  const step = 360 / SLOTS;
  const p = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${num(cx + Math.cos(a) * r)} ${num(cy + Math.sin(a) * r)}`;
  };
  const [a, b] = [(i - 0.46) * step, (i + 0.46) * step];
  return `M${p(r0, a)}L${p(r1, a)}A${num(r1)} ${num(r1)} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${num(r0)} ${num(r0)} 0 0 0 ${p(r0, a)}Z`;
};

export function answerPicture(title: string, b: Built): Picture {
  const { rings, picks } = b.lock;
  const W = 900;
  const cols = 6;
  const rows = Math.ceil(picks.length / cols);
  const top = 700;
  const H = top + rows * 190 + 30;
  const head = `${title.trim() || '開鎖'}：解答（${LEVEL_LABEL[b.level - 1]}）`;
  const items: Shape[] = [
    text(head, W / 2, 56, fitSize(head, 34, W - 80), { anchor: 'middle', weight: 700, fill: INK }),
    text('從最外圈開始填；顏色對照下面的鎖針。', W / 2, 98, 20, {
      anchor: 'middle',
      fill: '#5c6068',
    }),
  ];
  const [cx, cy] = [W / 2, 400];
  const width = Math.min(50, 220 / rings.length);
  rings.forEach((gaps, i) => {
    const r1 = 270 - i * (width + 8);
    items.push(circle(cx, cy, r1 - width / 2, { stroke: '#dcd6c8', width }));
    for (const g of gaps) items.push(path(wedge(cx, cy, r1 - width, r1, g), { fill: '#8d8778' }));
    picks.forEach((p, k) => {
      if (p.ring !== i) return;
      for (const t of turned(p.teeth, p.turn))
        items.push(path(wedge(cx, cy, r1 - width + 3, r1 - 3, t), { fill: PICK_COLORS[k % 12] }));
    });
    items.push(
      text(String(i + 1), cx, cy - r1 + width / 2, 18, {
        anchor: 'middle',
        weight: 700,
        fill: '#ffffff',
        stroke: INK,
        width: 4,
      }),
    );
  });
  items.push(line(60, top - 14, W - 60, top - 14, { stroke: '#c9c2b2', width: 2 }));
  picks.forEach((p, k) => {
    const x = 90 + (k % cols) * 144;
    const y = top + 62 + Math.floor(k / cols) * 190;
    const color = p.ring === null ? '#a9a498' : PICK_COLORS[k % 12]!;
    items.push(circle(x, y, 30, { stroke: color, width: 4 }));
    for (const t of p.teeth) items.push(path(wedge(x, y, 30, 48, t), { fill: color }));
    const back = p.turn > SLOTS / 2;
    items.push(
      text(`第 ${k + 1} 支`, x, y + 70, 18, { anchor: 'middle', weight: 700, fill: INK }),
      text(
        p.ring === null
          ? '用不到'
          : `第 ${p.ring + 1} 圈${p.turn ? `・${back ? '左' : '右'}轉 ${back ? SLOTS - p.turn : p.turn}` : ''}`,
        x,
        y + 94,
        16,
        { anchor: 'middle', fill: '#5c6068' },
      ),
    );
  });
  return { width: W, height: H, background: '#f7f3e9', items };
}
