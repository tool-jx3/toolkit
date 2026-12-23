/** 配樂產生器的資料：存檔、專案檔、復原的內容，以及「設定 → 曲子」 */
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { composeBgm, type EndMode, type Song } from './compose';
import { composeJingle } from './jingle';
import {
  BAND_IDS,
  BANDS,
  type Band,
  type BandId,
  JINGLE_IDS,
  type JingleId,
  jingleOf,
  MOOD_IDS,
  type MoodId,
  moodOf,
  PARTS,
  type Part,
  type Pitched,
} from './moods';
import type { Mix } from './render';
import {
  ACCENT_IDS,
  type AccentId,
  KIT_IDS,
  type KitId,
  VOICE_IDS,
  type VoiceId,
  voicesFor,
} from './voices';

export const KINDS = ['bgm', 'jingle'] as const;
export type Kind = (typeof KINDS)[number];
export const ENDS: readonly EndMode[] = ['loop', 'fade', 'end'];
export const STATES = ['auto', 'on', 'off'] as const;
export interface PartSetting {
  /** 空字串＝照建議 */
  voice: string;
  state: (typeof STATES)[number];
  /** 0～150 */
  volume: number;
}
/** 決定一首歌的全部設定（收藏的歌也是這一份） */
export interface Recipe {
  kind: Kind;
  mood: MoodId;
  jingle: JingleId;
  seed: number;
  /** 只換旋律時加一 */
  tune: number;
  /** 0＝照氣氛 */
  bpm: number;
  /** -1＝照編號 */
  key: number;
  seconds: number;
  /** 短曲指定的長度；0＝自然的長度 */
  short: number;
  end: EndMode;
  intro: boolean;
  parts: Record<Part, PartSetting>;
  often: number;
  /** 殘響的百分比 */
  reverb: number;
}
export interface Kept {
  id: string;
  name: string;
  recipe: Recipe;
}
export interface BgmDoc extends Recipe {
  title: string;
  kept: Kept[];
}
export const MAX_KEPT = 40;
export const SEEDS = 99999;
export const BPM_RANGE = [40, 200] as const;

const part = (): PartSetting => ({ voice: '', state: 'auto', volume: 100 });
export const freshParts = (): Record<Part, PartSetting> =>
  Object.fromEntries(PARTS.map((p) => [p, part()])) as Record<Part, PartSetting>;
const recipe = (): Recipe => ({
  kind: 'bgm',
  mood: 'mystery',
  jingle: 'discover',
  seed: 1204,
  tune: 0,
  bpm: 0,
  key: -1,
  seconds: 60,
  short: 0,
  end: 'loop',
  intro: false,
  parts: freshParts(),
  often: 1,
  reverb: 100,
});
export const initial = (): BgmDoc => ({ title: '', ...recipe(), kept: [] });

const LISTS: Readonly<Record<Part, readonly string[]>> = {
  melody: voicesFor('melody'),
  chords: voicesFor('chords'),
  pad: voicesFor('pad'),
  bass: voicesFor('bass'),
  drums: KIT_IDS,
  accent: ACCENT_IDS,
};
export const choicesOf = (p: Part): readonly string[] => LISTS[p];
function readRecipe(raw: unknown): Recipe {
  const r = asRecord(raw);
  const d = recipe();
  const parts = asRecord(r.parts);
  return {
    kind: asOneOf(r.kind, KINDS, d.kind),
    mood: asOneOf(r.mood, MOOD_IDS, d.mood),
    jingle: asOneOf(r.jingle, JINGLE_IDS, d.jingle),
    seed: asInt(r.seed, d.seed, 1, SEEDS),
    tune: asInt(r.tune, 0, 0, 999),
    bpm: r.bpm === 0 ? 0 : asInt(r.bpm, 0, ...BPM_RANGE),
    key: asInt(r.key, -1, -1, 11),
    seconds: asInt(r.seconds, d.seconds, 10, 300),
    short: r.short === 0 ? 0 : asNumber(r.short, 0, 1.5, 15),
    end: asOneOf(r.end, ENDS, d.end),
    intro: asBool(r.intro, d.intro),
    parts: Object.fromEntries(
      PARTS.map((p) => {
        const x = asRecord(parts[p]);
        return [
          p,
          {
            voice: asOneOf(x.voice, ['', ...LISTS[p]], ''),
            state: asOneOf(x.state, STATES, 'auto'),
            volume: asInt(x.volume, 100, 0, 150),
          },
        ];
      }),
    ) as Record<Part, PartSetting>,
    often: asInt(r.often, 1, 0, 2),
    reverb: asInt(r.reverb, 100, 0, 200),
  };
}
export function normalize(raw: unknown): BgmDoc {
  const r = asRecord(raw);
  const seen = new Set<string>();
  return {
    title: asText(r.title, '', 60),
    ...readRecipe(r),
    kept: asArray(r.kept)
      .slice(0, MAX_KEPT)
      .map((x, i) => {
        const k = asRecord(x);
        let id = asText(k.id, `k${i}`, 40) || `k${i}`;
        while (seen.has(id)) id += '-';
        seen.add(id);
        return { id, name: asText(k.name, `第 ${i + 1} 首`, 60), recipe: readRecipe(k.recipe) };
      }),
  };
}
export const tool = createDocTool<BgmDoc>({ id: 'bgm-maker', initial, normalize });
export const recipeOf = ({ title: _t, kept: _k, ...r }: BgmDoc): Recipe => r;

export const bandOf = (r: Recipe): Band =>
  r.kind === 'bgm' ? moodOf(r.mood).band : jingleOf(r.jingle).band;
export const voiceIn = (r: Recipe, p: Pitched): VoiceId =>
  (VOICE_IDS as readonly string[]).includes(r.parts[p].voice)
    ? (r.parts[p].voice as VoiceId)
    : bandOf(r)[p];
export const kitIn = (r: Recipe): KitId => (r.parts.drums.voice as KitId | '') || bandOf(r).drums;
export const isOn = (r: Recipe, p: Part): boolean =>
  r.parts[p].state === 'auto' ? !bandOf(r).off?.includes(p) : r.parts[p].state === 'on';
export const bpmOf = (r: Recipe): number =>
  r.bpm || (r.kind === 'bgm' ? moodOf(r.mood).bpm : jingleOf(r.jingle).bpm);

export function songOf(r: Recipe): Song {
  const base = {
    seed: r.seed,
    tune: r.tune,
    bpm: bpmOf(r),
    key: r.key < 0 ? null : r.key,
    accent: (r.parts.accent.voice || 'auto') as AccentId | 'auto',
  };
  return r.kind === 'bgm'
    ? composeBgm({
        ...base,
        mood: r.mood,
        seconds: r.seconds,
        end: r.end,
        intro: r.intro,
        chords: voiceIn(r, 'chords'),
        often: r.often,
      })
    : composeJingle({ ...base, jingle: r.jingle, seconds: r.short });
}
export const mixOf = (r: Recipe): Mix => ({
  voices: {
    melody: voiceIn(r, 'melody'),
    chords: voiceIn(r, 'chords'),
    pad: voiceIn(r, 'pad'),
    bass: voiceIn(r, 'bass'),
  },
  kit: kitIn(r),
  volume: Object.fromEntries(
    PARTS.map((p) => [p, isOn(r, p) ? r.parts[p].volume / 100 : 0]),
  ) as Record<Part, number>,
  reverb: r.reverb / 100,
  seed: r.seed,
});
/** 曲子的編號：同樣的設定加上同一個編號，永遠是同一首 */
export const numberOf = (r: Recipe): string => (r.tune ? `${r.seed}-${r.tune}` : `${r.seed}`);
export function readNumber(text: string): { seed: number; tune: number } | null {
  const m = /^\s*(\d{1,5})(?:\s*-\s*(\d{1,3}))?\s*$/.exec(text);
  const seed = Number(m?.[1]);
  return m && seed >= 1 ? { seed, tune: Number(m[2] ?? 0) } : null;
}
export function applyBand(r: Recipe, id: BandId | 'auto'): void {
  for (const p of ['melody', 'chords', 'pad', 'bass', 'drums'] as const)
    r.parts[p].voice = id === 'auto' ? '' : BANDS[id][p];
}
export const bandNow = (r: Recipe): BandId | 'auto' | 'custom' => {
  const keys = ['melody', 'chords', 'pad', 'bass', 'drums'] as const;
  if (keys.every((p) => !r.parts[p].voice)) return 'auto';
  return BAND_IDS.find((id) => keys.every((p) => r.parts[p].voice === BANDS[id][p])) ?? 'custom';
};
