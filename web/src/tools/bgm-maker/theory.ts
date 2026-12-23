/**
 * 樂理：音階、和弦記號、和弦的排法。只有通用的規則，沒有任何曲子的旋律。
 * 改寫自かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE）。
 */
export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  majorPenta: [0, 2, 4, 7, 9],
  minorPenta: [0, 3, 5, 7, 10],
  /** 日本民謠的陰旋 */
  inScale: [0, 2, 3, 7, 8],
} as const;
export type ScaleName = keyof typeof SCALES;

export const mod12 = (n: number): number => ((n % 12) + 12) % 12;
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const DEGREE: Readonly<Record<string, number>> = {
  I: 0,
  II: 2,
  III: 4,
  IV: 5,
  V: 7,
  VI: 9,
  VII: 11,
};
/** 後綴 → 疊在根音上的半音（第一個字母小寫＝小三度） */
const SHAPES: Readonly<Record<string, readonly number[]>> = {
  '': [0, 4, 7],
  o: [0, 3, 6],
  o7: [0, 3, 6, 9],
  '+': [0, 4, 8],
  '7': [0, 4, 7, 10],
  M7: [0, 4, 7, 11],
  '6': [0, 4, 7, 9],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  add9: [0, 4, 7, 14],
  M9: [0, 4, 7, 11, 14],
  '5': [0, 7],
};
export interface Chord {
  symbol: string;
  /** 根音的音名（0～11，已經加上調） */
  root: number;
  /** 組成音的音名，第一個是根音 */
  tones: readonly number[];
  third: number;
  fifth: number;
  seventh: number | null;
}
/** 羅馬數字的和弦（I、vi、bVII、IVM7、ii7…）放進一個調 */
export function chordOf(symbol: string, key: number): Chord {
  const m = /^([b#]?)(VII|VI|V|IV|III|II|I)(.*)$/i.exec(symbol);
  const shape = m && SHAPES[m[3]!];
  if (!m || !shape) throw new Error(`看不懂的和弦：${symbol}`);
  const small = m[2] === m[2]!.toLowerCase();
  const steps = shape.map((s) => (small && s === 4 ? 3 : s));
  const root = mod12(
    key + DEGREE[m[2]!.toUpperCase()]! + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0),
  );
  const has = (...list: number[]) => steps.find((s) => list.includes(s));
  return {
    symbol,
    root,
    tones: [...new Set(steps.map((s) => mod12(root + s)))],
    third: has(3, 4) ?? has(5, 2) ?? 7,
    fifth: has(6, 7, 8) ?? 7,
    seventh: has(9, 10, 11) ?? null,
  };
}
export const progression = (text: string, key: number): Chord[] =>
  text.split(' ').map((s) => chordOf(s, key));

/** 範圍裡屬於這些音名的音高，由低到高 */
export function pitches(names: readonly number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let p = lo; p <= hi; p++) if (names.includes(mod12(p))) out.push(p);
  return out;
}
export const nearest = (list: readonly number[], to: number): number =>
  list.reduce((best, p) => (Math.abs(p - to) < Math.abs(best - to) ? p : best), list[0] ?? to);

/** 音階照和弦微調：和弦裡有、音階裡沒有的音，換掉旁邊差半音的那個 */
export function scaleOver(scale: readonly number[], chord: Chord): number[] {
  const out = new Set(scale);
  for (const t of chord.tones) {
    if (out.has(t)) continue;
    for (const side of [mod12(t + 1), mod12(t - 1)])
      if (!chord.tones.includes(side)) out.delete(side);
    out.add(t);
  }
  return [...out];
}

const travel = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((sum, x) => sum + Math.min(...b.map((y) => Math.abs(x - y))), 0);
/** 和弦怎麼疊：每個音離上一個和弦越近越好，低音不擠在一起 */
function stack(chord: Chord, before: readonly number[] | null, lo: number, hi: number): number[] {
  const rows = chord.tones.map((t) => pitches([t], lo, hi));
  const middle = (lo + hi) / 2;
  let best: number[] = [];
  let bestCost = Number.POSITIVE_INFINITY;
  const visit = (i: number, picked: number[]) => {
    if (i < rows.length) {
      for (const p of rows[i]!) visit(i + 1, [...picked, p]);
      return;
    }
    const s = [...picked].sort((a, b) => a - b);
    let cost = Math.max(0, s.at(-1)! - s[0]! - 14) * 3;
    for (let k = 1; k < s.length; k++) {
      const gap = s[k]! - s[k - 1]!;
      cost += gap === 0 ? 100 : gap === 1 ? 7 : gap === 2 && s[k]! < 57 ? 4 : 0;
    }
    if (before) cost += (travel(s, before) + travel(before, s)) / 2;
    cost += Math.abs(s.reduce((a, b) => a + b, 0) / s.length - middle) * (before ? 0.35 : 1);
    if (cost < bestCost) [best, bestCost] = [s, cost];
  };
  visit(0, []);
  return best;
}
export type Voicer = (chord: Chord) => readonly number[];
const remember = (make: (c: Chord) => number[]): Voicer => {
  const seen = new Map<Chord, number[]>();
  return (c) => {
    const v = seen.get(c) ?? make(c);
    seen.set(c, v);
    return v;
  };
};
export function closeVoicer(lo: number, hi: number): Voicer {
  let last: number[] | null = null;
  return remember((c) => {
    last = stack(c, last, lo, hi);
    return last;
  });
}
/** 吉他：最低的弦是根音，上面疊和弦 */
export function guitarVoicer(): Voicer {
  const upper = closeVoicer(52, 67);
  let bass = 45;
  return remember((c) => {
    bass = nearest(pitches([c.root], 40, 52), bass);
    const all = [bass, bass + c.fifth, ...upper(c).filter((p) => p > bass + 4)];
    return [...new Set(all)].sort((a, b) => a - b);
  });
}
/** 鋼琴的寬分解和弦：根音、五度、八度、十度… */
export function wideVoicer(): Voicer {
  let bass = 45;
  return remember((c) => {
    bass = nearest(pitches([c.root], 40, 51), bass);
    const top = c.seventh === null ? 24 : 12 + c.seventh;
    return [0, c.fifth, 12, 12 + c.third, 12 + c.fifth, top].map((s) => bass + s);
  });
}
