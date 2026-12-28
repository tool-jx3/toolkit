/** 找關節與算份量的入口：Worker 用它，沒有 Worker 時直接呼叫 */
import { findPoints } from './find';
import { type Grid, makeGrid, type Shape } from './grid';
import type { Points } from './joints';
import { type Weights, weigh } from './weigh';

export interface Found {
  points: Points;
  grid: Grid;
}
export const findIn = (shape: Shape): Found => {
  const grid = makeGrid(shape);
  return { points: findPoints(grid), grid };
};
export const weighIn = (shape: Shape, points: Points): Weights =>
  weigh(shape, makeGrid(shape), points);
