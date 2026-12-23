/** 儀器的訊號（純計算）：給時間、回傳高度；同樣的時間一定是同樣的值 */
import type { Blip, ScreenDoc, StripEvent, VitalEvent } from './model';

export const inOrder = <T extends { at: number }>(list: readonly T[]): T[] =>
  [...list].sort((a, b) => a.at - b.at);
/** 現在是哪一段（第一段從 0 秒開始算） */
export function stateAt(events: readonly VitalEvent[], t: number): VitalEvent | null {
  const list = inOrder(events);
  return list.filter((e) => e.at <= t).at(-1) ?? list[0] ?? null;
}
const bump = (x: number, at: number, width: number, height: number) =>
  height * Math.exp(-(((x - at) / width) ** 2));
/** 一次心跳（0～1）：P 波、QRS、T 波 */
export const beat = (x: number): number =>
  bump(x, 0.18, 0.028, 0.13) +
  bump(x, 0.292, 0.01, -0.14) +
  bump(x, 0.315, 0.012, 1) +
  bump(x, 0.342, 0.012, -0.26) +
  bump(x, 0.56, 0.05, 0.25);
/** 滑順的雜訊 −1～1 */
export const noise = (t: number, k: number): number =>
  (Math.sin(t * 7.13 + k * 1.7) +
    Math.sin(t * 17.7 + k * 3.1) * 0.7 +
    Math.sin(t * 41.3 + k * 5.3) * 0.5) /
  2.2;

/** 到 t 秒為止跳了幾下（小數）；每一段照自己的心跳數累加，換段時波形不會斷 */
export function beatsAt(events: readonly VitalEvent[], t: number): number {
  const list = inOrder(events);
  /* 開始之前就在跳：畫面還沒掃完第一圈的地方要有波形 */
  if (t < 0) return (t * (list[0]?.rate ?? 0)) / 60;
  let n = 0;
  list.forEach((e, i) => {
    const from = i ? e.at : 0;
    const to = Math.min(t, list[i + 1]?.at ?? t);
    if (to > from) n += ((to - from) * e.rate) / 60;
  });
  return n;
}
export function ecg(events: readonly VitalEvent[], t: number): number {
  const e = stateAt(events, t);
  if (!e || e.rhythm === 'flat') return noise(t, 1) * 0.012;
  if (e.rhythm === 'vf')
    return (
      (Math.sin(t * 31) * 0.32 + Math.sin(t * 23.3 + 1) * 0.28 + Math.sin(t * 43.7) * 0.16) *
      (0.75 + 0.25 * Math.sin(t * 5))
    );
  if (!e.rate) return noise(t, 1) * 0.012;
  const n = beatsAt(events, t);
  /* 漏跳：每四下少一下 */
  if (e.rhythm === 'skip' && Math.floor(n) % 4 === 3) return noise(t, 1) * 0.012;
  /* 心跳快時波形跟著擠在一起，但 QRS 的寬度不能比秒數還窄 */
  return beat(n - Math.floor(n)) + noise(t, 1) * 0.01;
}
export function pulse(events: readonly VitalEvent[], t: number): number {
  const e = stateAt(events, t);
  if (!e?.rate || e.rhythm === 'flat' || e.rhythm === 'vf' || !e.spo2) return noise(t, 2) * 0.02;
  const n = beatsAt(events, t);
  if (e.rhythm === 'skip' && Math.floor(n) % 4 === 3) return 0.02;
  const x = n - Math.floor(n);
  return bump(x, 0.5, 0.11, 0.85) + bump(x, 0.72, 0.09, 0.34);
}
export function breath(events: readonly VitalEvent[], t: number): number {
  const e = stateAt(events, t);
  if (!e?.rate || e.rhythm === 'flat') return noise(t, 3) * 0.02;
  return 0.45 + Math.sin(beatsAt(events, t) * ((Math.PI * 2) / 4.4)) * 0.42;
}

/** 光點在 t 秒的位置（角度、距離都走最近的路） */
export function blipAt(b: Blip, t: number, duration: number): { angle: number; dist: number } {
  const p = Math.min(1, Math.max(0, (t - b.at) / Math.max(0.01, duration - b.at)));
  const turn = ((((b.toAngle - b.angle) % 360) + 540) % 360) - 180;
  return { angle: b.angle + turn * p, dist: b.dist + (b.toDist - b.dist) * p };
}
/** 掃描線最後一次掃過某個角度是幾秒（還沒掃過＝null） */
export function sweptAt(angle: number, t: number, turn: number): number | null {
  const a = (((angle % 360) + 360) % 360) / 360;
  const n = Math.floor(t / turn - a);
  const at = (n + a) * turn;
  return at < 0 ? null : at;
}

/** 測謊機的一支筆（0 呼吸、1 皮膚電、2 心跳），或地震儀的一條線 */
export function penAt(d: ScreenDoc['strip'], pen: number, t: number): number {
  const jitter = (d.noise / 100) * noise(t * 1.6, pen * 9 + 4);
  const hit = (e: StripEvent, rise: number, fall: number) => {
    const x = t - e.at;
    return x < 0 ? 0 : (e.power / 100) * (1 - Math.exp(-x / rise)) * Math.exp(-x / fall) * 1.35;
  };
  if (d.mode === 'quake') {
    const shake = d.events.reduce((a, e) => a + hit(e, 0.12, 1.1), 0);
    const w =
      Math.sin(t * 47 + pen * 2) * 0.55 +
      Math.sin(t * 71.3 + pen) * 0.45 +
      noise(t * 3, pen + 8) * 0.3;
    return jitter * 0.12 + w * shake * [1, 0.72, 0.5][pen]!;
  }
  const stress = d.events.reduce((a, e) => a + hit(e, 0.35, 1.8), 0);
  if (pen === 0)
    return (
      Math.sin(t * 2.6) * (0.5 - Math.min(0.32, stress * 0.4)) +
      Math.sin(t * 9) * stress * 0.3 +
      jitter * 0.16
    );
  if (pen === 1) return -0.55 + stress * 1.35 + jitter * 0.1;
  const n = t * 1.25 + stress * 0.9;
  return (
    (bump(n % 1, 0.3, 0.05, 0.8) - bump(n % 1, 0.45, 0.06, 0.25)) * (0.55 + stress * 0.6) -
    0.15 +
    jitter * 0.08
  );
}
