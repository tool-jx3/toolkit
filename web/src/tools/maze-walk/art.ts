import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { circle, fitSize, num, path, polygon, rect, star, text } from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import type { MazeDoc, Theme } from './model';
import { fullRoute, type Maze } from './rules';
import { S } from './strings';

/** 玩家畫面的顏色：牆、牆縫、天花板、地板、霧 */
export interface MazeLook {
  wall: [number, number, number];
  seam: [number, number, number];
  ceil: string;
  floor: string;
  fog: [number, number, number];
  /** 牆的花樣 */
  kind: 'brick' | 'leaf' | 'tile' | 'panel';
  accent: string;
  bg: string;
}
export const LOOK: Record<Theme, MazeLook> = {
  dungeon: {
    wall: [134, 118, 98],
    seam: [62, 52, 42],
    ceil: '#1d1813',
    floor: '#352b21',
    fog: [10, 8, 6],
    kind: 'brick',
    accent: '#ffb347',
    bg: '#1b1713',
  },
  hedge: {
    wall: [62, 104, 56],
    seam: [30, 58, 32],
    ceil: '#121b38',
    floor: '#2c3a24',
    fog: [9, 14, 24],
    kind: 'leaf',
    accent: '#c6e08a',
    bg: '#131b1c',
  },
  hospital: {
    wall: [170, 184, 172],
    seam: [96, 112, 104],
    ceil: '#39413d',
    floor: '#3b3f3a',
    fog: [12, 16, 15],
    kind: 'tile',
    accent: '#e2574c',
    bg: '#171c1b',
  },
  ship: {
    wall: [96, 112, 134],
    seam: [40, 50, 66],
    ceil: '#151b26',
    floor: '#222b38',
    fog: [5, 8, 14],
    kind: 'panel',
    accent: '#57d0e8',
    bg: '#10141c',
  },
};
const CELL = 46;
export function mapPicture(d: MazeDoc, m: Maze, answer: boolean): Picture {
  const pad = 70;
  const top = 150;
  const W = Math.max(720, m.w * CELL + pad * 2);
  const x0 = (W - m.w * CELL) / 2;
  const mid = (i: number) =>
    [x0 + ((i % m.w) + 0.5) * CELL, top + (Math.floor(i / m.w) + 0.5) * CELL] as const;
  const H = top + m.h * CELL + (answer ? 118 : 64);
  let walls = '';
  m.wall.forEach((v, i) => {
    if (!v || (i === m.exit && answer)) return;
    const [x, y] = mid(i);
    walls += `M${num(x - CELL / 2 - 0.4)} ${num(y - CELL / 2 - 0.4)}h${CELL + 0.8}v${CELL + 0.8}h${-CELL - 0.8}z`;
  });
  const title = d.title.trim() || S.name;
  const [sx, sy] = mid(m.start);
  const [ex, ey] = mid(m.exit);
  const turn = m.face * 90;
  const way = answer ? fullRoute(m).map(mid) : [];
  const items: Shape[] = [
    text(title, W / 2, 84, fitSize(title, 44, W - 260), {
      anchor: 'middle',
      weight: 700,
      fill: '#33271a',
      family: PICTURE_SERIF,
    }),
    ...(answer ? [text('主持人的地圖', pad, 124, 21, { fill: '#a5362d' })] : []),
    {
      type: 'group',
      x: W - 84,
      y: 78,
      items: [
        path('M0 -34L9 0L0 -8L-9 0Z', { fill: '#33271a' }),
        path('M0 34L9 0L0 8L-9 0Z', { stroke: '#33271a', width: 2 }),
        text('北', 0, -46, 20, { anchor: 'middle', fill: '#33271a', weight: 700 }),
      ],
    },
    rect(x0, top, m.w * CELL, m.h * CELL, { fill: '#fffaf0', opacity: 0.55 }),
    path(walls, { fill: '#4a3b2b' }),
    ...(way.length > 1
      ? [
          path(polygon([...way, [ex, ey]], false), {
            stroke: '#c8483c',
            width: 6,
            dash: [3, 13],
            cap: 'round',
            join: 'round',
          }),
        ]
      : []),
    {
      type: 'group',
      x: sx,
      y: sy,
      rotate: turn,
      items: [path('M0 -17L13 14L0 7L-13 14Z', { fill: '#2f6b8a' })],
    },
    ...(answer
      ? [
          rect(ex - CELL / 2, ey - CELL / 2, CELL, CELL, { fill: '#c8483c' }),
          text('出', ex, ey, 27, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
          ...m.notes.flatMap((n, i): Shape[] => {
            const [x, y] = mid(n);
            return [
              circle(x, y, 17, { fill: '#e9b949', stroke: '#4a3b2b', width: 2 }),
              text(String(i + 1), x, y + 1, 21, { anchor: 'middle', weight: 700, fill: '#33271a' }),
            ];
          }),
          ...m.keys.map((n): Shape => {
            const [x, y] = mid(n);
            return path(polygon(star(x, y, 19, 5, 0.45)), {
              fill: '#3d8a56',
              stroke: '#1f3f2a',
              width: 2,
            });
          }),
          text('箭頭是起點和面向的方向，數字是紙條，星星是鑰匙。', W / 2, H - 62, 23, {
            anchor: 'middle',
            fill: '#6b553a',
          }),
        ]
      : []),
  ];
  return {
    width: W,
    height: H,
    items: paperSheet(
      W,
      H,
      { color: '#eadcb9', wear: 34, seed: `maze-${d.theme}`, folds: true },
      items,
    ),
  };
}
