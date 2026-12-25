/** 時間表：第幾秒播到第幾拍、什麼時候撥哪一根齒。發條轉完會越來越慢。自給自足（玩家的網頁也用）。 */
import type { Note } from './music';

export interface PlanSet {
  notes: readonly Note[];
  beats: number;
  bpm: number;
  /** stop：播完停；slow：發條轉完，越來越慢；loop：一直重複（頭尾接得起來） */
  end: 'stop' | 'slow' | 'loop';
  laps: number;
  /** 發條停在最後一輪的百分之幾 */
  stopAt: number;
  /** 第一個音之前幾秒 */
  lead: number;
  /** 最後一個音之後幾秒 */
  tail: number;
}
export interface Hit {
  /** 第幾秒 */
  at: number;
  p: number;
  /** 第幾個音（notes 的順序） */
  i: number;
}
export interface Plan {
  total: number;
  lead: number;
  /** 播到第幾拍時停 */
  last: number;
  hits: Hit[];
  /** 第幾秒 → 第幾拍（接著數，不歸零） */
  beatAt(sec: number): number;
  secAt(beat: number): number;
  /** 現在的速度（1＝原速，停了是 0） */
  speedAt(sec: number): number;
}
export function planKit() {
  const TICK = 12;
  const make = (o: PlanSet): Plan => {
    const per = 60 / o.bpm;
    const loop = o.end === 'loop';
    const laps = loop ? 1 : o.laps;
    const slow = o.end === 'slow';
    const last = slow ? (laps - 1 + o.stopAt / 100) * o.beats : laps * o.beats;
    /* 變慢的那一段：最多十六拍，不超過全長的六成 */
    const drag = slow ? Math.min(16, last * 0.6) : 0;
    const from = last - drag;
    const STEP = 240;
    const speed = (s: number) => 1 - 0.86 * s ** 1.7;
    /** table[k]：變慢的那段走了 k/STEP 時，過了幾秒 */
    const table = [0];
    for (let k = 1; k <= STEP; k++)
      table.push(table[k - 1]! + ((drag / STEP) * per) / speed((k - 0.5) / STEP));
    const secAt = (beat: number) => {
      if (beat <= from || !drag) return o.lead + beat * per;
      const x = Math.min(STEP, ((beat - from) / drag) * STEP);
      const k = Math.min(STEP - 1, Math.floor(x));
      return o.lead + from * per + table[k]! + (table[k + 1]! - table[k]!) * (x - k);
    };
    const end = secAt(last);
    const beatAt = (sec: number) => {
      const t = sec - o.lead;
      if (t <= 0) return 0;
      if (sec >= end) return last;
      if (t <= from * per || !drag) return t / per;
      const want = t - from * per;
      let [a, b] = [0, STEP];
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (table[m]! <= want) a = m;
        else b = m;
      }
      const f = (want - table[a]!) / (table[b]! - table[a]!);
      return from + ((a + f) / STEP) * drag;
    };
    const hits: Hit[] = [];
    for (let lap = 0; lap < laps; lap++)
      o.notes.forEach((n, i) => {
        const beat = lap * o.beats + n.t / TICK;
        if (beat < last - (slow ? 0.001 : 0)) hits.push({ at: secAt(beat), p: n.p, i });
      });
    hits.sort((a, b) => a.at - b.at);
    return {
      total: loop ? o.beats * per : end + o.tail,
      lead: o.lead,
      last,
      hits,
      beatAt,
      secAt,
      speedAt: (sec) => {
        if (sec < o.lead || (!loop && sec >= end)) return 0;
        const b = beatAt(sec);
        return drag && b > from ? speed((b - from) / drag) : 1;
      },
    };
  };
  return { make };
}
