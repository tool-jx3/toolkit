/** 音符、音梳（哪些音有齒）、把曲子搬到有的音上、和弦與伴奏。純計算。 */
/** 一拍切成幾格（可以放三連音與十六分音符） */
export const TICKS = 12;
export const MAX_BEATS = 256;
export const MAX_NOTES = 1600;
/** 最低、最高的音（MIDI 編號） */
export const LOW = 53;
export const HIGH = 100;
export interface Note {
  /** 第幾格 */
  t: number;
  /** MIDI 編號 */
  p: number;
}

export const COMB_IDS = ['full', 'n30', 'n15'] as const;
export type CombId = (typeof COMB_IDS)[number];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** 30 音、15 音是市面上手搖紙帶音樂盒的排法（音名照紙帶上印的） */
export const COMBS: Record<CombId, readonly number[]> = {
  full: range(LOW, HIGH),
  n30: [60, 62, 67, 69, 71, 72, 74, 76, 77, ...range(78, 93), 94, 95, 96, 98, 100],
  n15: [72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91, 93, 95, 96],
};
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteName = (p: number): string => `${NAMES[p % 12]}${Math.floor(p / 12) - 1}`;
export const isSharp = (p: number): boolean => [1, 3, 6, 8, 10].includes(p % 12);

/** 排好、去掉重複與超出範圍的 */
export function tidy(notes: readonly Note[], beats = MAX_BEATS): Note[] {
  const seen = new Set<number>();
  const end = beats * TICKS;
  return notes
    .filter((n) => {
      const key = n.t * 128 + n.p;
      if (n.t < 0 || n.t >= end || n.p < 0 || n.p > 127 || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.t - b.t || a.p - b.p)
    .slice(0, MAX_NOTES);
}
/** 曲子至少要幾拍（補滿最後一小節） */
export function beatsFor(notes: readonly Note[], bar: number): number {
  const last = notes.reduce((m, n) => Math.max(m, n.t), -1);
  const bars = Math.max(1, Math.ceil((last + 1) / TICKS / bar));
  return Math.min(Math.floor(MAX_BEATS / bar), bars) * bar;
}
export const missing = (notes: readonly Note[], comb: CombId): Note[] => {
  const has = new Set(COMBS[comb]);
  return notes.filter((n) => !has.has(n.p));
};
/** 整首移調，剩下的一個一個搬到最近的齒；盡量不動 */
export function fitComb(
  notes: readonly Note[],
  comb: CombId,
): { notes: Note[]; shift: number; moved: number } {
  const teeth = COMBS[comb];
  const has = new Set(teeth);
  let best = { score: Number.NEGATIVE_INFINITY, shift: 0 };
  for (let s = -36; s <= 36; s++) {
    let score = -Math.abs(s) * 0.004 * notes.length - (s % 12 ? 0.01 * notes.length : 0);
    for (const n of notes) if (has.has(n.p + s)) score++;
    if (score > best.score + 1e-9) best = { score, shift: s };
  }
  let moved = 0;
  const out = notes.map((n) => {
    const want = n.p + best.shift;
    if (has.has(want)) return { t: n.t, p: want };
    moved++;
    let near = teeth[0]!;
    let cost = Number.POSITIVE_INFINITY;
    for (const p of teeth) {
      const gap = Math.abs(p - want);
      const c = (p - want) % 12 === 0 ? gap / 12 : 4 + gap;
      if (c < cost) [near, cost] = [p, c];
    }
    return { t: n.t, p: near };
  });
  return { notes: tidy(out), shift: best.shift, moved };
}

/* ---------- 文字寫的譜 ---------- */

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function pitchOf(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`看不懂的音：${name}`);
  return LETTER[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}
/** `C5 E5+G5:2 _:0.5`：音名、+ 同時、冒號後面是幾拍（可以寫 1/3），_ 是休止，| 只是好讀 */
export function readScore(src: string, up = 0): { notes: Note[]; beats: number } {
  const notes: Note[] = [];
  let at = 0;
  for (const word of src.split(/[\s|]+/)) {
    if (!word) continue;
    const [names = '', len = '1'] = word.split(':');
    const [a = 1, b = 1] = len.split('/').map(Number);
    if (names !== '_')
      for (const n of names.split('+'))
        notes.push({ t: Math.round(at * TICKS), p: pitchOf(n) + up });
    at += a / b;
  }
  return { notes, beats: Math.round(at * TICKS) / TICKS };
}

/* ---------- 和弦與伴奏 ---------- */

const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  M7: [0, 4, 7, 11],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  sus: [0, 5, 7],
};
export interface Chord {
  root: number;
  tones: readonly number[];
}
export function chordOf(name: string): Chord {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const tones = m && QUALITY[m[3]!];
  if (!m || !tones) throw new Error(`看不懂的和弦：${name}`);
  const root = (LETTER[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  return { root, tones };
}
/** 伴奏的走法：圓舞曲、分散的琶音、一次一串、只有低音 */
export type Arp = 'waltz' | 'alberti' | 'roll' | 'sparse';
/** 從第幾拍開始，把一個和弦鋪滿幾拍 */
export function accompany(c: Chord, from: number, beats: number, arp: Arp): Note[] {
  /* 根音放在 F3～E4，往上疊 */
  const base = LOW + ((c.root - (LOW % 12) + 12) % 12);
  const [a, b, d] = [base, base + c.tones[1]!, base + c.tones[2]!];
  const at = (beat: number, p: number): Note => ({ t: Math.round((from + beat) * TICKS), p });
  const out: Note[] = [];
  if (arp === 'sparse') return [at(0, a), ...(beats >= 3 ? [at(beats / 2, d)] : [])];
  if (arp === 'waltz') {
    for (let i = 0; i < beats; i += 3) {
      out.push(at(i, a));
      if (i + 1 < beats) out.push(at(i + 1, b), at(i + 1, d));
      if (i + 2 < beats) out.push(at(i + 2, b), at(i + 2, d));
    }
    return out;
  }
  const steps = arp === 'roll' ? [a, b, d, a + 12, d, b] : [a, d, b + 12, d];
  for (let i = 0; i * 0.5 < beats; i++) out.push(at(i * 0.5, steps[i % steps.length]!));
  return out;
}

/** 替一段旋律配和弦（大調或小調的常用和弦，看哪個蓋住最多音） */
export function harmonize(
  tune: readonly Note[],
  beats: number,
  bar: number,
  tonic: number,
  minor = false,
): Chord[] {
  const k = tonic % 12;
  const list: Chord[] = (
    minor
      ? ([
          [0, 'm'],
          [5, 'm'],
          [7, ''],
          [8, ''],
          [3, ''],
          [10, ''],
        ] as const)
      : ([
          [0, ''],
          [7, ''],
          [5, ''],
          [9, 'm'],
          [2, 'm'],
          [4, 'm'],
        ] as const)
  ).map(([d, q]) => ({ root: (k + d) % 12, tones: QUALITY[q]! }));
  const bars = Math.ceil(beats / bar);
  return Array.from({ length: bars }, (_, i) => {
    const here = tune.filter((n) => Math.floor(n.t / TICKS / bar) === i);
    if (i === 0 || i === bars - 1 || !here.length) return list[0]!;
    let best = list[0]!;
    let most = Number.NEGATIVE_INFINITY;
    list.forEach((c, rank) => {
      let score = -rank * 0.15;
      for (const n of here) {
        const strong = n.t % (bar * TICKS) === 0 ? 2 : 1;
        if (c.tones.some((x) => (c.root + x) % 12 === n.p % 12)) score += strong;
      }
      if (score > most) [best, most] = [c, score];
    });
    return best;
  });
}
