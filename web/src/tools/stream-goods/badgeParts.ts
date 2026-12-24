/** 徽章的小零件 */
import type { Shape } from '@/core/vector';
import { circle, path, polygon } from '@/core/vector/kit';

export const gemPath = polygon([
  [0, -31],
  [27, -15],
  [27, 15],
  [0, 31],
  [-27, 15],
  [-27, -15],
]);
/** 最高一級頭上的皇冠 */
export const crownShape = (edge: string): Shape[] => {
  const d = polygon([
    [-15, -23],
    [-18, -40],
    [-8, -33],
    [0, -43],
    [8, -33],
    [18, -40],
    [15, -23],
  ]);
  return [
    path(d, { fill: edge, stroke: edge, width: 5, join: 'round' }),
    path(d, { fill: '#ffd34d' }),
    circle(0, -30, 2.6, { fill: '#ff5d7e' }),
  ];
};
