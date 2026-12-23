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
import { createRandom, shuffled } from '@/core/vector/kit';
import { KINDS, type Kind, type MapNode, makeMap, number, PICKABLE, tidyWalk } from './rules';

export const TOOL_ID = 'branch-map';
export const LOOKS = ['steel', 'parchment', 'mirror'] as const;
export type Look = (typeof LOOKS)[number];
/** 前面的格子看得到多少 */
export const FOGS = ['all', 'next', 'none'] as const;
export type Fog = (typeof FOGS)[number];
export interface Edit {
  kind: Kind;
  text: string;
}
export interface BranchDoc {
  title: string;
  intro: string;
  layers: number;
  lanes: number;
  paths: number;
  seed: number;
  weights: Record<Exclude<Kind, 'boss'>, number>;
  restBefore: boolean;
  /** 每一種的內容，一行一個 */
  lists: Record<Kind, string>;
  /** 每一種叫什麼 */
  names: Record<Kind, string>;
  /** 個別改過的格子 */
  edits: Record<string, Edit>;
  look: Look;
  /** 往上走（直的） */
  upright: boolean;
  fog: Fog;
  /** 走過的格子（含起點） */
  walk: string[];
}
export const KIND_NAME: Record<Kind, string> = {
  battle: '戰鬥',
  elite: '強敵',
  event: '事件',
  shop: '商店',
  rest: '休息',
  treasure: '寶物',
  boss: '頭目',
};
export const initialDoc = (): BranchDoc => ({
  title: '倒影的下層',
  intro: '鏡子後面還有一條往下的路。每一層只能選一個方向，走過的門不會再打開。',
  layers: 8,
  lanes: 4,
  paths: 5,
  seed: 1,
  weights: { battle: 45, elite: 10, event: 25, shop: 8, rest: 10, treasure: 6 },
  restBefore: true,
  lists: {
    battle:
      '沒有臉的巡邏員兩名\n會學你走路的影子\n從鏡子裡伸出來的手\n成群的玻璃蟲\n穿著你制服的人\n倒吊著的守衛',
    elite: '把自己拼回去的雕像\n拿著每個人名牌的門房',
    event:
      '一扇門後面是你小時候的房間\n牆上的電話響了三聲\n有人留下一封寫給你的信\n走廊的長度和剛才不一樣\n一面不會照出你的鏡子',
    shop: '收集倒影的商人：用一段回憶換一樣東西\n自動販賣機，標籤都是反的',
    rest: '還亮著燈的值班室：每個人恢復一點體力\n安靜的樓梯間：可以睡一下，但會做同一個夢',
    treasure: '沒有上鎖的置物櫃\n裝滿鑰匙的抽屜，只有一把是真的',
    boss: '第一個走進鏡子的人',
  },
  names: { ...KIND_NAME },
  edits: {},
  look: 'mirror',
  upright: false,
  fog: 'next',
  walk: [],
});
const ID = /^\d{1,2}-\d$/;
export function normalize(raw: unknown): BranchDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const [w, l, n, e] = [d.weights, d.lists, d.names, d.edits].map(asRecord) as [
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
  ];
  const each = <V>(keys: readonly Kind[], v: (k: Kind) => V) =>
    Object.fromEntries(keys.map((k) => [k, v(k)])) as Record<Kind, V>;
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    layers: asInt(d.layers, f.layers, 2, 15),
    lanes: asInt(d.lanes, f.lanes, 2, 6),
    paths: asInt(d.paths, f.paths, 2, 8),
    seed: asInt(d.seed, f.seed, 1, 99999),
    weights: each(PICKABLE, (k) => asNumber(w[k], f.weights[k as Exclude<Kind, 'boss'>], 0, 100)),
    restBefore: asBool(d.restBefore, f.restBefore),
    lists: each(KINDS, (k) => asText(l[k], f.lists[k], 1500)),
    names: each(KINDS, (k) => asText(n[k], f.names[k], 6)),
    edits: Object.fromEntries(
      Object.entries(e)
        .filter(([k]) => ID.test(k))
        .slice(0, 100)
        .map(([k, v]) => {
          const x = asRecord(v);
          return [k, { kind: asOneOf(x.kind, KINDS, 'battle'), text: asText(x.text, '', 120) }];
        }),
    ),
    look: asOneOf(d.look, LOOKS, f.look),
    upright: asBool(d.upright, f.upright),
    fog: asOneOf(d.fog, FOGS, f.fog),
    walk: asArray(d.walk)
      .filter((x): x is string => typeof x === 'string' && ID.test(x))
      .slice(0, 20),
  };
}
export const tool = createDocTool<BranchDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export interface Spot extends MapNode {
  /** 那一格的內容（沒寫是空字串） */
  text: string;
}
const linesOf = (t: string) =>
  t
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
/** 照設定排好的整張圖：格子、內容（每一種的清單打散後輪流用），再套上個別改過的 */
export function spotsOf(
  d: Pick<
    BranchDoc,
    'layers' | 'lanes' | 'paths' | 'seed' | 'weights' | 'restBefore' | 'lists' | 'edits'
  >,
): Spot[] {
  const base = makeMap(d);
  const nodes = number(
    base.map((n) => {
      const e = d.edits[n.id];
      return e && n.kind !== 'start' ? { ...n, kind: e.kind } : n;
    }),
  );
  const bag = Object.fromEntries(
    KINDS.map((k) => [k, shuffled(linesOf(d.lists[k]), createRandom(`list-${k}-${d.seed}`))]),
  ) as Record<Kind, string[]>;
  return nodes.map((n) => {
    if (n.kind === 'start') return { ...n, text: '' };
    const own = d.edits[n.id]?.text.trim();
    const list = bag[n.kind];
    return { ...n, text: own || (list.length ? list[n.nth % list.length]! : '') };
  });
}
export const nameOf = (d: Pick<BranchDoc, 'names'>, n: MapNode): string =>
  n.kind === 'start' ? '起點' : d.names[n.kind].trim() || KIND_NAME[n.kind];
export const walkOf = (d: BranchDoc, spots: readonly Spot[]): string[] => tidyWalk(spots, d.walk);
/** 文字清單：一層一行 */
export function listText(d: BranchDoc, spots: readonly Spot[]): string {
  const at = (s: Spot) => {
    const row = spots.filter((x) => x.layer === s.layer);
    return row.length > 1 ? String.fromCharCode(65 + row.indexOf(s)) : '';
  };
  const by = new Map(spots.map((s) => [s.id, s]));
  const out: string[] = [d.title.trim() || '分岔路線圖'];
  for (const s of spots) {
    if (!s.layer) continue;
    const to = s.next.map((id) => `${s.layer + 1}${at(by.get(id)!)}`).join('、');
    out.push(
      `${s.layer}${at(s)}　${nameOf(d, s)}${s.text ? `：${s.text}` : ''}${to ? `　→ ${to}` : ''}`,
    );
  }
  return out.join('\n');
}
