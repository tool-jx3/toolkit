import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { type MyCharacter, statOf } from '@/core/characters';
import { withPolish } from '@/core/polish';
import { asArray, asBool, asHex, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { colorAt } from './read';
import { KEYS, type Key, type Person, SORT_KEYS, type SortKey, type Values } from './stats';

export const TOOL_ID = 'pc-roster';
export const assets = createAssetStore(TOOL_ID);
export const MAX_PEOPLE = 80;
export const BODIES = ['coat', 'suit', 'skirt', 'hood'] as const;
export type Body = (typeof BODIES)[number];
export interface Pc extends Person {
  image: AssetImageRef | null;
  body: Body;
}
export const UNITS = ['raw', '7', '6'] as const;
export type Unit = (typeof UNITS)[number];
export interface RosterDoc {
  title: string;
  people: Pc[];
  sort: SortKey | 'none';
  down: boolean;
  unit: Unit;
  /** 表上要有哪些欄位 */
  cols: SortKey[];
  /** 排行與雷達看哪一項、哪幾個人 */
  rank: SortKey;
  picked: string[];
  accent: string;
  dark: boolean;
  jobs: boolean;
}
const pc = (
  id: string,
  name: string,
  job: string,
  age: number,
  height: number,
  body: Body,
  list: readonly number[],
): Pc => ({
  id,
  name,
  job,
  age,
  height,
  edition: list[0]! <= 25 ? '6' : '7',
  color: colorAt(Number(id.slice(1)) - 1),
  values: Object.fromEntries(KEYS.map((k, i) => [k, list[i]!])) as Values,
  image: null,
  body,
});
export const blankPc = (): Pc => ({
  id: crypto.randomUUID(),
  name: '新的角色',
  job: '',
  age: null,
  height: null,
  edition: '7',
  color: '#6b7280',
  values: {},
  image: null,
  body: 'coat',
});
/** 「我的角色」→ 名冊的一位 */
export const pcFrom = (c: MyCharacter, image: AssetImageRef | null): Pc => ({
  ...blankPc(),
  name: c.name.slice(0, 40),
  job: c.job.slice(0, 20),
  age: c.age,
  height: c.height,
  color: c.color || '#6b7280',
  values: Object.fromEntries(
    KEYS.flatMap((k) => {
      const n = statOf(c, k);
      return n === null ? [] : [[k, n]];
    }),
  ),
  /* 六版的能力值是 3～18，七版是 15～90 */
  edition: (statOf(c, 'STR') ?? 50) <= 21 && (statOf(c, 'POW') ?? 50) <= 21 ? '6' : '7',
  image,
});
export const initialDoc = (): RosterDoc => ({
  title: '我的探索者',
  people: [
    pc('p1', '霧原澪', '記者', 27, 163, 'suit', [45, 55, 70, 65, 60, 50, 75, 80, 55, 10, 14, 62]),
    pc(
      'p2',
      '鹿島健人',
      '消防員',
      34,
      186,
      'coat',
      [80, 75, 45, 60, 55, 80, 50, 55, 40, 15, 9, 45],
    ),
    pc(
      'p3',
      '白石小春',
      '高中生',
      17,
      151,
      'skirt',
      [35, 50, 60, 75, 70, 40, 60, 45, 70, 9, 12, 60],
    ),
    pc('p4', '周明修', '古董商', 58, 171, 'suit', [40, 45, 65, 35, 50, 60, 85, 90, 35, 10, 13, 38]),
    pc(
      'p5',
      '艾琳・摩根',
      '醫師',
      41,
      174,
      'coat',
      [50, 60, 55, 55, 65, 55, 80, 95, 50, 11, 11, 51],
    ),
    pc('p6', '阿七', '跑腿的', 22, 168, 'hood', [60, 65, 35, 90, 45, 55, 55, 40, 25, 12, 7, 29]),
  ],
  sort: 'none',
  down: true,
  unit: '7',
  cols: [...KEYS, 'height'],
  rank: 'DEX',
  picked: ['p1', 'p2', 'p6'],
  accent: '#b8432f',
  dark: false,
  jobs: true,
});
const opt = (v: unknown, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : null;
const sortKeys = (v: unknown, f: SortKey[]): SortKey[] =>
  Array.isArray(v) ? SORT_KEYS.filter((k) => v.includes(k)) : f;
export function normalize(raw: unknown): RosterDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const people = Array.isArray(d.people)
    ? d.people.slice(0, MAX_PEOPLE).map((v, i): Pc => {
        const p = asRecord(v);
        const vals = asRecord(p.values);
        const values: Values = {};
        for (const k of KEYS) {
          const n = opt(vals[k], 9999);
          if (n !== null) values[k as Key] = n;
        }
        return {
          id: asText(p.id, `p${i}`, 60) || `p${i}`,
          name: asText(p.name, '', 40),
          job: asText(p.job, '', 20),
          age: opt(p.age, 99999),
          height: opt(p.height, 9999),
          edition: asOneOf(p.edition, ['6', '7'] as const, '7'),
          color: asHex(p.color, colorAt(i)),
          values,
          image: asImageRef(p.image),
          body: asOneOf(p.body, BODIES, 'coat'),
        };
      })
    : f.people;
  return {
    title: asText(d.title, f.title, 40),
    people,
    sort: asOneOf(d.sort, ['none', ...SORT_KEYS] as const, f.sort),
    down: asBool(d.down, f.down),
    unit: asOneOf(d.unit, UNITS, f.unit),
    cols: sortKeys(d.cols, f.cols),
    rank: asOneOf(d.rank, SORT_KEYS, f.rank),
    picked: Array.isArray(d.picked)
      ? asArray(d.picked)
          .filter((v): v is string => typeof v === 'string')
          .slice(0, 4)
      : f.picked,
    accent: asHex(d.accent, f.accent),
    dark: asBool(d.dark, f.dark),
    jobs: asBool(d.jobs, f.jobs),
  };
}
export const tool = createDocTool(
  withPolish<RosterDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: RosterDoc) => d.people.map((p) => p.image?.id);
