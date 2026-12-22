import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const TOOL_ID = 'log-stats';
export const OUTCOMES = ['critical', 'extreme', 'hard', 'success', 'failure', 'fumble'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const SORTS = ['count', 'rate', 'luck', 'fumble'] as const;
export type SortBy = (typeof SORTS)[number];
export const MAX_ROLLS = 5000;

export interface Roll {
  speaker: string;
  /** 技能或這次擲骰的名稱（沒有時空字串） */
  skill: string;
  /** 單獨一顆骰子的面數（1D100 → 100）；好幾顆時 0 */
  sides: number;
  /** 目標值（沒有時 null） */
  target: number | null;
  /** 最後的結果 */
  value: number;
  /** 單獨一顆骰子骰出的面（好幾顆時 null） */
  natural: number | null;
  /** 獎勵骰（正）、懲罰骰（負） */
  bonus: number;
  outcome: Outcome | null;
}
export interface Person {
  /** 日誌裡的名字 */
  from: string;
  /** 顯示成 */
  name: string;
  show: boolean;
  color: string;
}
export interface StatsDoc {
  title: string;
  source: string;
  rolls: Roll[];
  people: Person[];
  sort: SortBy;
  /** 成長檢定的規則：CoC 7 版用過獎勵骰的那次不算 */
  noBonus: boolean;
}
export const initialDoc = (): StatsDoc => ({
  title: '',
  source: '',
  rolls: [],
  people: [],
  sort: 'count',
  noBonus: true,
});
const numberOr = <T>(v: unknown, f: T): number | T =>
  typeof v === 'number' && Number.isFinite(v) ? v : f;
export function normalize(raw: unknown): StatsDoc {
  const d = asRecord(raw);
  return {
    title: asText(d.title, '', 40),
    source: asText(d.source, '', 80),
    rolls: asArray(d.rolls)
      .slice(0, MAX_ROLLS)
      .map((v): Roll => {
        const r = asRecord(v);
        return {
          speaker: asText(r.speaker, '', 60),
          skill: asText(r.skill, '', 40),
          sides: asInt(r.sides, 0, 0, 100000),
          target: numberOr(r.target, null),
          value: numberOr(r.value, 0),
          natural: numberOr(r.natural, null),
          bonus: asInt(r.bonus, 0, -2, 2),
          outcome: (OUTCOMES as readonly unknown[]).includes(r.outcome)
            ? (r.outcome as Outcome)
            : null,
        };
      }),
    people: asArray(d.people)
      .slice(0, 200)
      .map((v): Person => {
        const p = asRecord(v);
        const from = asText(p.from, '', 60);
        return {
          from,
          name: asText(p.name, from, 24),
          show: asBool(p.show, true),
          color: asHex(p.color, '#666666'),
        };
      }),
    sort: asOneOf(d.sort, SORTS, 'count'),
    noBonus: asBool(d.noBonus, true),
  };
}
export const tool = createDocTool<StatsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
