import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { LEVELS, type Lock, makeLock } from './rules';

export const TOOL_ID = 'lockpick';
export const OUTCOMES = ['critical', 'extreme', 'hard', 'regular', 'fail', 'fumble'] as const;
export type Outcome = (typeof OUTCOMES)[number];
/** 擲骰結果讓難度加減幾級；null＝直接打開 */
export const SHIFT: Record<Outcome, number | null> = {
  critical: null,
  extreme: -2,
  hard: -1,
  regular: 0,
  fail: 1,
  fumble: 2,
};
export const AUTO = -1;
export interface LockDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  /** 1～5 */
  level: number;
  /** 先問擲骰結果 */
  ask: boolean;
  /** 秒，0＝不限時 */
  time: number;
  /** 插錯幾次就失敗，0＝不限 */
  tries: number;
  /** 轉到對的角度時變色 */
  hint: boolean;
  metal: 'brass' | 'iron' | 'rust';
  accent: string;
  seed: number;
}
export const METALS = ['brass', 'iron', 'rust'] as const;
export const initialDoc = (): LockDoc => ({
  title: '地下室的鐵門',
  intro: '鎖孔裡積滿了灰，但鎖心還能轉。你把工具攤在地上。',
  opening: 'door',
  win: '喀。最後一道卡榫鬆開，門往裡面滑開了一條縫。',
  lose: '鎖針斷在裡面，樓上傳來腳步聲。',
  level: 2,
  ask: false,
  time: 0,
  tries: 0,
  hint: true,
  metal: 'brass',
  accent: '#e0a93a',
  seed: 1,
});
export function normalize(raw: unknown): LockDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    level: asInt(d.level, f.level, 1, LEVELS.length),
    ask: asBool(d.ask, f.ask),
    time: asInt(d.time, f.time, 0, 1800),
    tries: asInt(d.tries, f.tries, 0, 20),
    hint: asBool(d.hint, f.hint),
    metal: asOneOf(d.metal, METALS, f.metal),
    accent: asHex(d.accent, f.accent),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<LockDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 這個結果會拿到第幾級的鎖（1～5；AUTO＝直接打開） */
export const levelFor = (level: number, o: Outcome): number => {
  const s = SHIFT[o];
  return s === null ? AUTO : Math.min(LEVELS.length, Math.max(1, level + s));
};
export interface Built {
  level: number;
  lock: Lock;
}
/** 玩家可能拿到的每一把鎖，簡單的在前面 */
export function build(d: Pick<LockDoc, 'ask' | 'level' | 'seed'>): Built[] {
  const levels = d.ask ? OUTCOMES.map((o) => levelFor(d.level, o)) : [d.level];
  return [...new Set(levels)]
    .filter((l) => l !== AUTO)
    .sort((a, b) => a - b)
    .map((level) => ({ level, lock: makeLock(String(d.seed), level - 1) }));
}
