import { PICTURE_FONT, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { Kind, Outline, StackDoc } from './model';
import type { Stack } from './rules';
import { charName, kindName, ruleText } from './strings';

export const ICON = 256;
const mid = { family: PICTURE_FONT, weight: 900, anchor: 'middle' as const, fill: '#ffffff' };
/** 外框（中心 0,0，半徑 r） */
function outline(shape: Outline, r: number): string {
  if (shape === 'hex') return polygon(star(0, 0, r, 6));
  if (shape === 'diamond') return polygon(star(0, 0, r * 1.06, 4));
  if (shape === 'square') {
    const s = r * 0.86;
    const c = s * 0.24;
    return `M${-s + c} ${-s}H${s - c}Q${s} ${-s} ${s} ${-s + c}V${s - c}Q${s} ${s} ${s - c} ${s}H${-s + c}Q${-s} ${s} ${-s} ${s - c}V${-s + c}Q${-s} ${-s} ${-s + c} ${-s}Z`;
  }
  if (shape === 'shield')
    return `M0 ${-r}L${r * 0.86} ${-r * 0.7}V${r * 0.1}Q${r * 0.86} ${r * 0.68} 0 ${r}Q${-r * 0.86} ${r * 0.68} ${-r * 0.86} ${r * 0.1}V${-r * 0.7}Z`;
  return `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
}
/** 一個圖示，中心在 (x, y)、直徑約 size */
export function icon(
  d: Pick<StackDoc, 'shape' | 'numbers'>,
  k: Kind,
  s: Stack | null,
  x: number,
  y: number,
  size: number,
): Shape {
  const c = k.color;
  const items: Shape[] = [
    path(outline(d.shape, 104), { fill: '#0f1115' }),
    path(outline(d.shape, 97), { fill: mix(c, '#ffffff', 0.42) }),
    path(outline(d.shape, 89), {
      fill: linear(
        -90,
        -90,
        90,
        90,
        [0, mix(c, '#ffffff', 0.16)],
        [0.55, c],
        [1, mix(c, '#000000', 0.42)],
      ),
    }),
    emblem(k.emblem, 0, s && d.numbers !== 'none' ? -8 : 0, d.shape === 'diamond' ? 88 : 108, {
      fill: lightness(c) > 0.72 ? '#1b1d22' : '#ffffff',
      outline: lightness(c) > 0.72 ? '#ffffff' : mix(c, '#000000', 0.6),
      outlineWidth: 5,
    }),
  ];
  const tag = (v: number, tx: number, fill: string, ink: string) => {
    const t = String(v);
    items.push(
      circle(tx, 74, 37, { fill, stroke: '#0f1115', width: 6 }),
      text(t, tx, 75, t.length > 2 ? 34 : 46, { ...mid, fill: ink }),
    );
  };
  if (s && d.numbers !== 'none') {
    tag(s.power, d.numbers === 'both' ? -66 : 66, '#fff7e4', '#1b1d22');
    if (d.numbers === 'both') tag(s.count, 66, '#1b1d22', '#fff7e4');
  }
  return { type: 'group', x, y, scale: size / 208, items };
}
export const iconPicture = (d: StackDoc, k: Kind, s: Stack | null): Picture => ({
  width: ICON,
  height: ICON,
  items: [icon(d, k, s, ICON / 2, ICON / 2, 228)],
});
/** 全部的狀態與規則 */
export function sheetPicture(d: StackDoc): Picture {
  const W = 1200;
  const [ink, soft] = ['#22252b', '#5c616b'];
  const p = { family: PICTURE_FONT, fill: ink };
  const items: Shape[] = [
    text('狀態一覽', 48, 58, 38, { ...p, weight: 900 }),
    text(d.numbers === 'both' ? '左邊是強度，右邊是次數' : '', W - 48, 60, 21, {
      ...p,
      fill: soft,
      anchor: 'end',
    }),
  ];
  const rows = Math.max(1, Math.ceil(d.kinds.length / 2));
  d.kinds.forEach((k, i) => {
    const x = 48 + (i >= rows ? 568 : 0);
    const y = 104 + (i % rows) * 138;
    items.push(
      rect(x, y, 536, 122, {
        fill: '#ffffff',
        stroke: mix(k.color, '#ffffff', 0.45),
        width: 2,
        radius: 12,
      }),
      icon(d, k, { power: 3, count: 2 }, x + 64, y + 61, 100),
      text(kindName(k), x + 132, y + 29, fitSize(kindName(k), 27, 390), { ...p, weight: 900 }),
      text(ruleText(k), x + 132, y + 60, fitSize(ruleText(k), 18, 390), {
        ...p,
        fill: mix(k.color, '#000000', 0.35),
        weight: 700,
      }),
      ...wrapEstimated(k.note.trim(), 17, 390)
        .slice(0, 2)
        .map((l, j) => text(l, x + 132, y + 86 + j * 22, 17, { ...p, fill: soft })),
    );
  });
  if (!d.kinds.length) items.push(text('還沒有狀態。', 48, 130, 24, p));
  return { width: W, height: 124 + rows * 138, background: '#f2f1ec', items };
}
const PER_ROW = 7;
/** 場上每個人的體力、理智與狀態 */
export function boardPicture(d: StackDoc): Picture {
  const W = 1200;
  const p = { family: PICTURE_FONT, fill: '#f1efe9' };
  const soft = '#a8adb6';
  const title = d.title.trim();
  const items: Shape[] = [
    text(title, 44, 54, fitSize(title, 34, 860), { ...p, weight: 900 }),
    text(`第 ${d.round} 回合`, W - 44, 54, 30, {
      ...p,
      weight: 900,
      anchor: 'end',
      fill: '#e6c26a',
    }),
  ];
  let y = 96;
  for (const c of d.chars) {
    const list = d.kinds.filter((k) => c.stacks[k.id]);
    const h = Math.max(1, Math.ceil(list.length / PER_ROW)) * 108 + 28;
    const dead = c.hp <= 0;
    items.push(
      rect(36, y, W - 72, h, { fill: '#242830', radius: 14 }),
      rect(36, y, 10, h, { fill: dead ? '#7c2a2a' : '#e6c26a', radius: 4 }),
    );
    const name = charName(c);
    items.push(
      text(name, 70, y + 38, fitSize(name, 29, 260), {
        ...p,
        weight: 900,
        opacity: dead ? 0.5 : 1,
      }),
    );
    const bar = (v: number, by: number, color: string, label: string) => {
      items.push(
        rect(70, by, 270, 18, { fill: '#0f1115', radius: 9 }),
        ...(v > 0 ? [rect(70, by, Math.max(18, 270 * v), 18, { fill: color, radius: 9 })] : []),
        text(label, 348, by + 10, 18, { ...p, weight: 700 }),
      );
    };
    bar(
      c.hp / c.hpMax,
      y + 66,
      c.hp / c.hpMax > 0.3 ? '#4fa36b' : '#c9473c',
      `${c.hp}／${c.hpMax}`,
    );
    const span = Math.max(1, c.mindMax - c.mindMin);
    bar((c.mind - c.mindMin) / span, y + 96, '#4f7fc0', `理智 ${c.mind}`);
    list.forEach((k, i) => {
      const x = 500 + (i % PER_ROW) * 98;
      const iy = y + 58 + Math.floor(i / PER_ROW) * 108;
      items.push(
        icon(d, k, c.stacks[k.id]!, x, iy, 78),
        text(kindName(k), x, iy + 56, fitSize(kindName(k), 16, 92), {
          ...p,
          anchor: 'middle',
          fill: soft,
        }),
      );
    });
    if (!list.length) items.push(text('沒有狀態', 460, y + h / 2, 22, { ...p, fill: soft }));
    y += h + 16;
  }
  if (!d.chars.length) {
    items.push(text('場上還沒有人。', 44, y + 24, 24, p));
    y += 60;
  }
  items.push(line(44, 80, W - 44, 80, { stroke: '#4a505b', width: 2 }));
  return { width: W, height: y + 20, background: '#171a20', items };
}
