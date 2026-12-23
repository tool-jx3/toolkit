/** 場面轉換：整個畫面被蓋住再退開。覆蓋的形狀在著色程式裡一個像素一個像素算，這裡決定時間 */
import { type FlameId, WIPE_IDS, type WipeId } from './kinds';
import {
  abs,
  atan2,
  clamp,
  cos,
  each,
  floor,
  hypot,
  lerp,
  max,
  PI,
  type Point,
  rush,
  sin,
  TAU,
} from './math';
import { CORE, LIGHT, MID, type Shot } from './types';

export const WAYS = [
  '從左到右',
  '從下往上',
  '從上往下',
  '斜著走',
  '從中間散開',
  '從外圍收進來',
  '左右合起來',
  '打著轉',
  '一塊一塊',
  '一條一條交錯',
] as const;
/** 整個蓋住多久（佔全長） */
export const HOLDS = [
  ['短', 0.14],
  ['一般', 0.22],
  ['長', 0.38],
] as const;
export interface WipePath {
  enter: number;
  leave: number;
  hold: number;
}
/** 和著色程式的 orderAt 同一個算法：這一點第幾個被蓋住（0～1） */
export function coverOrder(
  way: number,
  x: number,
  y: number,
  aspect: number,
  angle: number,
  phase: number,
): number {
  if (way < 4) {
    const [a, b] = (
      [
        [1, 0],
        [0, 1],
        [0, -1],
        [0.78, 0.62],
      ] as const
    )[way]!;
    const u = a * cos(angle) - b * sin(angle);
    const v = a * sin(angle) + b * cos(angle);
    return 0.5 + (0.5 * (x * u + y * v)) / (abs(u) * aspect + abs(v));
  }
  const r = hypot(x, y) / hypot(aspect, 1);
  if (way === 4) return r;
  if (way === 5) return 1 - r;
  if (way === 6) return 1 - abs(x) / aspect;
  if (way === 7) {
    const s = (atan2(y, x) / TAU) * 3 + r * 1.1 + phase;
    return 0.45 * r + 0.55 * abs((s - floor(s)) * 2 - 1);
  }
  if (way === 8)
    return (
      0.5 +
      0.5 *
        clamp(
          0.6 * sin(x * 3.1 + 1.3 * sin(y * 2.3) + phase * 6) +
            0.6 * sin(y * 3.7 + 1.1 * sin(x * 1.9) + phase * 10),
          -1,
          1,
        )
    );
  const s = 0.5 + (0.5 * x) / aspect;
  return floor((y * 0.5 + 0.5) * 4.999) % 2 ? s : 1 - s;
}
/** 一張圖停幾格（佔全長）：蓋住的時間至少要這麼長，才一定有一張是全部蓋住的 */
export const gapOf = (step: number, frames: number): number => (step || 3) / (frames - 1) + 0.001;
export function holdSpan(hold: number, gap: number): [from: number, to: number] {
  const long = max(HOLDS[hold]![1], gap);
  const from = max(0.12, 0.42 - long / 2);
  return [from, from + long];
}
export function drawWipe(
  { t, frame, look, rand, scene }: Shot,
  id: Exclude<WipeId, FlameId>,
  path: WipePath,
  gap: number,
): void {
  const [closed, opening] = holdSpan(path.hold, gap);
  const end = max(opening + 0.02, 1 - gap);
  if (t <= 0 || t >= end) return;
  const skin = WIPE_IDS.indexOf(id);
  const ragged = 0.05 + look.power * 0.15;
  const past = ragged + 0.3;
  const progress = (u: number) => lerp(-past, 1 + past, u);
  const enter = progress(rush(t / closed, 1 + look.snap * 1.4));
  const leave = progress(rush((t - opening) / (end - opening), 1 + look.snap * 0.8));
  const angle = look.angle * PI;
  const phase = rand(1, 900);
  const smoke = id === 'wipe-smoke' ? 0.26 : 0;
  scene.wipe({
    uWay: [path.enter, path.leave],
    uEnter: enter - smoke,
    uLeave: leave + smoke,
    uRagged: ragged,
    uDetail: lerp(7.5, 2.8, look.grain),
    uBand: 0.35 + look.size * 1.3,
    uAngle: angle,
    uPhase: phase,
    uSkin: skin,
    uKey: frame >> 1,
    uDensity: look.density,
  });
  if (id !== 'wipe-bolt') return;
  /* 沿著邊緣跑的小閃電 */
  const L = scene.ink();
  const key = frame >> 1;
  each(5 + look.density * 7, (j) => {
    let x = ((rand(j, 20 + key) * 2 - 1) * scene.aspect) / scene.scale;
    let y = (rand(j, 40 + key) * 2 - 1) / scene.scale;
    const order = (way: number) =>
      coverOrder(way, x * scene.scale, y * scene.scale, scene.aspect, angle, phase);
    if (abs(enter - order(path.enter)) > 0.14 && abs(leave - order(path.leave)) > 0.14) return;
    let a = rand(j, 60 + key) * TAU;
    const pts: Point[] = [[x, y]];
    each(7, (n) => {
      a += (rand(j * 9 + n, 80 + key) - 0.5) * 1.9;
      x += cos(a) * 0.13;
      y += sin(a) * 0.13;
      pts.push([x, y]);
    });
    for (const [m, tone] of [
      [2.2, MID],
      [1.3, LIGHT],
      [0.6, CORE],
    ] as const)
      L.stroke(pts, (u) => 0.016 * m * (1 - u * 0.8), tone);
  });
}
