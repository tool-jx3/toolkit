/** 影片每一格要用到的資料：現在唱到哪個音、各部有多大聲、波形長怎樣。純函式 */
import { LAYER_MIX, type Section, sectionAt } from './arrange';
import { HOP_SECONDS, RATE } from './signal';

export const VOICES = ['lead', 'up', 'lo'] as const;
export type VoiceId = (typeof VOICES)[number];

/** 一個音（秒）；up、lo 是 null 就是這部不唱 */
export interface SceneNote {
  from: number;
  to: number;
  lead: number;
  up: number | null;
  lo: number | null;
  chord: string;
}
export interface Scene {
  wave: Float32Array;
  f0: Float32Array;
  notes: SceneNote[];
  sections: readonly Section[];
  /** 歌聲幾秒（畫面會再多留一點給殘響） */
  seconds: number;
  peak: number;
  /** 整首的音量，0～1，放進度列 */
  bars: Float32Array;
  /** 最低與最高的音 */
  low: number;
  high: number;
}
const BARS = 160;

export function makeScene(s: Pick<Scene, 'wave' | 'f0' | 'notes' | 'sections' | 'seconds'>): Scene {
  const { wave, notes, sections } = s;
  const bars = new Float32Array(BARS);
  const step = Math.max(1, Math.floor(wave.length / BARS));
  let peak = 1e-6;
  for (let i = 0; i < wave.length; i++) {
    const v = Math.abs(wave[i] as number);
    if (v > peak) peak = v;
    const b = Math.min(BARS - 1, Math.floor(i / step));
    bars[b] = (bars[b] as number) + v * v;
  }
  const most = Math.sqrt(Math.max(1e-9, ...bars));
  /* 段落沒有開的地方，那一部就當作不唱 */
  const shown = notes.map((n) => {
    const mix = LAYER_MIX[sections[sectionAt(sections, n.from + 0.02)]?.layer ?? 'both'];
    return { ...n, up: mix.up === null ? null : n.up, lo: mix.lo === null ? null : n.lo };
  });
  const all = notes.flatMap((n) => [n.lead, n.up, n.lo].filter((v) => v !== null));
  return {
    ...s,
    notes: shown,
    peak,
    bars: bars.map((v) => Math.sqrt(v) / most),
    low: all.length ? Math.min(...all) : 60,
    high: all.length ? Math.max(...all) : 72,
  };
}

export const ease = (x: number): number => {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
};
/** 同一個數字永遠給同一個 0～1 */
export const chance = (n: number): number => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** 現在（或剛剛）唱的音；還沒開始唱是 -1 */
export function noteIndex(scene: Scene, t: number): number {
  let [a, b] = [0, scene.notes.length];
  while (a < b) {
    const m = (a + b) >> 1;
    if ((scene.notes[m] as SceneNote).from <= t) a = m + 1;
    else b = m;
  }
  return a - 1;
}
/** 主唱現在多大聲，0～1 */
export function loudness(scene: Scene, t: number): number {
  const from = Math.max(0, Math.round((t - 0.025) * RATE));
  let sum = 0;
  let n = 0;
  for (let i = from; i < from + 2400 && i < scene.wave.length; i += 8) {
    sum += (scene.wave[i] as number) ** 2;
    n++;
  }
  return n ? Math.min(1, (Math.sqrt(sum / n) / scene.peak) * 2) : 0;
}
/** 這一部現在有沒有打開，0～1（前後各 0.3 秒漸變） */
export function openness(scene: Scene, voice: VoiceId, t: number): number {
  if (voice === 'lead') return 1;
  let on = 0;
  for (let k = -6; k <= 6; k++) {
    const i = Math.max(0, noteIndex(scene, t + k * 0.05));
    if (scene.notes[i]?.[voice] != null) on++;
  }
  return ease(on / 13);
}

/** 一段波形（n 點，-1～1，兩端收成 0）：對齊週期，畫面才不會一直跳；和聲照音高縮放 */
export function strand(scene: Scene, voice: VoiceId, t: number, n: number): Float32Array {
  const { wave, f0, peak } = scene;
  const note = scene.notes[noteIndex(scene, t)];
  const target = note?.[voice];
  const ratio = note && target != null ? 2 ** ((target - note.lead) / 12) : 1;
  const hz = f0[Math.max(0, Math.min(f0.length - 1, Math.round(t / HOP_SECONDS)))] ?? 0;
  let middle = Math.round(t * RATE);
  if (hz) {
    let top = Number.NEGATIVE_INFINITY;
    const start = middle;
    for (let i = start; i < start + RATE / hz && i < wave.length; i++)
      if ((wave[i] as number) > top) {
        top = wave[i] as number;
        middle = i;
      }
  }
  const span = (hz ? (RATE / hz) * 4.5 : 900) * ratio;
  const quiet = note && t < note.to ? 1 : 0.35;
  const at = (p: number) => {
    const i = Math.floor(p);
    const [a, b] = [wave[i], wave[i + 1]];
    return a === undefined || b === undefined ? 0 : a + (b - a) * (p - i);
  };
  const gap = span / n;
  return Float32Array.from({ length: n }, (_, k) => {
    const u = k / (n - 1);
    const p = middle + (u - 0.5) * span;
    const v = (at(p - gap) + 2 * at(p) + at(p + gap)) / 4 / peak;
    return v * Math.sin(Math.PI * u) ** 1.6 * quiet;
  });
}

/** 還在響（或餘韻還沒散）的一個音在畫面上的位置 */
export interface Spot {
  index: number;
  voice: VoiceId;
  midi: number;
  age: number;
  /** 0～1，出現與散掉 */
  strength: number;
  live: boolean;
  /** 0～1 的畫面比例 */
  x: number;
  y: number;
}
export function spotsAt(scene: Scene, t: number, W: number, H: number): Spot[] {
  const out: Spot[] = [];
  /* 兩邊留一點，最旁邊的音不要被切掉 */
  const reach = Math.min(0.33, (H * 0.67) / W);
  for (let i = 0; i < scene.notes.length; i++) {
    const note = scene.notes[i] as SceneNote;
    if (note.from > t) break;
    const lasts = note.to - note.from;
    const age = t - note.from;
    if (age > lasts + 2.4) continue;
    for (const voice of VOICES) {
      const midi = note[voice];
      const fade = voice === 'lead' ? 2.4 : 2;
      if (midi === null || age > lasts + fade) continue;
      const turn = note.from * 0.95 + (voice === 'up' ? 1.5 : voice === 'lo' ? -1.5 : 0);
      out.push({
        index: i,
        voice,
        midi,
        age,
        strength: ease(age / 0.12) * (1 - ease((age - lasts) / fade)),
        live: age < lasts,
        x: 0.5 + reach * Math.sin(turn) + (chance(i + midi) - 0.5) * 0.06,
        y: 0.74 - (0.5 * (midi - scene.low)) / Math.max(1, scene.high - scene.low),
      });
    }
  }
  return out;
}
