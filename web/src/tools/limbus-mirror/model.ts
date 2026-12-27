/** 狀態：查哪一類、各類的篩選、合成計算、我的計畫 */
import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { giftById, KEYWORDS, packById, SINS } from './data';

export const TOOL_ID = 'limbus-mirror';
export const MODES = ['gifts', 'packs', 'events', 'fusion', 'guide', 'plan'] as const;
export type Mode = (typeof MODES)[number];

export const SOURCES = ['all', 'common', 'pack', 'event', 'fusion', 'start', 'wish'] as const;
export type SourceFilter = (typeof SOURCES)[number];
export const DIFFICULTIES = ['N', 'H', 'I', 'X'] as const;
/** 普通、困難、平行疊加、極限平行疊加 */
export type Difficulty = (typeof DIFFICULTIES)[number];
export const FLOORS: Record<Difficulty, number> = { N: 5, H: 5, I: 10, X: 15 };
export const MAX_FLOOR = 15;
export const EVENT_KINDS = ['all', 'common', 'pack', 'boss'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
/** 合成用的材料最多幾個（6 個以上機率與等級都已經到頂） */
export const MAX_MATERIALS = 6;
const MAX_NOTE = 4000;
/** 篩選的「全部」 */
export const ANY = -1;

export interface MirrorDoc {
  mode: Mode;
  gift: { keyword: number; tier: number; sin: number; source: SourceFilter };
  pack: { difficulty: Difficulty | 'all'; floor: number };
  event: { kind: EventKind; sin: number };
  fusion: { keyword: number; tiers: number[]; superShop: boolean };
  plan: {
    difficulty: Difficulty;
    /** 想要的、拿到了的飾品 */
    wish: number[];
    own: number[];
    /** 每一層選的卡包（0＝還沒選） */
    route: number[];
    note: string;
  };
}

export const initialDoc = (): MirrorDoc => ({
  mode: 'gifts',
  gift: { keyword: ANY, tier: 0, sin: ANY, source: 'all' },
  pack: { difficulty: 'all', floor: 0 },
  event: { kind: 'all', sin: ANY },
  fusion: { keyword: ANY, tiers: [3, 3], superShop: false },
  plan: { difficulty: 'H', wish: [], own: [], route: Array(MAX_FLOOR).fill(0), note: '' },
});

const ids = (raw: unknown, known: ReadonlyMap<number, unknown>): number[] => [
  ...new Set(asArray(raw).filter((v): v is number => typeof v === 'number' && known.has(v))),
];

export function normalize(raw: unknown): MirrorDoc {
  const d = asRecord(raw);
  const base = initialDoc();
  const [gift, pack, event, fusion, plan] = [d.gift, d.pack, d.event, d.fusion, d.plan].map((v) =>
    asRecord(v),
  );
  const keyword = (v: unknown) => asInt(v, ANY, ANY, KEYWORDS.length - 1);
  const sin = (v: unknown) => asInt(v, ANY, ANY, SINS.length - 1);
  const tiers = asArray(fusion.tiers)
    .slice(0, MAX_MATERIALS)
    .map((t) => asInt(t, 1, 1, 5));
  const route = asArray(plan.route);
  return {
    mode: asOneOf(d.mode, MODES, base.mode),
    gift: {
      keyword: keyword(gift.keyword),
      tier: asInt(gift.tier, 0, 0, 5),
      sin: sin(gift.sin),
      source: asOneOf(gift.source, SOURCES, 'all'),
    },
    pack: {
      difficulty: asOneOf(pack.difficulty, ['all', ...DIFFICULTIES] as const, 'all'),
      floor: asInt(pack.floor, 0, 0, 5),
    },
    event: { kind: asOneOf(event.kind, EVENT_KINDS, 'all'), sin: sin(event.sin) },
    fusion: {
      keyword: keyword(fusion.keyword),
      tiers: tiers.length ? tiers : base.fusion.tiers,
      superShop: fusion.superShop === true,
    },
    plan: {
      difficulty: asOneOf(plan.difficulty, DIFFICULTIES, 'H'),
      wish: ids(plan.wish, giftById),
      own: ids(plan.own, giftById),
      route: base.plan.route.map((_, i) => {
        const id = asInt(route[i], 0, 0, 99_999);
        return packById.has(id) ? id : 0;
      }),
      note: asText(plan.note, '', MAX_NOTE),
    },
  };
}

export const tool = createDocTool<MirrorDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 有就拿掉，沒有就加上 */
export function toggleGift(list: 'wish' | 'own', id: number): void {
  tool.edit((d) => {
    const at = d.plan[list].indexOf(id);
    if (at >= 0) d.plan[list].splice(at, 1);
    else d.plan[list].push(id);
  });
}
