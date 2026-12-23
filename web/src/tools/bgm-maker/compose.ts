/** 作曲：設定＋編號 → 一首歌的音符（純函式，同樣的設定永遠是同一首）。短曲在 jingle.ts */
import { createRandom } from '@/core/timeline/random';
import { type MoodId, moodOf, type Pitched } from './moods';
import { BASS, COMP, type CompPattern, DRUMS, type DrumKey, type DrumStyle } from './patterns';
import {
  type Chord,
  chordOf,
  clamp,
  closeVoicer,
  guitarVoicer,
  mod12,
  nearest,
  pitches,
  progression,
  SCALES,
  type Voicer,
  wideVoicer,
} from './theory';
import {
  type BarPlan,
  barRhythm,
  eightBars,
  halfBar,
  type Note,
  type Rng,
  toBeats,
  weighted,
  writeTune,
} from './tune';
import { type AccentId, VOICES, type VoiceId } from './voices';

/** 時間單位是拍 */
export interface SongNote {
  t: number;
  d: number;
  pitch: number;
  vel: number;
  /** 抖音：[音分, 每秒幾次] */
  wobble?: readonly [number, number];
}
export interface Hit {
  t: number;
  key: DrumKey;
  vel: number;
}
export interface AccentHit {
  t: number;
  id: AccentId;
  vel: number;
  tones: readonly number[];
  pan: number;
  down: boolean;
}
export interface SongPart {
  label: string;
  t: number;
  beats: number;
}
export interface Song {
  bpm: number;
  key: number;
  minor: boolean;
  beats: number;
  loop: boolean;
  /** 從第幾拍開始淡出 */
  fadeFrom: number | null;
  /** 最多幾秒（指定長度的短曲） */
  maxSeconds: number | null;
  parts: SongPart[];
  chords: { t: number; beats: number; symbol: string; root: number }[];
  tracks: Record<Pitched, SongNote[]>;
  hits: Hit[];
  accents: AccentHit[];
  reverb: readonly [number, number];
  lofi: boolean;
  stiff: boolean;
}
export type EndMode = 'loop' | 'fade' | 'end';
export interface BgmSpec {
  mood: MoodId;
  seed: number;
  /** 旋律另外算（只換旋律） */
  tune: number;
  bpm: number;
  /** 0～11；null 照編號 */
  key: number | null;
  seconds: number;
  end: EndMode;
  intro: boolean;
  /** 伴奏的樂器決定用彈的還是刷的 */
  chords: VoiceId;
  accent: AccentId | 'auto';
  /** 0 偶爾、1 普通、2 常常 */
  often: number;
}
export const rngOf = (...parts: (string | number)[]): Rng => createRandom(parts.join('|'));

/** 搖擺：把後半拍往後推 */
function swinging(amount: number, sixteenth: boolean): (step: number) => number {
  if (!amount) return (s) => s / 4;
  const unit = sixteenth ? 2 : 4;
  const late = (unit / 2) * (1 + amount / 3);
  return (s) => {
    const whole = Math.floor(s / unit) * unit;
    const r = s - whole;
    const half = unit / 2;
    const m = r <= half ? (r * late) / half : late + ((r - half) * (unit - late)) / half;
    return (whole + m) / 4;
  };
}
interface Span {
  s: number;
  len: number;
  chord: Chord;
}
interface Section {
  label: string;
  role: 'intro' | 'main' | 'fade' | 'outro';
  motif: 'A' | 'B' | 'C' | null;
  s: number;
  bars: number;
  energy: 0 | 1 | 2;
  spans: Span[];
}
export const chordFinder =
  (spans: readonly Span[]) =>
  (s: number): Chord => {
    let hit = spans[0]!;
    for (const x of spans) if (x.s <= s) hit = x;
    return hit.chord;
  };
const spread = (chords: readonly Chord[], from: number, bars: number, slow: number): Span[] => {
  const len = 16 * slow;
  return Array.from({ length: Math.ceil(bars / slow) }, (_, i) => ({
    s: from + i * len,
    len: Math.min(len, bars * 16 - i * len),
    chord: chords[i % chords.length]!,
  }));
};
const FORMS: Record<number, string> = {
  1: 'A',
  2: 'AB',
  3: 'AaB',
  4: 'ABab',
  5: 'ABaCb',
  6: 'ABabCb',
};
const formOf = (n: number): string => {
  let f = FORMS[Math.min(n, 6)]!;
  while (f.length < n) f += 'abCb'[(f.length - 6) % 4];
  return f;
};

/** 照節奏型彈（刷）一小節的和弦；中途換和弦時重彈一下 */
export function playBlocks(
  pattern: Extract<CompPattern, { beats: string }>,
  bar: number,
  chordAt: (s: number) => Chord,
  voicer: Voicer,
): Note[] {
  const out: Note[] = [];
  let held: { s: number; len: number; chord: Chord; mark: string } | null = null;
  const release = () => {
    if (!held) return;
    const notes = voicer(held.chord);
    const { s, len, mark } = held;
    const force = mark === 'X' ? 1 : mark === 'U' ? 0.72 : mark === '~' ? 0.7 : 0.85;
    const up = mark === 'U';
    const order = up ? [...notes].reverse().slice(0, 4) : notes;
    order.forEach((pitch, i) => {
      out.push({
        s,
        len,
        pitch,
        gate: pattern.gate,
        ...(pattern.type === 'strum'
          ? { vel: force * (0.72 + 0.04 * i), late: i * (up ? 0.009 : 0.013) }
          : { vel: force * 0.8 }),
      });
    });
    held = null;
  };
  for (let i = 0; i < 16; i++) {
    const mark = pattern.beats[i]!;
    const chord = chordAt(bar + i);
    if (mark === '-' && held) {
      const h: { chord: Chord; len: number } = held;
      if (h.chord === chord) h.len++;
      else {
        release();
        held = { s: bar + i, len: 1, chord, mark: '~' };
      }
    } else {
      release();
      if (mark !== '.' && mark !== '-') held = { s: bar + i, len: 1, chord, mark };
    }
  }
  release();
  return out;
}
function playArp(
  p: Extract<CompPattern, { type: 'arp' }>,
  bar: number,
  spans: readonly Span[],
  voicer: Voicer,
): Note[] {
  return Array.from({ length: 16 / p.step }, (_, k) => {
    const s = bar + k * p.step;
    const span = spans.findLast((x) => x.s <= s) ?? spans[0]!;
    const v = voicer(span.chord);
    const i = p.order[k % p.order.length]!;
    return {
      s,
      len: p.ring ? Math.max(p.step, Math.min(span.s + span.len - s, p.step * 4)) : p.step,
      pitch: v[i % v.length]! + 12 * Math.floor(i / v.length),
      vel: s % 4 === 0 ? 0.72 : 0.6,
      gate: p.ring ? 1 : 0.8,
    };
  });
}
export function drumBar(
  bar: Record<string, string | undefined>,
  s: number,
): { s: number; key: DrumKey; vel: number }[] {
  const force: Record<string, number> = { X: 1, x: 0.78, o: 0.45 };
  return Object.entries(bar).flatMap(([key, line]) =>
    [...(line ?? '')].flatMap((c, i) =>
      force[c] ? [{ s: s + i, key: key as DrumKey, vel: force[c] }] : [],
    ),
  );
}
export const bassNear = (chord: Chord, at: number): number =>
  nearest(pitches([chord.root], 31, 47), at);

export function composeBgm(o: BgmSpec): Song {
  const mood = moodOf(o.mood);
  const rng = rngOf('form', o.seed, o.mood);
  const key = o.key ?? rng.pick(mood.keys);
  /* 選了調也要用掉一次亂數以外的部分照舊：和弦進行從另一條亂數來 */
  const pickRng = rngOf('chords', o.seed, o.mood);
  const [a, b, c] = [mood.a, mood.b, mood.c ?? mood.b].map((list) =>
    progression(pickRng.pick(list), key),
  ) as [Chord[], Chord[], Chord[]];
  const slow = mood.slow ?? 1;
  const barSeconds = 240 / o.bpm;
  const loop = o.end === 'loop';
  const introBars = o.intro && !loop ? (barSeconds < 2.4 ? 4 : 2) : 0;
  const fadeBars = o.end === 'fade' ? clamp(Math.ceil(6 / barSeconds), 1, 8) : 0;
  const outroBars = o.end === 'end' ? 3 : 0;
  const body = o.seconds - (introBars + fadeBars + outroBars) * barSeconds;
  const form = formOf(clamp(Math.round(body / (8 * barSeconds)), 1, 24));

  const sections: Section[] = [];
  let step = 0;
  const add = (x: Omit<Section, 's' | 'spans'>, chords: readonly Chord[], every = slow) => {
    sections.push({ ...x, s: step, spans: spread(chords, step, x.bars, every) });
    step += x.bars * 16;
  };
  const lead = chordOf(mood.lead ?? 'V', key);
  if (introBars)
    add(
      { label: '前奏', role: 'intro', motif: null, bars: introBars, energy: 0 },
      [...Array.from({ length: introBars - 1 }, (_, i) => a[i % a.length]!), lead],
      1,
    );
  for (const f of form) {
    const motif = f.toUpperCase() as 'A' | 'B' | 'C';
    add(
      {
        label: f === motif ? motif : `${motif}′`,
        role: 'main',
        motif,
        bars: 8,
        energy: f === 'A' || f === 'C' ? 1 : 2,
      },
      motif === 'A' ? a : motif === 'B' ? b : c,
    );
  }
  const bodyEnd = step;
  if (fadeBars) add({ label: 'A′', role: 'fade', motif: 'A', bars: fadeBars, energy: 2 }, a);
  if (outroBars) {
    const pair = pickRng.pick(
      mood.endings ?? (mood.minor ? ['bVI bVII', 'iv V'] : ['IV V', 'ii V', 'IV V7']),
    );
    add(
      { label: '收尾', role: 'outro', motif: null, bars: 3, energy: 2 },
      [...progression(pair, key), chordOf(mood.last ?? (mood.minor ? 'i' : 'I'), key)],
      1,
    );
  }
  const total = step;
  const spans = sections.flatMap((s) => s.spans);
  const chordAt = chordFinder(spans);

  /* ---------- 旋律：同一段落用同一個動機 ---------- */
  const scale = SCALES[mood.scale].map((n) => mod12(n + key));
  const space = (sec: Section, shift: number) => ({
    chordAt: chordFinder(sec.spans.map((x) => ({ ...x, s: x.s - sec.s }))),
    key,
    scale,
    lo: mood.tune.center - 8 + shift,
    hi: mood.tune.center + 7 + shift,
    leap: mood.tune.leap,
  });
  const motifs = new Map<string, Note[]>();
  const melody: Note[] = [];
  for (const sec of sections) {
    if (!sec.motif) continue;
    let tune = motifs.get(sec.motif);
    if (!tune) {
      const r = rngOf('tune', o.seed, o.tune, o.mood, sec.motif);
      const { density, chorus } = mood.tune;
      const d = sec.motif === 'A' ? density : sec.motif === 'B' ? chorus : density * 0.8;
      tune = writeTune(r, space(sec, { A: 0, B: 3, C: -2 }[sec.motif]), eightBars(r, d));
      motifs.set(sec.motif, tune);
    }
    const end = sec.bars * 16;
    for (const n of tune)
      if (n.s < end)
        melody.push({
          ...n,
          s: n.s + sec.s,
          len: Math.min(n.len, end - n.s),
          vel: n.vel * (sec.energy === 2 ? 1 : 0.92),
          gate: mood.tune.gate,
        });
  }
  const outro = sections.find((s) => s.role === 'outro');
  if (outro) {
    const r = rngOf('tune-end', o.seed, o.tune, o.mood);
    const plan: BarPlan[] = [
      { kind: 'new', rhythm: barRhythm(r, mood.tune.density) },
      { kind: 'half', rhythm: toBeats(halfBar(r, mood.tune.density), [8]) },
      { kind: 'final', rhythm: [{ s: 0, len: 16 }] },
    ];
    for (const n of writeTune(r, space(outro, 0), plan, melody.at(-1)?.pitch ?? null))
      melody.push({ ...n, s: n.s + outro.s, gate: n.s >= 32 ? 1 : mood.tune.gate });
  }

  /* ---------- 伴奏、背景 ---------- */
  const family = VOICES[o.chords].family;
  const table =
    mood.comp?.[family] ??
    (
      {
        keys: ['sustain', 'quarters', 'push'],
        strum: ['strumSlow', 'strum8', 'strum8'],
        sustain: ['sustain', 'sustain', 'half'],
      } as const
    )[family];
  const block = family === 'strum' ? guitarVoicer() : closeVoicer(53, 74);
  const close = closeVoicer(50, 67);
  const wide = wideVoicer();
  const cloud = closeVoicer(55, 76);
  const comp: Note[] = [];
  const pad: Note[] = [];
  const lastChord = (s: number, voicer: Voicer, roll: number): Note[] =>
    voicer(chordAt(s)).map((pitch, i) => ({
      s,
      len: 16,
      pitch,
      vel: 0.8,
      late: i * roll,
      gate: 1,
    }));
  for (const sec of sections) {
    const p: CompPattern = COMP[table[sec.energy]];
    const under: CompPattern = COMP[sec.energy === 2 && sec.role !== 'outro' ? 'half' : 'sustain'];
    for (let bar = 0; bar < sec.bars; bar++) {
      const s = sec.s + bar * 16;
      if (sec.role === 'outro' && bar === sec.bars - 1) {
        const v = p.type === 'arp' ? (p.wide ? wide : close) : block;
        comp.push(...lastChord(s, v, { keys: 0.035, strum: 0.02, sustain: 0 }[family]));
        pad.push(...lastChord(s, cloud, 0));
        continue;
      }
      comp.push(
        ...(p.type === 'arp'
          ? playArp(p, s, spans, p.wide ? wide : close)
          : playBlocks(p, s, chordAt, block)),
      );
      if (under.type !== 'arp') pad.push(...playBlocks(under, s, chordAt, cloud));
    }
  }
  for (const n of pad) n.vel *= 0.75;

  /* ---------- 貝斯 ---------- */
  const home = SCALES[mood.minor ? 'minor' : 'major'].map((n) => mod12(n + key));
  const bass: Note[] = [];
  let low = 38;
  for (const sec of sections)
    for (let bar = 0; bar < sec.bars; bar++) {
      const s0 = sec.s + bar * 16;
      const line =
        sec.role === 'outro' && bar === sec.bars - 1 ? BASS.whole : BASS[mood.bass[sec.energy]];
      for (let i = 0; i < 16; i++) {
        const mark = line[i]!;
        if (mark === '-' || mark === '.') continue;
        let len = 1;
        while (line[i + len] === '-') len++;
        const s = s0 + i;
        const chord = chordAt(s);
        const root = bassNear(chord, low);
        let p = root;
        if (mark === 'R') low = root;
        else if (mark === '5') p = root + chord.fifth - (root + chord.fifth > 52 ? 12 : 0);
        else if (mark === '8') p = root + 12;
        else if (mark === '3') p = root + chord.third;
        else {
          /* 往下一個和弦的根音靠近 */
          const span = spans.findLast((x) => x.s <= s)!;
          const after = span.s + span.len;
          const goal = bassNear(
            after < total ? chordAt(after) : loop ? spans[0]!.chord : chord,
            root,
          );
          p = goal - 1;
          if (!mood.chromatic && !home.includes(mod12(p))) p = goal - 2;
          if (p === root) p = goal + 2;
        }
        bass.push({ s, len, pitch: p, vel: i % 4 === 0 ? 0.88 : 0.76, gate: 0.92 });
      }
    }

  /* ---------- 鼓 ---------- */
  const style: DrumStyle = DRUMS[mood.drums];
  const drumRng = rngOf('drums', o.seed, o.mood);
  const hits: { s: number; key: DrumKey; vel: number }[] = [];
  sections.forEach((sec, si) => {
    const base = style.levels[sec.energy];
    const goesOn = si < sections.length - 1 || loop;
    for (let bar = 0; bar < sec.bars; bar++) {
      const s = sec.s + bar * 16;
      if (sec.role === 'outro' && bar === sec.bars - 1) {
        hits.push({ s, key: 'K', vel: 1 }, { s, key: 'C', vel: 0.9 });
        continue;
      }
      const turn =
        sec.role === 'outro'
          ? bar === sec.bars - 2
          : bar === sec.bars - 1 && goesOn && sec.energy > 0;
      const fill = turn && style.fills.length ? drumRng.pick(style.fills) : null;
      const now = drumBar(base, s).filter((h) => !fill || h.s < s + 8);
      hits.push(...now, ...(fill ? drumBar(fill, s + 8) : []));
      if (bar === 0 && sec.energy === 2 && s > 0 && (base.K || base.S || base.L))
        hits.push({ s, key: 'C', vel: 0.8 });
    }
  });

  /* ---------- 點綴音：放在旋律休息的地方 ---------- */
  const busy = new Uint8Array(total + 32);
  for (const n of melody) busy.fill(1, n.s, n.s + Math.max(1, Math.ceil(n.len * (n.gate ?? 1))));
  const where = rngOf('accent', o.seed, o.mood);
  const which = rngOf('accent-kind', o.seed, o.mood);
  const accents: (Omit<AccentHit, 't'> & { s: number })[] = [];
  const chance = [0.2, 0.38, 0.62][o.often]!;
  const rest = [3, 2, 1][o.often]!;
  const ring = (s: number) =>
    accents.push({
      s,
      id: o.accent === 'auto' ? which.pick(mood.accents) : o.accent,
      vel: 0.75 + where.next() * 0.2,
      tones: chordAt(s).tones,
      pan: (where.next() - 0.5) * 1.1,
      down: where.next() < 0.5,
    });
  let lastBar = -99;
  for (const sec of sections) {
    if (sec.role === 'intro') continue;
    if (sec.role === 'outro') {
      if (where.next() < 0.45 + 0.2 * o.often) ring(sec.s + 32);
      continue;
    }
    for (let bar = 0; bar < sec.bars; bar++) {
      const s = sec.s + bar * 16;
      const p = chance * (bar % 4 === 3 ? 1.9 : bar % 4 === 0 ? 0.5 : 0.8);
      if (where.next() >= Math.min(0.9, p) || s / 16 - lastBar < rest) continue;
      const gaps: [number, number][] = [];
      for (let i = 0; i < 16; i++)
        if (!busy[s + i] && !busy[s + i + 1] && !busy[s + i + 2])
          gaps.push([s + i, i % 4 === 0 ? 3 : i % 2 === 0 ? 2 : 0.5]);
      if (!gaps.length && bar % 4 === 3) gaps.push([s + 12, 2], [s + 8, 1]);
      if (!gaps.length) continue;
      ring(weighted(where, gaps, (g) => g[1])[0]);
      lastBar = s / 16;
    }
  }

  /* ---------- 十六分音符 → 拍 ---------- */
  const beat = swinging(mood.swing ?? 0, !!mood.swing16);
  const toSong = (list: readonly Note[]): SongNote[] =>
    list.map((n) => ({
      t: beat(n.s) + ((n.late ?? 0) * o.bpm) / 60,
      d: (beat(n.s + n.len) - beat(n.s)) * (n.gate ?? 1),
      pitch: n.pitch,
      vel: n.vel,
    }));
  return {
    bpm: o.bpm,
    key,
    minor: !!mood.minor,
    beats: total / 4,
    loop,
    fadeFrom: fadeBars ? bodyEnd / 4 : null,
    maxSeconds: null,
    parts: sections.map((s) => ({ label: s.label, t: s.s / 4, beats: s.bars * 4 })),
    chords: spans.map((x) => ({
      t: x.s / 4,
      beats: x.len / 4,
      symbol: x.chord.symbol,
      root: x.chord.root,
    })),
    tracks: { melody: toSong(melody), chords: toSong(comp), pad: toSong(pad), bass: toSong(bass) },
    hits: hits.map(({ s, ...h }) => ({ ...h, t: beat(s) })),
    accents: accents.map(({ s, ...h }) => ({ ...h, t: beat(s) })),
    reverb: mood.reverb,
    lofi: !!mood.lofi,
    stiff: !!mood.stiff,
  };
}
