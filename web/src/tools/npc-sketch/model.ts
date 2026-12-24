import { withPolish } from '@/core/polish';
import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom, type Random } from '@/core/timeline/random';
import { AGES, HABITS, ITEMS, JOBS, LINES, LOOKS, NAMES, SECRETS, VOICES, WANTS } from './tables';

export const TOOL_ID = 'npc-sketch';
export const ERAS = ['modern', 'twenties', 'fantasy', 'scifi'] as const;
export type Era = (typeof ERAS)[number];
export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];
export const FIELDS = [
  'name',
  'age',
  'job',
  'look',
  'voice',
  'habit',
  'want',
  'secret',
  'item',
  'line',
] as const;
export type FieldId = (typeof FIELDS)[number];
export const MAX_KEPT = 30;
export interface Npc extends Record<FieldId, string> {
  era: Era;
  gender: Gender;
  /** 長相用 */
  seed: number;
}
export interface SketchDoc {
  era: Era;
  gender: Gender | 'any';
  now: Npc;
  locks: FieldId[];
  /** 留下來的 */
  kept: Npc[];
  /** 圖上要不要寫想要什麼、瞞著什麼（給玩家看的不寫） */
  secrets: boolean;
  /** 第幾次抽 */
  rolls: number;
}
const fullName = (era: Era, gender: Gender, r: Random): string => {
  const t = NAMES[era];
  const [family, given] = [r.pick(t.family), r.pick(t[gender])];
  return t.style === 'cn'
    ? `${family}${given}`
    : t.style === 'west'
      ? `${given}・${family}`
      : `${given}${family}`;
};
/** 抽一個欄位 */
export function rollField(f: FieldId, era: Era, gender: Gender, r: Random): string {
  switch (f) {
    case 'name':
      return fullName(era, gender, r);
    case 'age':
      return `${gender === 'male' ? '男' : '女'}，${r.pick(AGES)}`;
    case 'job':
      return r.pick(JOBS[era]);
    case 'look':
      return r.pick(LOOKS);
    case 'voice':
      return r.pick(VOICES);
    case 'habit':
      return r.pick(HABITS);
    case 'want':
      return r.pick(WANTS);
    case 'secret':
      return r.pick(SECRETS);
    case 'item':
      return r.pick(ITEMS[era]);
    case 'line':
      return r.pick(LINES);
  }
}
export function rollNpc(
  era: Era,
  choice: Gender | 'any',
  seed: string | number,
  keep?: { npc: Npc; locks: readonly FieldId[] },
): Npc {
  const r = createRandom(`npc-${seed}`);
  const locked = (f: FieldId) => !!keep?.locks.includes(f);
  /* 名字或年紀留著時，性別也要留著才對得起來 */
  const gender =
    keep && (locked('name') || locked('age'))
      ? keep.npc.gender
      : choice === 'any'
        ? r.pick(GENDERS)
        : choice;
  const out = { era, gender, seed: r.int(1, 99999) } as Npc;
  for (const f of FIELDS) {
    const v = rollField(f, era, gender, r);
    out[f] = keep && locked(f) ? keep.npc[f] : v;
  }
  return out;
}
export const initialDoc = (): SketchDoc => ({
  era: 'modern',
  gender: 'any',
  now: rollNpc('modern', 'any', 'first'),
  locks: [],
  kept: [],
  secrets: true,
  rolls: 1,
});
function asNpc(raw: unknown): Npc {
  const n = asRecord(raw);
  const f = rollNpc('modern', 'any', 'first');
  const out = {
    era: asOneOf(n.era, ERAS, 'modern'),
    gender: asOneOf(n.gender, GENDERS, 'female'),
    seed: asInt(n.seed, 1, 1, 99999),
  } as Npc;
  for (const k of FIELDS) out[k] = asText(n[k], f[k], 80);
  return out;
}
export function normalize(raw: unknown): SketchDoc {
  const d = asRecord(raw);
  return {
    era: asOneOf(d.era, ERAS, 'modern'),
    gender: asOneOf(d.gender, ['any', ...GENDERS] as const, 'any'),
    now: asNpc(d.now),
    locks: FIELDS.filter((f) => asArray(d.locks).includes(f)),
    kept: asArray(d.kept).slice(0, MAX_KEPT).map(asNpc),
    secrets: d.secrets !== false,
    rolls: asInt(d.rolls, 1, 1, 1e9),
  };
}
export const tool = createDocTool(
  withPolish<SketchDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
/** 下一次抽用的種子（同一份存檔每次不一樣） */
export const nextSeed = (d: SketchDoc): string => {
  d.rolls += 1;
  return `${d.rolls}-${Math.floor(Math.random() * 1e9)}`;
};
