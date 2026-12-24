/**
 * 配和聲：整首歌一起決定每個音的和弦、上和聲、下和聲（動態規劃），再補上經過音。純函式。
 * 代價的項目與數值參考 UTAMITAI 的 dsp.js（MIT）。
 */
import type { Note } from './pitch';
import { HOP_SECONDS } from './signal';
import { type Chord, chordsOf, inScale, pc } from './theory';

export interface Harmony {
  /** 和 notes 一樣長 */
  up: number[];
  lo: number[];
  /** 每個音的和弦名稱；經過音是空字串 */
  chords: string[];
}

/** 離主旋律幾個半音 → 有多不想用 */
const ABOVE: readonly [number, number][] = [
  [3, 0],
  [4, 0],
  [5, 0.3],
  [7, 0.55],
  [8, 0.5],
  [9, 0.5],
];
const BELOW: readonly [number, number][] = [
  [3, 0],
  [4, 0],
  [5, 0.25],
  [7, 0.5],
  [8, 0.3],
  [9, 0.3],
];
/** 上下兩個和聲彼此的距離（半音，超過八度的折回來）撞在一起時的代價 */
const CLASH: Readonly<Record<number, number>> = { 1: 2, 2: 1, 6: 1.2, 10: 0.7, 11: 1.2 };

interface Option {
  chord: number;
  up: number;
  lo: number;
  cost: number;
}

/** 這個音符的時候，伴奏的音有多少落在每個和弦裡 */
function supportOf(
  note: Note,
  chords: readonly Chord[],
  chroma: readonly Float32Array[],
  shift: number,
): number[] {
  const at = (frame: number) => (frame * HOP_SECONDS + shift) * 10;
  const from = Math.max(0, Math.floor(at(note.start)));
  const to = Math.max(from + 1, Math.ceil(at(note.end)));
  const sum = new Float64Array(12);
  for (const f of chroma.slice(from, to))
    f.forEach((v, i) => {
      sum[i] = (sum[i] as number) + v;
    });
  const total = sum.reduce((s, v) => s + v, 0) || 1;
  return chords.map((c) => c.tones.reduce((s, t) => s + (sum[t] as number) / total, 0));
}

export function harmonize(
  notes: readonly Note[],
  key: number,
  {
    chroma = null,
    chromaShift = 0,
    endOnTonic = true,
  }: {
    chroma?: readonly Float32Array[] | null;
    /** 伴奏比歌聲早幾秒 */
    chromaShift?: number;
    endOnTonic?: boolean;
  } = {},
): Harmony {
  const n = notes.length;
  const up = new Array<number | null>(n).fill(null);
  const lo = new Array<number | null>(n).fill(null);
  const names = new Array<string>(n).fill('');
  const chords = chordsOf(key);
  const at = (i: number) => notes[i] as Note;
  /* 主要的音：夠長、在音階裡。其他的（滑音、經過音）最後再補 */
  const fits = notes.map((_, i) => i).filter((i) => inScale(at(i).midi, key));
  const long = fits.filter((i) => at(i).end - at(i).start >= 10);
  const main = long.length ? long : fits;

  if (main.length) {
    /* 這個人的音域（照唱的長度算），和聲不要超出太多 */
    const sung = main
      .map((i) => ({ midi: at(i).midi, len: at(i).end - at(i).start }))
      .sort((a, b) => a.midi - b.midi);
    const total = sung.reduce((s, v) => s + v.len, 0);
    const rank = (q: number) => {
      let left = q * total;
      for (const v of sung) {
        left -= v.len;
        if (left <= 0) return v.midi;
      }
      return sung.at(-1)?.midi ?? 60;
    };
    const ceiling = rank(0.98) + 4;
    const floor = rank(0.02) - 4;

    const optionsOf = (i: number, last: boolean): Option[] => {
      const note = at(i);
      const support = chroma?.length ? supportOf(note, chords, chroma, chromaShift) : null;
      const most = support ? Math.max(...support) : 0;
      const weight = Math.max(0.4, Math.min(2.2, ((note.end - note.start) * HOP_SECONDS) / 0.3));
      const list: Option[] = [];
      chords.forEach((c, ci) => {
        const has = (m: number) => c.tones.includes(pc(m));
        const base =
          (has(note.midi) ? 0 : 0.9) + (support ? 4 * (most - (support[ci] as number)) : 0);
        for (const [du, cu] of ABOVE)
          for (const [dl, cl] of BELOW) {
            const [u, l] = [note.midi + du, note.midi - dl];
            if (!inScale(u, key) || !inScale(l, key)) continue;
            let cost =
              base +
              cu +
              cl +
              (has(u) ? 0 : 0.75) +
              (has(l) ? 0 : 0.75) +
              (CLASH[(du + dl) % 12] ?? 0) +
              0.5 * Math.max(0, u - ceiling) +
              0.35 * Math.max(0, floor - l);
            cost *= weight;
            /* 最後停在主音時，喜歡用主和弦的「上三度、下四度」收尾 */
            if (last && endOnTonic && pc(note.midi) === key && ci === 0 && du === 4 && dl === 5)
              cost -= 3;
            list.push({ chord: ci, up: u, lo: l, cost });
          }
      });
      return list;
    };

    const steps: { options: Option[]; from: number[] }[] = [];
    let score: number[] = [];
    main.forEach((ni, i) => {
      const options = optionsOf(ni, i === main.length - 1);
      const before = steps[i - 1];
      if (!before) {
        score = options.map((o) => o.cost);
        steps.push({ options, from: [] });
        return;
      }
      const prev = at(main[i - 1] as number);
      const note = at(ni);
      const joined = (note.start - prev.end) * HOP_SECONDS < 0.25;
      const move = Math.abs(note.midi - prev.midi);
      const [leap, change] = joined ? [0.12, 0.45] : [0.04, 0.1];
      const from: number[] = [];
      score = options.map((o, k) => {
        let best = Number.POSITIVE_INFINITY;
        before.options.forEach((p, j) => {
          const du = Math.abs(o.up - p.up);
          const dl = Math.abs(o.lo - p.lo);
          const v =
            (score[j] as number) +
            leap * (Math.max(0, du - move) + Math.max(0, dl - move) + 0.4 * (du + dl)) +
            (o.chord === p.chord ? 0 : change);
          if (v < best) {
            best = v;
            from[k] = j;
          }
        });
        return best + o.cost;
      });
      steps.push({ options, from });
    });
    let k = score.indexOf(Math.min(...score));
    for (let i = main.length - 1; i >= 0; i--) {
      const step = steps[i] as (typeof steps)[number];
      const o = step.options[k] as Option;
      const ni = main[i] as number;
      up[ni] = o.up;
      lo[ni] = o.lo;
      names[ni] = (chords[o.chord] as Chord).name;
      k = step.from[k] ?? 0;
    }
  }

  /* 經過音：跟著隔壁的主要音，保持一樣的距離（前後都有時，跟黏著的那一個，優先跟後面） */
  notes.forEach((note, i) => {
    if (up[i] !== null) return;
    const next = main.find((j) => j > i);
    const prev = main.findLast((j) => j < i);
    let by = next ?? prev;
    if (next !== undefined && prev !== undefined)
      if (at(next).start > note.end && at(prev).end === note.start) by = prev;
    const [du, dl] =
      by === undefined
        ? [4, -3]
        : [(up[by] as number) - at(by).midi, (lo[by] as number) - at(by).midi];
    up[i] = note.midi + du;
    lo[i] = note.midi + dl;
  });
  return { up: up as number[], lo: lo as number[], chords: names };
}
