/**
 * 旋律：先決定八小節的安排（動機、發展、重複、模進、終止），再照規則一個音一個音走——
 * 重拍放和弦裡的音、大跳之後往回走、前半往上後半往下、句尾停在主音。
 * 規則改寫自かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE）。
 */
import { type Chord, clamp, mod12, nearest, pitches, scaleOver } from './theory';

export interface Rng {
  next(): number;
  int(a: number, b: number): number;
  pick<T>(items: readonly T[]): T;
}
/** 時間單位是十六分音符 */
export interface Note {
  s: number;
  len: number;
  pitch: number;
  vel: number;
  /** 晚幾秒（刷弦、琶音） */
  late?: number;
  /** 實際響的比例 */
  gate?: number;
}
export type Beat = { s: number; len: number };
export const weighted = <T>(rng: Rng, items: readonly T[], weight: (t: T) => number): T => {
  let left = rng.next() * items.reduce((a, t) => a + Math.max(0, weight(t)), 0);
  for (const t of items) {
    left -= Math.max(0, weight(t));
    if (left <= 0) return t;
  }
  return items.at(-1)!;
};
/** 半小節的節奏：正數是音、負數是休止；後面三個數是稀疏、普通、密集時的機會 */
const CELLS: readonly [number[], number, number, number][] = [
  [[8], 4, 1, 0],
  [[4, 4], 4, 3, 1],
  [[6, 2], 2, 3, 1],
  [[2, 2, 4], 1, 3, 2],
  [[4, 2, 2], 1, 3, 2],
  [[2, 2, 2, 2], 0, 2, 3],
  [[2, 4, 2], 1, 2, 2],
  [[3, 3, 2], 0, 1, 2],
  [[-2, 2, 4], 1, 1, 1],
  [[4, -4], 2, 1, 0],
  [[-4, 4], 1, 0, 0],
  [[2, 2, 2, -2], 0, 1, 2],
  [[1, 1, 2, 2, 2], 0, 0, 2],
  [[2, 1, 1, 2, 2], 0, 1, 2],
  [[1, 1, 1, 1, 2, 2], 0, 0, 1],
  [[2, -2, 2, 2], 0, 1, 1],
  [[-8], 1.5, 0, 0],
];
export function halfBar(rng: Rng, density: number): number[] {
  const k = clamp(density, 0, 1) * 2;
  return weighted(rng, CELLS, ([, sparse, normal, busy]) =>
    k <= 1 ? sparse * (1 - k) + normal * k : normal * (2 - k) + busy * (k - 1),
  )[0];
}
export function toBeats(...cells: readonly number[][]): Beat[] {
  const out: Beat[] = [];
  let s = 0;
  for (const n of cells.flat()) {
    if (n > 0) out.push({ s, len: n });
    s += Math.abs(n);
  }
  return out;
}
export function barRhythm(rng: Rng, density: number): Beat[] {
  for (let i = 0; i < 8; i++) {
    const r = toBeats(halfBar(rng, density), halfBar(rng, density));
    if (r.length) return r;
  }
  return toBeats([8, 8]);
}
const cadence = (rng: Rng, density: number, final: boolean): Beat[] =>
  toBeats(halfBar(rng, density * 0.8), final || rng.next() < 0.67 ? [8] : [4, -4]);

export type BarPlan =
  | { kind: 'new' | 'half' | 'final'; rhythm: Beat[] }
  /** 照抄或模進前面的一小節 */
  | { kind: 'copy' | 'shift'; from: number };
export function eightBars(rng: Rng, density: number): BarPlan[] {
  const first = barRhythm(rng, density);
  const second =
    rng.next() < 0.35
      ? [
          ...first.filter((b) => b.s < 8),
          ...toBeats([-8], halfBar(rng, density)).filter((b) => b.s >= 8),
        ]
      : barRhythm(rng, density);
  return [
    { kind: 'new', rhythm: first },
    { kind: 'new', rhythm: second.length ? second : first },
    rng.next() < 0.6 ? { kind: 'shift', from: 0 } : { kind: 'new', rhythm: first },
    { kind: 'half', rhythm: cadence(rng, density, false) },
    { kind: 'copy', from: 0 },
    { kind: 'copy', from: 1 },
    rng.next() < 0.5
      ? { kind: 'shift', from: 2 }
      : { kind: 'new', rhythm: barRhythm(rng, density) },
    { kind: 'final', rhythm: cadence(rng, density, true) },
  ];
}

export interface TuneSpace {
  chordAt: (step: number) => Chord;
  key: number;
  scale: readonly number[];
  lo: number;
  hi: number;
  leap: number;
}
export function writeTune(
  rng: Rng,
  space: TuneSpace,
  plan: readonly BarPlan[],
  from: number | null = null,
): Note[] {
  const { key, lo, hi, chordAt } = space;
  const center = (lo + hi) / 2;
  const base = pitches(space.scale, lo - 12, hi + 12);
  const ladder = (c: Chord) => pitches(scaleOver(space.scale, c), lo, hi);
  const inside = (c: Chord) => pitches(c.tones, lo, hi);
  const walk = (list: readonly number[], at: number, by: number): number => {
    const i = list.indexOf(nearest(list, at));
    const to = i + by;
    return list[clamp(to < 0 || to >= list.length ? i - by : to, 0, list.length - 1)] ?? at;
  };
  let last = from;
  let move = 0;
  let same = 0;
  const step = (): number => {
    if (Math.abs(move) >= 3) return -Math.sign(move) * (rng.next() < 0.75 ? 1 : 2);
    const r = rng.next();
    return r < 0.1
      ? 0
      : r < 0.72 - space.leap * 0.35
        ? 1
        : r < 0.9 - space.leap * 0.1
          ? 2
          : rng.int(3, 4);
  };
  const strongAt = (b: Beat) => b.s % 8 === 0 || (b.len >= 4 && b.s % 4 === 0);
  const fresh = (bar: number, kind: BarPlan['kind'], rhythm: readonly Beat[]): Note[] =>
    rhythm.map((b, i) => {
      const s = bar * 16 + b.s;
      const chord = chordAt(s);
      const rungs = ladder(chord);
      const tones = inside(chord);
      const closing = i === rhythm.length - 1 && (kind === 'half' || kind === 'final');
      let p: number;
      if (last === null) p = nearest(tones, center + rng.int(-2, 4));
      else {
        const into = ((bar % 4) * 16 + b.s) / 64;
        const pull = (last - center) / ((hi - lo) / 2);
        const lean = clamp((into < 0.55 ? 0.3 : -0.4) - pull * 0.7, -0.85, 0.85);
        const by = step();
        /* 大跳之後的回頭方向已經定了，其他照傾向決定上下 */
        p = walk(rungs, last, Math.abs(move) >= 3 || rng.next() < 0.5 + lean / 2 ? by : -by);
      }
      if (closing || strongAt(b)) p = nearest(tones, p);
      if (closing) {
        const want = tones.filter((t) => (kind === 'final' ? mod12(t) === key : mod12(t) !== key));
        const root = tones.filter((t) => mod12(t) === chord.root);
        p = nearest(want.length ? want : root.length ? root : tones, p);
      }
      if (p === last) {
        if (++same >= 2 && !closing) {
          p = walk(strongAt(b) ? tones : rungs, p, rng.next() < 0.5 ? 1 : -1);
          same = 0;
        }
      } else same = 0;
      move =
        last === null ? 0 : rungs.indexOf(nearest(rungs, p)) - rungs.indexOf(nearest(rungs, last));
      last = p;
      const accent = b.s === 0 ? 0.12 : b.s % 8 === 0 ? 0.07 : b.s % 4 === 0 ? 0.03 : 0;
      return { s, len: b.len, pitch: p, vel: 0.74 + accent + (b.len >= 8 ? 0.04 : 0) };
    });
  const again = (bar: number, source: readonly Note[], from: number, copy: boolean): Note[] => {
    const shift = (bar - from) * 16;
    const alike = (n: Note) => {
      const [a, b] = [chordAt(n.s), chordAt(n.s + shift)];
      return a.root === b.root && a.tones.join() === b.tones.join();
    };
    if (copy && source.every(alike)) return source.map((n) => ({ ...n, s: n.s + shift }));
    const at = (p: number) => base.indexOf(nearest(base, p));
    const head = source[0]!;
    const by = copy ? 0 : rng.pick([1, -1, 1, 2, -2]);
    const start = nearest(
      inside(chordAt(head.s + shift)),
      base[clamp(at(head.pitch) + by, 0, base.length - 1)]!,
    );
    return source.map((n, i) => {
      const s = n.s + shift;
      const chord = chordAt(s);
      let p =
        i === 0
          ? start
          : base[clamp(at(start) + at(n.pitch) - at(head.pitch), 0, base.length - 1)]!;
      p = nearest(ladder(chord), p);
      if (strongAt({ s: n.s % 16, len: n.len })) p = nearest(inside(chord), p);
      return { ...n, s, pitch: p };
    });
  };
  const bars: Note[][] = [];
  plan.forEach((p, i) => {
    const source = 'from' in p ? bars[p.from] : undefined;
    const notes =
      'from' in p
        ? source?.length
          ? again(i, source, p.from, p.kind === 'copy')
          : fresh(i, 'new', toBeats([8, 8]))
        : fresh(i, p.kind, p.rhythm);
    bars.push(notes);
    if (notes.length) {
      last = notes.at(-1)!.pitch;
      move = 0;
    }
  });
  return bars.flat();
}
