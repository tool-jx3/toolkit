import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asArray,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { createRandom } from '@/core/timeline/random';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { type PullSpec, pullOne } from './rules';

export const TOOL_ID = 'gacha-pull';
export const assets = createAssetStore(TOOL_ID);
export const LOOKS = ['gate', 'tunnel', 'comet'] as const;
export type Look = (typeof LOOKS)[number];
export const TIERS = ['0', '1', '2', '3'] as const;
export type Tier = (typeof TIERS)[number];
export const COUNTS = ['1', '10'] as const;
export const MAX_ITEMS = 40;
export interface Prize {
  id: string;
  name: string;
  tier: Tier;
  /** 在同一級裡的比重 */
  weight: number;
  note: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
}
export interface TierSet {
  name: string;
  rate: number;
  color: string;
}
export interface GachaDoc {
  title: string;
  intro: string;
  look: Look;
  tiers: TierSet[];
  prizes: Prize[];
  /** 大保底：幾抽之內一定有第幾級以上（0＝沒有） */
  pity: number;
  pityTier: Tier;
  /** 小保底 */
  floor: number;
  floorTier: Tier;
  count: (typeof COUNTS)[number];
  seed: number;
  /** 玩家最多抽幾次（0＝不限） */
  tickets: number;
  /** 想抽到誰 */
  target: string;
  pace: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newPrize = (): Prize => ({
  id: uid(),
  name: '新的獎項',
  tier: '0',
  weight: 1,
  note: '',
  emblem: 'star5',
  image: null,
});
const START: [string, Tier, string, EmblemId, number?][] = [
  ['生鏽的撬棍', '0', '打得開門，也打得開別的東西。', 'hammer'],
  ['便利商店的飯糰', '0', '保存期限是昨天。', 'wheat'],
  ['半包繃帶', '0', '止得住血，止不住痛。', 'crossPattee'],
  ['沒有電的手電筒', '0', '拿著比較安心。', 'candle'],
  ['值夜班的保全', '1', '今天是他最後一天上班。', 'eye'],
  ['會說謊的羅盤', '1', '指著你不想去的方向。', 'star8'],
  ['借來的西裝', '1', '口袋裡有前一個人的車票。', 'lozenge'],
  ['退休的渡鴉信差', '2', '只送壞消息。', 'raven'],
  ['停在十三點的懷錶', '2', '每天有一分鐘不算數。', 'hourglass'],
  ['無名劍客', '3', '他的劍記得每一個名字。', 'swords'],
  ['月台上的女王', '3', '末班車為她晚開三分鐘。', 'crown', 2],
];
export const initialDoc = (): GachaDoc => ({
  title: '深夜販賣機',
  intro: '投幣孔裡有光。機器問你想要什麼，但是沒有要聽你回答的意思。',
  look: 'gate',
  tiers: [
    { name: '普通', rate: 80, color: '#8f98a3' },
    { name: '稀有', rate: 15, color: '#4f9bd9' },
    { name: '史詩', rate: 4, color: '#b06be0' },
    { name: '傳說', rate: 1, color: '#f0b429' },
  ],
  prizes: START.map(([name, tier, note, emblem, weight = 1], i) => ({
    id: `g${i + 1}`,
    name,
    tier,
    weight,
    note,
    emblem,
    image: null,
  })),
  pity: 80,
  pityTier: '3',
  floor: 10,
  floorTier: '1',
  count: '10',
  seed: 980,
  tickets: 0,
  target: 'g11',
  pace: 1,
});
export function normalize(raw: unknown): GachaDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const tiers = asArray(d.tiers);
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    look: asOneOf(d.look, LOOKS, f.look),
    tiers: f.tiers.map((t, i) => {
      const v = asRecord(tiers[i]);
      return {
        name: asText(v.name, t.name, 8),
        rate: asNumber(v.rate, t.rate, 0, 100),
        color: asHex(v.color, t.color),
      };
    }),
    prizes: Array.isArray(d.prizes)
      ? asArray(d.prizes)
          .slice(0, MAX_ITEMS)
          .map((v): Prize => {
            const p = asRecord(v);
            return {
              id: idOf(p.id),
              name: asText(p.name, '', 24),
              tier: asOneOf(p.tier, TIERS, '0'),
              weight: asNumber(p.weight, 1, 0, 100),
              note: asText(p.note, '', 80),
              emblem: asOneOf(p.emblem, EMBLEM_IDS, 'star5'),
              image: asImageRef(p.image),
            };
          })
      : f.prizes,
    pity: asInt(d.pity, f.pity, 0, 300),
    pityTier: asOneOf(d.pityTier, TIERS, f.pityTier),
    floor: asInt(d.floor, f.floor, 0, 30),
    floorTier: asOneOf(d.floorTier, TIERS, f.floorTier),
    count: asOneOf(d.count, COUNTS, f.count),
    seed: asInt(d.seed, f.seed, 1, 99999),
    tickets: asInt(d.tickets, f.tickets, 0, 999),
    target: asText(d.target, f.target, 40),
    pace: asNumber(d.pace, f.pace, 0.5, 2),
  };
}
export const tool = createDocTool(
  withPolish<GachaDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: GachaDoc) => d.prizes.map((p) => p.image?.id);
export const specOf = (
  d: Pick<GachaDoc, 'tiers' | 'prizes' | 'pity' | 'pityTier' | 'floor' | 'floorTier'>,
): PullSpec => ({
  rates: d.tiers.map((t) => t.rate),
  items: d.prizes.map((p) => ({ tier: Number(p.tier), weight: p.weight })),
  guards: [
    { every: d.pity, tier: Number(d.pityTier) },
    { every: d.floor, tier: Number(d.floorTier) },
  ],
});
/** 照號碼抽這一次；抽不出東西時是空的 */
export function pullsOf(d: GachaDoc): Prize[] {
  const r = createRandom(`gacha-${d.seed}`);
  const spec = specOf(d);
  const misses = [0, 0];
  return Array.from({ length: Number(d.count) }, () => pullOne(spec, misses, r.next)).flatMap(
    (i) => d.prizes[i] ?? [],
  );
}
