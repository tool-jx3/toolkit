import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { type Fighter, MAX_COINS, OPS, type Side, type Want } from './rules';

export const TOOL_ID = 'coin-clash';
export const assets = createAssetStore(TOOL_ID);
export const SIDES: readonly Side[] = ['a', 'b'];
export interface Corner extends Fighter {
  name: string;
  skill: string;
  color: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
}
export interface ClashDoc {
  title: string;
  a: Corner;
  b: Corner;
  seed: number;
  want: Want;
  /** 贏家接著打出去的每一下 */
  attack: boolean;
  /** 透明背景 */
  clear: boolean;
  /** 快慢 */
  pace: number;
}
export const initialDoc = (): ClashDoc => ({
  title: '巷戰',
  a: {
    name: '調查員',
    skill: '撬棍橫掃',
    base: 4,
    op: '+',
    coin: 4,
    coins: 3,
    sanity: 10,
    bonus: 0,
    color: '#e0a93a',
    emblem: 'hammer',
    image: null,
  },
  b: {
    name: '巷子裡的東西',
    skill: '撕咬',
    base: 7,
    op: '+',
    coin: 5,
    coins: 2,
    sanity: -15,
    bonus: 0,
    color: '#c43c4a',
    emblem: 'wolf',
    image: null,
  },
  seed: 1,
  want: 'any',
  attack: true,
  clear: false,
  pace: 1,
});
function corner(raw: unknown, f: Corner): Corner {
  const c = asRecord(raw);
  return {
    name: asText(c.name, f.name, 20),
    skill: asText(c.skill, f.skill, 24),
    base: asInt(c.base, f.base, 0, 999),
    op: asOneOf(c.op, OPS, f.op),
    coin: asNumber(c.coin, f.coin, 0, 99),
    coins: asInt(c.coins, f.coins, 1, MAX_COINS),
    sanity: asInt(c.sanity, f.sanity, -45, 45),
    bonus: asInt(c.bonus, f.bonus, -99, 99),
    color: asHex(c.color, f.color),
    emblem: asOneOf(c.emblem, EMBLEM_IDS, f.emblem),
    image: asImageRef(c.image),
  };
}
export function normalize(raw: unknown): ClashDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    a: corner(d.a, f.a),
    b: corner(d.b, f.b),
    seed: asInt(d.seed, f.seed, 1, 99999),
    want: asOneOf(d.want, ['any', 'a', 'b'] as const, f.want),
    attack: asBool(d.attack, f.attack),
    clear: asBool(d.clear, f.clear),
    pace: asNumber(d.pace, f.pace, 0.5, 2),
  };
}
export const tool = createDocTool(
  withPolish<ClashDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: ClashDoc) => [d.a.image?.id, d.b.image?.id];

/** 技能卡產生器存在這個瀏覽器裡的技能（只讀攻擊與防禦） */
export interface CardSkill {
  card: string;
  name: string;
  base: number;
  op: '+' | '-';
  coin: number;
  coins: number;
}
export function readSkillCards(stored: string | null): CardSkill[] {
  let raw: unknown = null;
  try {
    raw = JSON.parse(stored ?? 'null');
  } catch {
    return [];
  }
  return asArray(asRecord(asRecord(asRecord(raw).state).data).cards)
    .slice(0, 60)
    .flatMap((c) => {
      const card = asRecord(c);
      return asArray(card.skills)
        .map(asRecord)
        .filter((s) => s.kind === 'attack' || s.kind === 'defense')
        .map((s): CardSkill => {
          const coin = asInt(s.coinPower, 0, -99, 99);
          return {
            card: asText(card.name, '', 20).split('\n')[0]!.trim(),
            name: asText(s.name, '', 24).trim() || '沒有名字的技能',
            base: asInt(s.basePower, 0, 0, 999),
            op: coin < 0 ? '-' : '+',
            coin: Math.abs(coin),
            coins: asInt(s.coins, 1, 1, MAX_COINS),
          };
        });
    });
}
