import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { LEVEL_IDS, type LevelId, MAX_PEOPLE, MIN_PEOPLE, MODES, type Mode } from './rules';

export const TOOL_ID = 'truth-puzzle';
export const LOOKS = ['file', 'tavern', 'dark'] as const;
export type Look = (typeof LOOKS)[number];
export interface TruthDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  mode: Mode;
  level: LevelId;
  names: string[];
  lies: number;
  /** 可以答錯幾次；0＝不限 */
  tries: number;
  look: Look;
  seed: number;
}
export const initialDoc = (): TruthDoc => ({
  title: '五個人的證詞',
  intro: '管家倒在書房裡，窗戶從裡面鎖著。昨晚留在宅子裡的五個人，各說了一句話。',
  opening: 'study',
  win: '那個人慢慢放下手裡的茶杯，不再說話。',
  lose: '所有人都看著你。真正的那個人，悄悄鬆了一口氣。',
  mode: 'culprit',
  level: 'easy',
  names: ['女主人', '醫師', '園丁', '姪子', '廚娘'],
  lies: 2,
  tries: 2,
  look: 'file',
  seed: 1,
});
export function normalize(raw: unknown): TruthDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const names = Array.isArray(d.names)
    ? asArray(d.names)
        .slice(0, MAX_PEOPLE)
        .map((v) => asText(v, '', 12))
    : f.names;
  while (names.length < MIN_PEOPLE) names.push('');
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    mode: asOneOf(d.mode, MODES, f.mode),
    level: asOneOf(d.level, LEVEL_IDS, f.level),
    names,
    lies: asInt(d.lies, f.lies, 1, MAX_PEOPLE - 1),
    tries: asInt(d.tries, f.tries, 0, 9),
    look: asOneOf(d.look, LOOKS, f.look),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<TruthDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
