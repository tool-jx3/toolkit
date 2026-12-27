/** 查詢的規則：搜尋、篩選、哪一層會出現、合成點數、計畫裡還缺什麼、哪個卡包最划算 */
import {
  type EventOption,
  eventPages,
  eventsOfPack,
  type Fusion,
  GIFTS,
  type Gift,
  giftById,
  giftsIn,
  giftsOfEvent,
  KEYWORDS,
  type MirrorEvent,
  mainEvents,
  PACKS,
  type Pack,
  SINS,
  sourcesOf,
} from './data';
import {
  ANY,
  type Difficulty,
  type EventKind,
  FLOORS,
  type MirrorDoc,
  type SourceFilter,
} from './model';

/** 大小寫、空白、標點不同也要找得到 */
export const plain = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\s\p{P}\p{S}]/gu, '');

/** 用空白分開的每個詞都要有 */
export function wordsOf(query: string): string[] {
  return query.split(/\s+/).map(plain).filter(Boolean);
}
const hasAll = (text: string, words: readonly string[]): boolean =>
  words.every((w) => text.includes(w));

const giftName = new Map(GIFTS.map((g) => [g.id, plain(`${g.n} ${g.a}`)]));
const giftText = new Map(
  GIFTS.map((g) => [g.id, plain(`${g.n} ${g.a} ${KEYWORDS[g.k]} ${SINS[g.s]} ${g.d.join(' ')}`)]),
);

export function fromSource(g: Gift, source: SourceFilter, wish: readonly number[]): boolean {
  const s = sourcesOf(g.id);
  if (source === 'common') return !s.packs.length && !!g.y;
  if (source === 'pack') return s.packs.length + s.rewards.length > 0;
  if (source === 'event') return s.events.length > 0;
  if (source === 'fusion') return !!s.fusion;
  if (source === 'start') return !!g.b;
  if (source === 'wish') return wish.includes(g.id);
  return true;
}

/** 名稱有找到的排前面，其他照關鍵字、等級（高的在前） */
export function findGifts(
  filter: MirrorDoc['gift'],
  query: string,
  wish: readonly number[] = [],
): Gift[] {
  const words = wordsOf(query);
  const named = (g: Gift) => (words.length && hasAll(giftName.get(g.id) ?? '', words) ? 0 : 1);
  return GIFTS.filter(
    (g) =>
      (filter.keyword === ANY || g.k === filter.keyword) &&
      (!filter.tier || g.t === filter.tier) &&
      (filter.sin === ANY || g.s === filter.sin) &&
      fromSource(g, filter.source, wish) &&
      hasAll(giftText.get(g.id) ?? '', words),
  ).sort((a, b) => named(a) - named(b) || a.k - b.k || b.t - a.t || a.id - b.id);
}

/** 這個卡包在這個難度的這一層會不會出現；`floor` 0＝任何一層 */
export function packOn(p: Pack, difficulty: Difficulty, floor = 0): boolean {
  if (difficulty === 'N' || difficulty === 'H')
    return floor ? p[difficulty].includes(floor) : p[difficulty].length > 0;
  if (difficulty === 'I') return p.I === 1;
  return p.X === 1;
}

/** 一趟的第幾層是用哪個難度的卡包：困難打完五層才會進平行疊加 */
export function floorMode(difficulty: Difficulty, floor: number): Difficulty {
  if (difficulty === 'N') return 'N';
  if (floor <= 5) return 'H';
  return floor <= 10 ? 'I' : 'X';
}

const packText = new Map(
  PACKS.map((p) => [
    p.id,
    plain(
      `${p.n} ${p.a} ${p.b.map((b) => b.n).join(' ')} ${[...p.g, ...(p.r ?? [])].map((id) => giftName.get(id)).join(' ')}`,
    ),
  ]),
);
export function findPacks(filter: MirrorDoc['pack'], query: string): Pack[] {
  const words = wordsOf(query);
  const first = (p: Pack) => Math.min(...p.N, ...p.H, p.I ? 6 : 99, p.X ? 11 : 99);
  return PACKS.filter((p) => {
    const { difficulty, floor } = filter;
    const here =
      difficulty === 'all'
        ? !floor || packOn(p, 'N', floor) || packOn(p, 'H', floor)
        : packOn(p, difficulty, difficulty === 'N' || difficulty === 'H' ? floor : 0);
    return here && hasAll(packText.get(p.id) ?? '', words);
  }).sort((a, b) => first(a) - first(b) || a.id - b.id);
}

const optionText = (o: EventOption): string =>
  `${o.m} ${o.h ?? ''} ${[...(o.y ?? []), ...(o.f ?? [])].join(' ').replace(/\{g:\d+\}/g, '')} ${giftsIn(
    [...(o.y ?? []), ...(o.f ?? [])],
  )
    .map((id) => giftName.get(id))
    .join(' ')}`;
const eventText = new Map(
  mainEvents.map((e) => [
    e.id,
    plain(
      eventPages(e)
        .map((p) => `${p.n ?? ''} ${p.a ?? ''} ${p.d} ${p.o.map(optionText).join(' ')}`)
        .join(' '),
    ),
  ]),
);
const kindOf = (e: MirrorEvent): Exclude<EventKind, 'all'> =>
  e.z ? 'boss' : e.p ? 'pack' : 'common';
export function findEvents(filter: MirrorDoc['event'], query: string): MirrorEvent[] {
  const words = wordsOf(query);
  const rank = { common: 0, pack: 1, boss: 2 };
  const named = (e: MirrorEvent) =>
    words.length && hasAll(plain(`${e.n ?? ''}${e.a ?? ''}`), words) ? 0 : 1;
  return mainEvents
    .filter(
      (e) =>
        (filter.kind === 'all' || kindOf(e) === filter.kind) &&
        (filter.sin === ANY ||
          eventPages(e).some((p) => p.o.some((o) => o.c?.slice(1).includes(filter.sin)))) &&
        hasAll(eventText.get(e.id) ?? '', words),
    )
    .sort((a, b) => named(a) - named(b) || rank[kindOf(a)] - rank[kindOf(b)] || a.id - b.id);
}

/* ---- 合成 ---- */

const POINTS = [0, 3, 6, 10, 15, 30];
/** 到這個點數為止是 1、2、3 級，再多是 4 級 */
const LIMITS = { shop: [10, 16, 24], superShop: [9, 14, 21] };

/** 沒有對到固定配方時，會合成出幾級 */
export function fuse(
  tiers: readonly number[],
  superShop: boolean,
): { points: number; tier: number } {
  const points = tiers.reduce((sum, t) => sum + (POINTS[t] ?? 0), 0);
  const at = LIMITS[superShop ? 'superShop' : 'shop'].findIndex((max) => points <= max);
  return { points, tier: at < 0 ? 4 : at + 1 };
}
/** 拿到所選關鍵字的機率 */
export const keywordChance = (count: number): number =>
  count < 2 ? 0 : count === 2 ? 60 : count === 3 ? 90 : 99;

/** 兩、三個材料時，合成這一級最省的組合（材料等級由低到高，不用比成品還高的） */
export function cheapest(tier: number, superShop: boolean): number[][] {
  const out: number[][] = [];
  for (const size of [2, 3]) {
    let best: number[] | null = null;
    const pick = (list: number[]) => {
      if (list.length === size) {
        const now = fuse(list, superShop);
        if (now.tier === tier && (!best || now.points < fuse(best, superShop).points)) best = list;
        return;
      }
      for (let t = list.at(-1) ?? 1; t <= tier; t += 1) pick([...list, t]);
    };
    pick([]);
    if (best) out.push(best);
  }
  return out;
}

/* ---- 我的計畫 ---- */

/** 做這個還可以找哪些材料：有好幾組配方時用手上湊得最多的那一組，選幾個的已經湊夠就不用再找 */
function missingFor(f: Fusion, own: readonly number[]): number[] {
  const have = (ids: readonly number[]) => ids.filter((id) => own.includes(id)).length;
  if (f.need) return f.need.flatMap(([count, ...ids]) => (have(ids) >= count ? [] : ids));
  const left = (set: readonly number[]) => set.length - have(set);
  return f.r.reduce((best, set) => (left(set) < left(best) ? set : best));
}

/** 想要的還沒拿到的，加上合成它們要的材料（也還沒拿到的） */
export function stillNeeded(plan: Pick<MirrorDoc['plan'], 'wish' | 'own'>): Set<number> {
  const out = new Set<number>();
  const add = (id: number) => {
    if (plan.own.includes(id) || out.has(id)) return;
    out.add(id);
    const fusion = sourcesOf(id).fusion;
    if (fusion) for (const m of missingFor(fusion, plan.own)) add(m);
    const before = giftById.get(id)?.u;
    if (before) add(before);
  };
  for (const id of plan.wish) add(id);
  return out;
}

/** 這個卡包拿得到、而且還需要的飾品：打完會給的、專屬的、專屬事件給的 */
export function wantedIn(p: Pack, needed: ReadonlySet<number>): number[] {
  const all = [...(p.r ?? []), ...p.g, ...eventsOfPack(p).own.flatMap((e) => giftsOfEvent(e.id))];
  return [...new Set(all)].filter((id) => needed.has(id));
}

export interface PackChoice {
  pack: Pack;
  wanted: number[];
  /** 已經排在別的第幾層（0＝沒有） */
  usedAt: number;
}
export function choicesFor(plan: MirrorDoc['plan'], floor: number): PackChoice[] {
  const needed = stillNeeded(plan);
  const mode = floorMode(plan.difficulty, floor);
  return PACKS.filter((p) => packOn(p, mode, floor))
    .map((pack) => {
      const at = plan.route.findIndex((id, i) => id === pack.id && i + 1 !== floor);
      return {
        pack,
        wanted: wantedIn(pack, needed),
        usedAt: at >= 0 && at < FLOORS[plan.difficulty] ? at + 1 : 0,
      };
    })
    .sort(
      (a, b) =>
        Number(a.usedAt > 0) - Number(b.usedAt > 0) ||
        b.wanted.length - a.wanted.length ||
        a.pack.id - b.pack.id,
    );
}

export const giftLabel = (id: number): string => giftById.get(id)?.n ?? '';
