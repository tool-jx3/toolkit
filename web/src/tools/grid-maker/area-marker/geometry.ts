/** 範圍的形狀與算到的格子（純計算；單位是格，起點是 (0, 0)，y 往下） */
import type { AreaDoc } from './model';

type Area = Pick<AreaDoc, 'kind' | 'size' | 'width' | 'angle' | 'turn' | 'origin'>;
/** 直線的寬、方形的邊長和格線對不上時（奇數格寬卻從格子的角出發…）往旁邊挪半格，才會剛好蓋滿整格 */
export const shift = (d: Pick<AreaDoc, 'kind' | 'size' | 'width' | 'origin'>): number =>
  (d.kind === 'line' || d.kind === 'square') &&
  ((d.kind === 'line' ? d.width : d.size) % 2 === 1) === (d.origin === 'corner')
    ? 0.5
    : 0;
/** 圖的寬高（格）：起點在正中央，而且格線對得上 */
export function extent(d: Area): number {
  const half =
    d.kind === 'square'
      ? d.size / 2 + shift(d)
      : d.kind === 'line'
        ? Math.hypot(d.size, d.width / 2 + shift(d))
        : d.size;
  /* 起點在格子的角 → 偶數格；在格子中間 → 奇數格 */
  return d.origin === 'corner' ? 2 * Math.ceil(half - 1e-9) : 2 * Math.ceil(half - 0.5 - 1e-9) + 1;
}
export function inside(d: Area, x: number, y: number): boolean {
  const e = 1e-6;
  const o = shift(d);
  const q = Math.hypot(x, y);
  if (d.kind === 'circle') return q <= d.size + e;
  if (d.kind === 'ring') return q <= d.size + e && q >= hole(d) - e;
  if (d.kind === 'square') return Math.max(Math.abs(x - o), Math.abs(y - o)) <= d.size / 2 + e;
  const a = (d.turn * Math.PI) / 180;
  const [u, v] = [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
  if (d.kind === 'line') return u >= -e && u <= d.size + e && Math.abs(v - o) <= d.width / 2 + e;
  return q <= d.size + e && q > e && Math.abs(Math.atan2(v, u)) <= (d.angle * Math.PI) / 360 + e;
}
/** 環形裡面空的半徑：至少留一格寬 */
export const hole = (d: Pick<AreaDoc, 'size' | 'width'>): number =>
  Math.max(0, Math.min(d.size - 1, d.width));
/** 中心在範圍裡的格子：[欄, 列]，從圖的左上角算 */
export function hitCells(d: Area): [number, number][] {
  const n = extent(d);
  const out: [number, number][] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) if (inside(d, c + 0.5 - n / 2, r + 0.5 - n / 2)) out.push([c, r]);
  return out;
}
