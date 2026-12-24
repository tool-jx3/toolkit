/** 改格子：畫、填滿、搬、翻、自動加外框與明暗 */
import { ICON_SIZE as N } from '@/core/pixelicon/catalog';
import { kit, shade } from '@/core/pixelicon/pen';
import { EMPTY, INK, rampOf } from '@/core/pixelicon/ramps';

export const BRUSHES = ['pen', 'fill', 'rubber', 'pick'] as const;
export type Brush = (typeof BRUSHES)[number];
export interface Pencil {
  brush: Brush;
  color: number;
  size: 1 | 2 | 3;
  mirror: boolean;
}
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;

/** 從上一格到這一格畫一條（滑鼠動得快也不會斷） */
export function stroke(
  cells: Uint8Array,
  from: readonly [number, number],
  to: readonly [number, number],
  { brush, color, size, mirror }: Pencil,
): void {
  const c = brush === 'rubber' ? EMPTY : color;
  const steps = Math.max(1, Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  const low = -Math.floor((size - 1) / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(from[0] + ((to[0] - from[0]) * i) / steps);
    const y = Math.round(from[1] + ((to[1] - from[1]) * i) / steps);
    for (let b = low; b < low + size; b++)
      for (let a = low; a < low + size; a++) {
        if (!inside(x + a, y + b)) continue;
        cells[(y + b) * N + x + a] = c;
        if (mirror) cells[(y + b) * N + N - 1 - x - a] = c;
      }
  }
}
/** 相連同色的一片換掉 */
export function fill(cells: Uint8Array, x: number, y: number, c: number): void {
  if (!inside(x, y)) return;
  const old = cells[y * N + x]!;
  if (old === c) return;
  const todo = [y * N + x];
  while (todo.length) {
    const i = todo.pop()!;
    if (cells[i] !== old) continue;
    cells[i] = c;
    const q = i % N;
    if (q) todo.push(i - 1);
    if (q < N - 1) todo.push(i + 1);
    if (i >= N) todo.push(i - N);
    if (i < N * (N - 1)) todo.push(i + N);
  }
}
export const move = (cells: Uint8Array, dx: number, dy: number): Uint8Array =>
  cells.map((_, i) => {
    const [x, y] = [(i % N) - dx, Math.floor(i / N) - dy];
    return inside(x, y) ? cells[y * N + x]! : EMPTY;
  });
export const mirrored = (cells: Uint8Array): Uint8Array =>
  cells.map((_, i) => cells[i - (i % N) + N - 1 - (i % N)]!);
/** 外面描一圈外框；貼到圖邊的那幾格就把邊上的格子改成外框 */
export function outlined(cells: Uint8Array): Uint8Array {
  const m = kit.from((x, y) => cells[y * N + x]! > INK);
  const all = cells.map((v) => (v ? 1 : 0));
  const ring = kit.sub(kit.grow(m), all);
  return cells.map((c, i) => {
    const edge = i < N || i >= N * (N - 1) || i % N === 0 || i % N === N - 1;
    return ring[i] || (c > INK && edge) ? INK : c;
  });
}
/** 每一片同色系的地方重新上明暗：左上亮、右下暗，加一點高光 */
export function shaded(cells: Uint8Array): Uint8Array {
  const out = cells.slice();
  const done = new Uint8Array(cells.length);
  for (let i = 0; i < cells.length; i++) {
    const r = rampOf(cells[i]!);
    if (done[i] || !r) continue;
    const part = kit.empty();
    const todo = [i];
    let n = 0;
    while (todo.length) {
      const j = todo.pop()!;
      if (done[j] || rampOf(cells[j]!) !== r) continue;
      done[j] = 1;
      part[j] = 1;
      n++;
      const q = j % N;
      if (q) todo.push(j - 1);
      if (q < N - 1) todo.push(j + 1);
      if (j >= N) todo.push(j - N);
      if (j < N * (N - 1)) todo.push(j + N);
    }
    /* 太小的（眼睛、腮紅）不動，不然會看不出來 */
    if (n < 14) continue;
    if (n < 40) shade(out, part, r, { s: 1, g: 0 });
    else shade(out, part, r, { s: n > 150 ? 2 : 1, g: 2 });
  }
  return out;
}
