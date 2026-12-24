/**
 * 段落：哪裡只有主唱、哪裡加上和聲、哪裡整個打開。自動分段與手動調整。純函式。
 * 分段的判斷（唱得多大聲、多高）與各段的音量參考 UTAMITAI 的 dsp.js（MIT）。
 */
import type { Note, PitchTrack } from './pitch';
import { HOP_SECONDS, median } from './signal';
import { hzToMidi } from './theory';

export const LAYERS = ['lead', 'tail', 'thin', 'both', 'rise', 'full', 'last'] as const;
export type Layer = (typeof LAYERS)[number];
/** 比主唱小幾 dB；null＝沒有。second＝同一部再疊一個人；room＝殘響 */
export interface LayerMix {
  up: number | null;
  lo: number | null;
  second: number | null;
  room: number;
}
export const LAYER_MIX: Readonly<Record<Layer, LayerMix>> = {
  lead: { up: null, lo: null, second: null, room: -12 },
  tail: { up: -14.5, lo: -16, second: null, room: -8.5 },
  thin: { up: -13.5, lo: null, second: null, room: -11 },
  both: { up: -12, lo: -13.5, second: null, room: -10 },
  rise: { up: -11.7, lo: -13.8, second: -12, room: -6.5 },
  full: { up: -10.2, lo: -11.4, second: -6, room: -12 },
  last: { up: -10, lo: -11.3, second: -6, room: -6.5 },
};

/** 一段；最後一段的 end 就是歌的長度（秒） */
export interface Section {
  start: number;
  end: number;
  layer: Layer;
}
/** 一段至少這麼長 */
export const MIN_SECTION = 0.3;
const round = (t: number) => Math.round(t * 100) / 100;

export const sectionAt = (list: readonly Section[], t: number): number => {
  const i = list.findIndex((s) => t < s.end);
  return i < 0 ? list.length - 1 : i;
};

/** 在 at 秒切開；太靠近邊界時切 fallback 那一段的正中間。切不了回傳 null */
export function splitSection(
  list: readonly Section[],
  at: number,
  fallback: number,
): { list: Section[]; index: number } | null {
  const ok = (s: Section | undefined, t: number): boolean =>
    !!s && t - s.start >= MIN_SECTION && s.end - t >= MIN_SECTION;
  let i = sectionAt(list, at);
  let t = round(at);
  if (!ok(list[i], t)) {
    const s = list[fallback];
    if (!s) return null;
    i = fallback;
    t = round((s.start + s.end) / 2);
    if (!ok(s, t)) return null;
  }
  const s = list[i] as Section;
  return {
    list: [...list.slice(0, i), { ...s, end: t }, { ...s, start: t }, ...list.slice(i + 1)],
    index: i + 1,
  };
}

/** 併進前一段（第一段就把下一段併進來） */
export function mergeSection(
  list: readonly Section[],
  i: number,
): { list: Section[]; index: number } | null {
  const keep = Math.max(0, i - 1);
  const [a, b] = [list[keep], list[keep + 1]];
  if (!a || !b) return null;
  return {
    list: [...list.slice(0, keep), { ...a, end: b.end }, ...list.slice(keep + 2)],
    index: keep,
  };
}

/** 第 i 段和下一段的交界移到 t 秒 */
export function moveEdge(list: readonly Section[], i: number, t: number): Section[] {
  const [a, b] = [list[i], list[i + 1]];
  if (!a || !b) return [...list];
  const at = round(Math.min(b.end - MIN_SECTION, Math.max(a.start + MIN_SECTION, t)));
  return list.map((s, k) => (k === i ? { ...s, end: at } : k === i + 1 ? { ...s, start: at } : s));
}

/** 讀回來的段落：照順序接起來、補滿整首；長度對不上時最後一段伸縮 */
export function fitSections(list: readonly Section[], duration: number): Section[] {
  const out: Section[] = [];
  let from = 0;
  for (const s of [...list].sort((a, b) => a.start - b.start)) {
    const end = Math.min(duration, s.end);
    if (end - from < 0.05) continue;
    out.push({ start: from, end, layer: s.layer });
    from = end;
  }
  const last = out.at(-1);
  if (last) last.end = duration;
  else out.push({ start: 0, end: duration, layer: 'both' });
  return out;
}

/* ---------- 自動 ---------- */

type Span = readonly [number, number];

/** 一句一句：中間停不到 0.3 秒的算同一句；超過 6.5 秒的在音符的交界切開 */
function phrasesOf(f0: Float32Array, notes: readonly Note[]): Span[] {
  const runs: [number, number][] = [];
  let open = false;
  for (let i = 0; i < f0.length; i++) {
    if (!f0[i]) {
      open = false;
      continue;
    }
    const last = runs.at(-1);
    if (last && (open || i - last[1] < 30)) last[1] = i + 1;
    else runs.push([i, i + 1]);
    open = true;
  }
  const long = runs.filter(([a, b]) => b - a > 15);
  const out: Span[] = [];
  for (const [from, to] of long.length ? long : runs) {
    let a = from;
    while (to - a > 650) {
      const cuts = notes.map((n) => n.start).filter((s) => s > a + 250 && s < to - 200);
      if (!cuts.length) break;
      const want = a + 400;
      const cut = cuts.reduce((x, y) => (Math.abs(y - want) < Math.abs(x - want) ? y : x));
      out.push([a, cut]);
      a = cut;
    }
    out.push([a, to]);
  }
  return out;
}

/** 每一句有多激動（1～4）：唱得又高又大聲的排前面，照長度分成四級 */
function energyOf(spans: readonly Span[], { f0, rms }: PitchTrack): number[] {
  const len = spans.map(([a, b]) => b - a);
  const total = len.reduce((s, v) => s + v, 0);
  const average = (value: (i: number) => number) =>
    spans.map(([a, b]) => {
      let [sum, n] = [0, 0];
      for (let i = a; i < b; i++)
        if (f0[i]) {
          sum += value(i);
          n++;
        }
      return n ? sum / n : 0;
    });
  const standard = (v: readonly number[]) => {
    const center = v.reduce((s, x, i) => s + x * (len[i] as number), 0) / total;
    const mean = v.reduce((s, x) => s + x, 0) / v.length;
    const spread = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length);
    return v.map((x) => (x - center) / (spread + 1e-6));
  };
  const loud = standard(average((i) => 20 * Math.log10((rms[i] as number) + 1e-6)));
  const high = standard(average((i) => hzToMidi(f0[i] as number)));
  const raw = loud.map((v, i) => 0.5 * v + (high[i] as number));
  /* 前後句也看一點，才不會一句一句跳來跳去 */
  const score = raw.map((_, i) => {
    let [sum, w] = [0, 0];
    for (const j of [i - 1, i, i + 1]) {
      if (raw[j] === undefined) continue;
      const k = (len[j] as number) * (j === i ? 1 : 0.6);
      sum += (raw[j] as number) * k;
      w += k;
    }
    return sum / w;
  });
  const out = new Array<number>(spans.length).fill(1);
  let done = 0;
  for (const i of score
    .map((_, k) => k)
    .sort((a, b) => (score[a] as number) - (score[b] as number))) {
    const at = (done + (len[i] as number) / 2) / total;
    done += len[i] as number;
    out[i] = 1 + [0.22, 0.42, 0.62].filter((t) => at >= t).length;
  }
  return out;
}

export function autoSections(
  notes: readonly Note[],
  track: PitchTrack,
  duration: number,
): Section[] {
  const spans = phrasesOf(track.f0, notes);
  if (!spans.length) return [{ start: 0, end: duration, layer: 'both' }];
  const level = energyOf(spans, track);
  const inside = ([a, b]: Span) => notes.filter((n) => n.start >= a && n.start < b);
  spans.forEach((s, i) => {
    /* 唱得很快的地方不加和聲，字才聽得清楚 */
    const lens = inside(s)
      .map((n) => n.end - n.start)
      .filter((v) => v > 6);
    if (level[i] === 2 && lens.length && median(lens) < 17) level[i] = 1;
  });
  /* 第一句讓主唱自己開場；最後一句一定有和聲 */
  if (level.length > 2) level[0] = 0;
  const end = level.length - 1;
  level[end] = Math.max(3, level[end] as number);

  const parts: Section[] = [];
  const add = (from: number, to: number, layer: Layer) => {
    if (to <= from) return;
    const last = parts.at(-1);
    if (last?.layer === layer) last.end = to;
    else parts.push({ start: from, end: to, layer });
  };
  const total = duration / HOP_SECONDS;
  spans.forEach((span, i) => {
    const next = spans[i + 1];
    const to = next ? next[0] - 4 : total;
    let from = i ? span[0] - 4 : 0;
    const now = level[i] as number;
    if (now <= 1) {
      /* 只在拉長的尾音加一點 */
      const tails = now
        ? inside(span)
            .filter((n) => n.end - n.start >= 55)
            .slice(-2)
        : [];
      for (const n of tails) {
        add(from, n.start, 'lead');
        const stop = Math.min(n.end + 10, to);
        add(Math.max(from, n.start), stop, 'tail');
        from = stop;
      }
      add(from, to, 'lead');
      return;
    }
    let layer: Layer = now === 2 ? 'thin' : now === 3 ? 'both' : 'full';
    if (next && level[i + 1] === 4 && now < 4) layer = 'rise';
    if (!next) {
      const last = inside(span).at(-1);
      if (last && last.end - last.start >= 40 && last.start > from) {
        add(from, last.start, layer);
        from = last.start;
      }
      layer = 'last';
    }
    add(from, to, layer);
  });
  return fitSections(
    parts.map((s) => ({
      layer: s.layer,
      start: round(s.start * HOP_SECONDS),
      end: round(s.end * HOP_SECONDS),
    })),
    duration,
  );
}
