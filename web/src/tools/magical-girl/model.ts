import { withPolish } from '@/core/polish';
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
import { createRandom, type Random } from '@/core/timeline/random';
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import {
  DRESS_PICKS,
  DRESSES,
  type DressPick,
  HAIRS,
  type HairId,
  WEAPONS,
  type WeaponId,
} from '@/core/vector/heroine';
import {
  BONDS,
  CALLS,
  CHARM_WORDS,
  CODENAMES,
  COLORS,
  HAIR_COLORS,
  ITEMS,
  MOVES,
  NAMES,
  PRICES,
  TRAITS,
  WISHES,
} from './tables';

export const TOOL_ID = 'magical-girl';
export const TONES = ['bright', 'daily', 'dark'] as const;
export type Tone = (typeof TONES)[number];
export const FIELDS = [
  'name',
  'title',
  'trait',
  'magic',
  'item',
  'call',
  'move',
  'wish',
  'price',
] as const;
export type FieldId = (typeof FIELDS)[number];
/** look：髮型、顏色、象徵、武器一起留 */
export type LockId = FieldId | 'look';
export const LOCKS: readonly LockId[] = [...FIELDS, 'look'];
export const MAX_TEAM = 7;
export interface Girl extends Record<FieldId, string> {
  hair: HairId;
  hairColor: string;
  dress: DressPick;
  main: string;
  sub: string;
  charm: CharmId;
  weapon: WeaponId;
}
export interface GirlDoc {
  tone: Tone;
  /** 抽一整隊時幾個人 */
  size: number;
  team: Girl[];
  /** 正在看第幾位 */
  pick: number;
  locks: LockId[];
  /** 第 i 位對下一位的關係 */
  bonds: string[];
  /** 圖上要不要寫願望與代價 */
  secrets: boolean;
  rolls: number;
}
const word = (g: Pick<Girl, 'charm'>, r: Random) => r.pick(CHARM_WORDS[g.charm].words);
export function rollField(
  f: FieldId,
  g: Pick<Girl, 'charm' | 'weapon'>,
  tone: Tone,
  r: Random,
): string {
  switch (f) {
    case 'name': {
      const set = r.pick(NAMES);
      return `${r.pick(set.family)}${r.pick(set.given)}`;
    }
    case 'title':
      return `${word(g, r)}的${r.pick(CODENAMES)}`;
    case 'trait':
      return r.pick(TRAITS);
    case 'magic':
      return r.pick(CHARM_WORDS[g.charm].magic);
    case 'item':
      return r.pick(ITEMS);
    case 'call':
      return r.pick(CALLS[tone]).replaceAll('{w}', word(g, r));
    case 'move':
      return `${word(g, r)}・${r.pick(MOVES[g.weapon])}`;
    case 'wish':
      return r.pick(WISHES[tone]);
    case 'price':
      return r.pick(PRICES[tone]);
  }
}
/** 從清單挑一個沒人用過的；都用過了就隨便挑 */
const fresh = <T>(list: readonly T[], used: readonly T[], r: Random): T => {
  const left = list.filter((v) => !used.includes(v));
  return r.pick(left.length ? left : list);
};
/** 名字看後兩個字、稱號看「的」後面，免得同隊有兩個莉莉 */
const sameish = (f: FieldId, a: string, b: string): boolean =>
  f === 'name'
    ? a.slice(-2) === b.slice(-2)
    : f === 'title'
      ? a.split('的').at(-1) === b.split('的').at(-1)
      : a === b;
/** others：同隊其他人（顏色、象徵、武器、文字盡量不重複） */
export function rollGirl(
  tone: Tone,
  seed: string | number,
  others: readonly Girl[] = [],
  keep?: { girl: Girl; locks: readonly LockId[] },
): Girl {
  const r = createRandom(`girl-${seed}`);
  const locked = (f: LockId) => !!keep?.locks.includes(f);
  const color = fresh(
    COLORS,
    COLORS.filter((c) => others.some((o) => o.main === c.main)),
    r,
  );
  const look = {
    hair: fresh(
      HAIRS,
      others.map((o) => o.hair),
      r,
    ),
    hairColor: fresh(
      HAIR_COLORS as readonly string[],
      others.map((o) => o.hairColor),
      r,
    ),
    main: color.main,
    sub: color.sub,
    charm: fresh(
      CHARM_IDS,
      others.map((o) => o.charm),
      r,
    ),
    weapon: fresh(
      WEAPONS,
      others.map((o) => o.weapon),
      r,
    ),
    /* 用自己的亂數：同一個種子抽到的其他項目不變 */
    dress: fresh(
      DRESSES as readonly DressPick[],
      others.map((o) => o.dress),
      createRandom(`dress-${seed}`),
    ),
  };
  const g = { ...(keep && locked('look') ? lookOf(keep.girl) : look) } as Girl;
  for (const f of FIELDS) {
    let v = rollField(f, g, tone, r);
    for (let i = 0; i < 12 && others.some((o) => sameish(f, o[f], v)); i++)
      v = rollField(f, g, tone, r);
    g[f] = keep && locked(f) ? keep.girl[f] : v;
  }
  return g;
}
const lookOf = (g: Girl) => ({
  hair: g.hair,
  hairColor: g.hairColor,
  dress: g.dress,
  main: g.main,
  sub: g.sub,
  charm: g.charm,
  weapon: g.weapon,
});
export function rollBonds(n: number, seed: string | number): string[] {
  const r = createRandom(`bond-${seed}`);
  const out: string[] = [];
  for (let i = 0; i < bondCount(n); i++) out.push(fresh(BONDS as readonly string[], out, r));
  return out;
}
/** 兩個人一條，三個人以上圍成一圈 */
export const bondCount = (n: number): number => (n < 2 ? 0 : n === 2 ? 1 : n);
export function rollTeam(
  tone: Tone,
  size: number,
  seed: string | number,
): Pick<GirlDoc, 'team' | 'bonds'> {
  const team: Girl[] = [];
  for (let i = 0; i < size; i++) team.push(rollGirl(tone, `${seed}-${i}`, team));
  return { team, bonds: rollBonds(size, seed) };
}
/** 人數變了，關係補齊或截掉 */
export function fitBonds(d: GirlDoc, seed: string | number): void {
  const n = bondCount(d.team.length);
  const more = rollBonds(d.team.length, seed);
  d.bonds = Array.from({ length: n }, (_, i) => d.bonds[i] ?? more[i]!);
  d.pick = Math.min(d.pick, d.team.length - 1);
}
export const initialDoc = (): GirlDoc => ({
  tone: 'bright',
  size: 5,
  ...rollTeam('bright', 5, 'first'),
  pick: 0,
  locks: [],
  secrets: true,
  rolls: 1,
});
function asGirl(raw: unknown): Girl {
  const g = asRecord(raw);
  const f = initialDoc().team[0]!;
  const out = {
    hair: asOneOf(g.hair, HAIRS, f.hair),
    hairColor: asHex(g.hairColor, f.hairColor),
    dress: asOneOf(g.dress, DRESS_PICKS, 'auto'),
    main: asHex(g.main, f.main),
    sub: asHex(g.sub, f.sub),
    charm: asOneOf(g.charm, CHARM_IDS, f.charm),
    weapon: asOneOf(g.weapon, WEAPONS, f.weapon),
  } as Girl;
  for (const k of FIELDS) out[k] = asText(g[k], f[k], 60);
  return out;
}
export function normalize(raw: unknown): GirlDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const list = asArray(d.team).slice(0, MAX_TEAM).map(asGirl);
  const team = list.length ? list : f.team;
  const bonds = asArray(d.bonds);
  return {
    tone: asOneOf(d.tone, TONES, f.tone),
    size: asInt(d.size, f.size, 1, MAX_TEAM),
    team,
    pick: asInt(d.pick, 0, 0, team.length - 1),
    locks: LOCKS.filter((l) => asArray(d.locks).includes(l)),
    bonds: Array.from({ length: bondCount(team.length) }, (_, i) =>
      asText(bonds[i], BONDS[i]!, 60),
    ),
    secrets: asBool(d.secrets, f.secrets),
    rolls: asInt(d.rolls, 1, 1, 1e9),
  };
}
export const tool = createDocTool(
  withPolish<GirlDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
/** 下一次抽用的種子（同一份存檔每次不一樣） */
export const nextSeed = (d: GirlDoc): string => {
  d.rolls += 1;
  return `${d.rolls}-${Math.floor(Math.random() * 1e9)}`;
};
