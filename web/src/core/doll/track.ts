/**
 * 一段動作（2026-12-25）：每一格是一個人偶的姿勢，從影片動作捕捉、健身與運動動作送到立體捏角色用。
 * 存成 JSON：角度取到 0.1 度、位置取到 0.1 公分。純計算。
 */
import { asArray, asNumber, asRecord, asText } from '@/core/storage';
import { type Figure, figureOf, plainFigure } from './doc';
import { JOINTS } from './skeleton';
import { between, type Moment, momentOf } from './tween';

const FORMAT = 'trpg-toolkit:pose-track';
/** 最多幾格、最長幾秒 */
export const TRACK_FRAMES = 450;
/** 取樣：中間的樣子會補，不用存滿 30 格 */
export const TRACK_FPS = 15;

export interface PoseTrack {
  name: string;
  /** 一輪幾秒 */
  seconds: number;
  frames: Moment[];
}

/** 取樣一整輪：`at(t)` 是第 t 秒的樣子；最後一格接回第一格，所以不含結尾 */
export function bakeTrack(name: string, seconds: number, at: (t: number) => Moment): PoseTrack {
  const n = Math.min(TRACK_FRAMES, Math.max(2, Math.round(seconds * TRACK_FPS)));
  return { name, seconds, frames: Array.from({ length: n }, (_, i) => at((i / n) * seconds)) };
}
/** 一輪的第幾成（0～1，會循環） */
export function trackAt(t: PoseTrack, p: number): Moment {
  const n = t.frames.length;
  const x = (p - Math.floor(p)) * n;
  const i = Math.min(n - 1, Math.floor(x));
  return between(t.frames[i]!, t.frames[(i + 1) % n]!, x - i);
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const FINGERS = Object.keys(plainFigure('').hands.L) as (keyof Figure['hands']['L'])[];
export const encodeTrack = (t: PoseTrack): string =>
  JSON.stringify({
    format: FORMAT,
    version: 1,
    name: t.name,
    seconds: t.seconds,
    frames: t.frames.map((m) =>
      [
        m.x,
        m.z,
        m.turn,
        m.lift,
        ...m.hip,
        ...JOINTS.flatMap((j) => m.joints[j]),
        ...FINGERS.map((k) => m.hands.L[k]),
        ...FINGERS.map((k) => m.hands.R[k]),
      ].map(r1),
    ),
  });
/** 看不懂、壞掉的傳回 null */
export function parseTrack(text: string): PoseTrack | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const r = asRecord(raw);
  if (r.format !== FORMAT) return null;
  const plain = momentOf(plainFigure(''));
  const size = 6 + JOINTS.length * 3 + FINGERS.length * 2;
  const frames: Moment[] = [];
  for (const row of asArray(r.frames).slice(0, TRACK_FRAMES)) {
    const v = asArray(row).map((x) => asNumber(x, 0, -100_000, 100_000));
    if (v.length !== size) return null;
    const hand = (from: number) =>
      Object.fromEntries(
        FINGERS.map((k, i) => [k, v[from + i]]),
      ) as unknown as Moment['hands']['L'];
    const f = figureOf({
      joints: Object.fromEntries(JOINTS.map((j, i) => [j, v.slice(6 + i * 3, 9 + i * 3)])),
      hip: [v[4], v[5]],
      hands: { L: hand(6 + JOINTS.length * 3), R: hand(6 + JOINTS.length * 3 + FINGERS.length) },
    });
    frames.push({ ...plain, ...momentOf(f), x: v[0]!, z: v[1]!, turn: v[2]!, lift: v[3]! });
  }
  if (frames.length < 2) return null;
  return {
    name: asText(r.name, '動作', 60),
    seconds: asNumber(r.seconds, 3, 0.2, 60),
    frames,
  };
}
