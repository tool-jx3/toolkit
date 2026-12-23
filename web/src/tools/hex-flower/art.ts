import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  circle,
  fitSize,
  lightness,
  line,
  mix,
  type Pt,
  path,
  polygon,
  text,
} from '@/core/vector/kit';
import { DIRS, type FlowerDoc, HEXES } from './model';

export const W = 900;
export const H = 1000;
export const R = 96;
const TOP = 548;
/** 第 i 格的中心 */
export const center = (i: number): Pt => {
  const [q, r] = HEXES[i]!;
  return [W / 2 + q * R * 1.5, TOP + (r + q / 2) * R * Math.sqrt(3)];
};
const hex = (x: number, y: number, r: number): string =>
  polygon(
    Array.from({ length: 6 }, (_, k): Pt => {
      const a = (k * Math.PI) / 3;
      return [
        Math.round((x + Math.cos(a) * r) * 10) / 10,
        Math.round((y + Math.sin(a) * r) * 10) / 10,
      ];
    }),
  );
/** play：標出現在的位置和走過來的路 */
export function flowerPicture(d: FlowerDoc, play: boolean): Picture {
  const ink = '#2b2c31';
  const items: Shape[] = [
    text(d.title.trim() || '六角花', 40, 56, fitSize(d.title.trim() || '六角花', 38, W - 290), {
      weight: 900,
      fill: ink,
    }),
  ];
  HEXES.forEach((_, i) => {
    const [x, y] = center(i);
    const c = d.cells[i]!;
    items.push(
      path(hex(x, y, R - 4), {
        fill: c.color,
        stroke: mix(c.color, '#000000', 0.35),
        width: 3,
        join: 'round',
      }),
    );
    const word = c.text.trim();
    let size = 29;
    let rows = wrapEstimated(word, size, R * 1.42);
    while (size > 14 && rows.length * size * 1.2 > R * 1.1) {
      size--;
      rows = wrapEstimated(word, size, R * 1.42);
    }
    rows.slice(0, 4).forEach((t, k, all) => {
      items.push(
        text(t, x, y + (k - (all.length - 1) / 2) * size * 1.2, size, {
          anchor: 'middle',
          weight: 700,
          fill: lightness(c.color) > 0.52 ? ink : '#ffffff',
        }),
      );
    });
    items.push(
      text(String(i + 1), x, y + R * 0.68, 14, {
        anchor: 'middle',
        fill: lightness(c.color) > 0.52 ? ink : '#ffffff',
        opacity: 0.55,
      }),
    );
  });
  if (play) {
    const [x, y] = center(d.at);
    const last = d.log.at(-1);
    if (last && last.to === d.at && last.from !== last.to) {
      const [a, b] = center(last.from);
      const near = Math.hypot(a - x, b - y) < R * 2;
      if (near)
        items.push(
          line(a + (x - a) * 0.3, b + (y - b) * 0.3, a + (x - a) * 0.68, b + (y - b) * 0.68, {
            stroke: '#b3261e',
            width: 9,
            cap: 'round',
            dash: [2, 15],
          }),
        );
    }
    items.push(
      path(hex(x, y, R - 3), { stroke: '#ffffff', width: 15, join: 'round' }),
      path(hex(x, y, R - 3), { stroke: '#b3261e', width: 8, join: 'round' }),
      path(`M${x} ${y - R * 0.5}l-15 -24h30Z`, {
        fill: '#b3261e',
        stroke: '#ffffff',
        width: 3,
        join: 'round',
      }),
    );
  }
  /* 方向的說明 */
  const [cx, cy] = [W - 118, 122];
  items.push(
    circle(cx, cy, 34, { fill: '#ffffff', stroke: '#8b8778', width: 2 }),
    text('2d6', cx, cy + 1, 20, { anchor: 'middle', weight: 700, fill: ink }),
  );
  DIRS.forEach((dir, k) => {
    const a = (k * Math.PI) / 3 - Math.PI / 2;
    const at = (r: number): Pt => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const [x1, y1] = at(38);
    const [x2, y2] = at(56);
    const [tx, ty] = at(82);
    const side: Pt = [Math.cos(a + Math.PI / 2) * 7, Math.sin(a + Math.PI / 2) * 7];
    items.push(
      path(
        polygon([
          [x1 + side[0], y1 + side[1]],
          [x1 - side[0], y1 - side[1]],
          [x2, y2],
        ]),
        { fill: '#8b8778' },
      ),
      text(dir.rolls.join('・'), tx, ty, 21, { anchor: 'middle', weight: 700, fill: ink }),
    );
  });
  items.push(
    text(d.edge === 'wrap' ? '走出邊緣：從對面回來' : '走出邊緣：留在原地', 40, 96, 20, {
      fill: '#6d6a60',
    }),
  );
  return { width: W, height: H, background: '#f5f2ea', items };
}
