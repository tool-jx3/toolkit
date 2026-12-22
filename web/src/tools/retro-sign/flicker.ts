/**
 * 忽明忽暗的節奏：什麼時候暗下去、暗多久。整段首尾相接（開頭與結尾都亮著）。
 *
 * 光敏感：一秒內閃三次以上、面積又大的閃光可能引發癲癇（WCAG 2.3.1 的門檻是任何一秒內不超過三次）。
 * 所以全部的燈共用同一條時間軸排：任兩次暗下去至少隔 0.42 秒，任何一秒內最多三次，不管有幾盞燈。
 * 「減少閃爍」時改成慢慢暗、慢慢亮，至少隔 2 秒，也不會全暗。
 */
import { createRandom } from '@/core/timeline';

export interface Dip {
  /** 哪一組燈（circuit 的編號） */
  id: number;
  /** 開始暗的時間、暗下去的時間、維持、亮回來的時間（秒） */
  at: number;
  fall: number;
  hold: number;
  rise: number;
  /** 最暗時的亮度 */
  low: number;
}

/** 兩次暗下去最少隔幾秒 */
export const MIN_GAP = 0.42;
export const CALM_GAP = 2;
/** 開頭與結尾多少秒一定亮著 */
const EDGE = 0.12;

export function flickerPlan(
  ids: readonly number[],
  seconds: number,
  seed: number,
  calm: boolean,
): Dip[] {
  if (!ids.length) return [];
  const rnd = createRandom(`retro-sign-flicker-${seed}`);
  const out: Dip[] = [];
  if (calm) {
    const gap = Math.max(CALM_GAP, seconds / Math.max(1, Math.floor(seconds / CALM_GAP)));
    let turn = rnd.int(0, ids.length - 1);
    for (let t = EDGE; t + 1.7 <= seconds - EDGE + 0.001; t += gap) {
      const room = seconds - EDGE - t;
      const fall = Math.min(0.65, room * 0.32);
      out.push({
        id: ids[turn % ids.length],
        at: t,
        fall,
        hold: 0.25,
        rise: fall * 1.2,
        low: 0.45,
      });
      turn++;
    }
    return out;
  }
  let t = EDGE + rnd.range(0, 0.3);
  let turn = rnd.int(0, ids.length - 1);
  while (t < seconds - EDGE - 0.2) {
    /* 一陣：同一盞燈連閃兩三下，或乾脆熄掉一會兒 */
    const id = ids[turn % ids.length];
    turn += 1 + (ids.length > 2 && rnd.next() < 0.4 ? 1 : 0);
    const out1 = rnd.next();
    if (out1 < 0.3) {
      const hold = Math.min(rnd.range(0.5, 1.1), seconds - EDGE - t - 0.2);
      if (hold > 0.1) out.push({ id, at: t, fall: 0.05, hold, rise: 0.12, low: 0.06 });
      t += Math.max(MIN_GAP, hold + 0.17 + rnd.range(0.1, 0.4));
    } else {
      const count = out1 < 0.7 ? 2 : 1;
      for (let i = 0; i < count && t < seconds - EDGE - 0.2; i++) {
        out.push({
          id,
          at: t,
          fall: 0.04,
          hold: rnd.range(0.03, 0.1),
          rise: 0.06,
          low: rnd.range(0.12, 0.4),
        });
        t += MIN_GAP + rnd.range(0, 0.1);
      }
    }
    t += rnd.range(0.25, 0.9);
  }
  /* 至少暗一次，不然看起來沒有在閃 */
  if (!out.length)
    out.push({ id: ids[0], at: seconds * 0.4, fall: 0.05, hold: 0.08, rise: 0.08, low: 0.2 });
  return out;
}

/** 某一組燈在 t 秒的亮度（取整到 0.05，同樣的亮度可以共用同一張圖） */
export function levelAt(plan: readonly Dip[], id: number, t: number): number {
  let v = 1;
  for (const d of plan) {
    if (d.id !== id) continue;
    const u = t - d.at;
    if (u <= 0 || u >= d.fall + d.hold + d.rise) continue;
    let k = 1;
    if (u < d.fall) k = u / d.fall;
    else if (u > d.fall + d.hold) k = 1 - (u - d.fall - d.hold) / d.rise;
    v = Math.min(v, 1 - (1 - d.low) * k);
  }
  return Math.round(v * 20) / 20;
}

/** 靜止的圖：忽明忽暗的燈畫成半暗 */
export const STILL_LEVEL = 0.4;
