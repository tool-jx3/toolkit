/** 產生星域：撒星系、行星、勢力與航線。同樣的設定與種子得到同樣的結果。純函式。 */
import { createRandom, type Random } from '@/core/timeline/random';
import { type Cell, coord, distance } from './hex';
import {
  CODE_HEAD,
  FACTION_COLORS,
  FACTION_HEAD,
  FACTION_TAIL,
  HOOKS,
  LEVELS,
  PEOPLE,
  SOUND_A,
  SOUND_B,
  SOUND_C,
  STAR_IDS,
  STAR_WEIGHTS,
  type StarId,
  WORD_HEAD,
  WORD_TAIL,
  WORLD_KINDS,
  WORLD_NAMES,
  WORLDS,
  type WorldKind,
} from './words';

export const DENSITIES = ['few', 'normal', 'many'] as const;
export type Density = (typeof DENSITIES)[number];
export const NAMES = ['mix', 'word', 'sound', 'code'] as const;
export type NameStyle = (typeof NAMES)[number];
/** 玩家知道多少：全部、只看得到有一顆星、完全不知道 */
export const SEEN = ['full', 'dot', 'none'] as const;
export type Seen = (typeof SEEN)[number];
export const LANES = ['main', 'normal', 'secret'] as const;
export type LaneKind = (typeof LANES)[number];

export interface World {
  id: string;
  name: string;
  kind: WorldKind;
  /** PEOPLE、LEVELS 的第幾項 */
  people: number;
  level: number;
  /** 傳聞：只有主持人看得到 */
  hook: string;
}
export interface System {
  id: string;
  x: number;
  y: number;
  name: string;
  star: StarId;
  /** 勢力的 id；'' ＝ 沒有 */
  faction: string;
  seen: Seen;
  /** 寫給玩家看的 */
  note: string;
  gm: string;
  worlds: World[];
}
export interface Route {
  a: string;
  b: string;
  kind: LaneKind;
  /** 0 ＝ 照距離算 */
  days: number;
}
export interface Faction {
  id: string;
  name: string;
  color: string;
}
export interface SectorOptions {
  cols: number;
  rows: number;
  seed: number;
  density: Density;
  factions: number;
  names: NameStyle;
  /** 多少星系玩家一開始不清楚（%） */
  unknown: number;
}
export interface Sector {
  systems: System[];
  routes: Route[];
  factions: Faction[];
}

/** 一格有星系的機會 */
const FILL: Record<Density, number> = { few: 0.14, normal: 0.26, many: 0.42 };
export const MAX_SYSTEMS = 140;
export const MAX_WORLDS = 6;
export const MAX_FACTIONS = 8;

const pick = <T>(r: Random, a: readonly T[]): T => a[Math.floor(r.next() * a.length)] as T;
function weighted<T extends string>(r: Random, ids: readonly T[], w: (id: T) => number): T {
  let left = r.next() * ids.reduce((s, i) => s + w(i), 0);
  for (const id of ids) {
    left -= w(id);
    if (left < 0) return id;
  }
  return ids[ids.length - 1] as T;
}

export function systemName(r: Random, style: NameStyle, taken: ReadonlySet<string>): string {
  for (let i = 0; i < 60; i++) {
    const v = r.next();
    const s = style === 'mix' ? (v < 0.45 ? 'word' : v < 0.85 ? 'sound' : 'code') : style;
    const name =
      s === 'word'
        ? pick(r, WORD_HEAD) + pick(r, WORD_TAIL)
        : s === 'sound'
          ? pick(r, SOUND_A) + (r.next() < 0.55 ? pick(r, SOUND_B) : '') + pick(r, SOUND_C)
          : `${pick(r, CODE_HEAD)}-${100 + Math.floor(r.next() * 900)}`;
    /* 先避開同一個字開頭的，圖上比較好分辨；真的不夠用再放寬 */
    const alike = i < 30 && s !== 'code' && [...taken].some((t) => t[0] === name[0]);
    if ((!taken.has(name) && !alike) || i === 59) return name;
  }
  return '';
}

const NUMERALS = ['一', '二', '三', '四', '五', '六'] as const;

export function makeWorlds(r: Random, system: string, id: string): World[] {
  const n = 1 + Math.floor(r.next() ** 1.4 * 4.99);
  const hooks = [...HOOKS];
  const names = [...WORLD_NAMES];
  return Array.from({ length: Math.min(MAX_WORLDS, n) }, (_, i): World => {
    const kind = weighted(r, WORLD_KINDS, (k) => WORLDS[k].weight);
    const lived = r.next() < WORLDS[kind].home;
    const big = kind === 'station' || kind === 'belt' || kind === 'wreck' ? 3 : PEOPLE.length - 1;
    const people = lived ? 1 + Math.floor(r.next() * big) : 0;
    const level = people
      ? kind === 'station' || kind === 'rock' || kind === 'belt'
        ? 3 + Math.floor(r.next() * (LEVELS.length - 3))
        : 1 + Math.floor(r.next() * (LEVELS.length - 1))
      : 0;
    const own = people > 0 && r.next() < 0.6;
    const hook =
      people > 0 || r.next() < 0.3
        ? (hooks.splice(Math.floor(r.next() * hooks.length), 1)[0] as string)
        : '';
    return {
      id: `${id}-${i + 1}`,
      name: own
        ? (names.splice(Math.floor(r.next() * names.length), 1)[0] as string)
        : `${system}${/\d$/.test(system) ? ' ' : ''}${NUMERALS[i]}`,
      kind,
      people,
      level,
      hook,
    };
  });
}

export function makeSystem(
  r: Random,
  cell: Cell,
  id: string,
  style: NameStyle,
  taken: ReadonlySet<string>,
): System {
  const name = systemName(r, style, taken);
  const star = weighted(r, STAR_IDS, (s) => STAR_WEIGHTS[s]);
  return {
    id,
    x: cell.x,
    y: cell.y,
    name,
    star,
    faction: '',
    seen: 'full',
    note: '',
    gm: '',
    worlds: makeWorlds(r, name, id),
  };
}

const busy = (s: System): number => s.worlds.reduce((n, w) => n + w.people ** 2, 0);

/** 航線：先用最短的把星系連成一片（隔超過 5 格的不連），再加一些近的 */
export function makeRoutes(r: Random, systems: readonly System[]): Route[] {
  const pairs: { a: System; b: System; d: number }[] = [];
  systems.forEach((a, i) => {
    for (const b of systems.slice(i + 1)) {
      const d = distance(a, b);
      if (d <= 5) pairs.push({ a, b, d });
    }
  });
  /* 近的、人多的先連 */
  pairs.sort((p, q) => p.d - q.d || busy(q.a) + busy(q.b) - busy(p.a) - busy(p.b));
  const root = new Map(systems.map((s) => [s.id, s.id]));
  const find = (id: string): string => {
    let x = id;
    while (root.get(x) !== x) x = root.get(x) as string;
    return x;
  };
  const count = new Map<string, number>();
  const add = (p: (typeof pairs)[number], kind: LaneKind): Route => {
    for (const s of [p.a, p.b]) count.set(s.id, (count.get(s.id) ?? 0) + 1);
    return { a: p.a.id, b: p.b.id, kind, days: 0 };
  };
  const out: Route[] = [];
  const rest: typeof pairs = [];
  for (const p of pairs) {
    const a = find(p.a.id);
    const b = find(p.b.id);
    if (a !== b) {
      root.set(a, b);
      out.push(add(p, busy(p.a) > 12 && busy(p.b) > 12 && p.d <= 3 ? 'main' : 'normal'));
    } else rest.push(p);
  }
  for (const p of rest) {
    if (p.d > 2 || (count.get(p.a.id) ?? 0) >= 4 || (count.get(p.b.id) ?? 0) >= 4) continue;
    const v = r.next();
    if (v < 0.22) out.push(add(p, 'normal'));
    else if (v < 0.3) out.push(add(p, 'secret'));
  }
  return out;
}

export function makeFactions(r: Random, n: number): Faction[] {
  const heads = [...FACTION_HEAD];
  const tails = [...FACTION_TAIL];
  const take = (a: string[]) => a.splice(Math.floor(r.next() * a.length), 1)[0] as string;
  return Array.from({ length: Math.min(MAX_FACTIONS, n) }, (_, i) => ({
    id: `f${i + 1}`,
    name: take(heads) + take(tails),
    color: FACTION_COLORS[i] as string,
  }));
}

/** 勢力從人最多的幾個星系往外佔；太遠的沒有人管 */
function claim(r: Random, systems: System[], factions: readonly Faction[]): void {
  const order = [...systems].sort((a, b) => busy(b) - busy(a));
  const seats: System[] = [];
  for (const f of factions) {
    const seat =
      order.find((s) => !s.faction && seats.every((o) => distance(o, s) >= 4)) ??
      order.find((s) => !s.faction);
    if (!seat) return;
    seat.faction = f.id;
    seats.push(seat);
  }
  if (!seats.length) return;
  for (const s of systems) {
    if (s.faction) continue;
    const near = seats
      .map((o) => ({ o, d: distance(o, s) + r.next() * 0.9 }))
      .sort((a, b) => a.d - b.d)[0] as { o: System; d: number };
    if (near.d < 3.6 && r.next() < 0.82) s.faction = near.o.faction;
  }
}

export function generateSector(o: SectorOptions): Sector {
  const r = createRandom(
    `${o.seed}:${o.cols}:${o.rows}:${o.density}:${o.factions}:${o.names}:${o.unknown}`,
  );
  const cells: Cell[] = [];
  for (let x = 0; x < o.cols; x++) for (let y = 0; y < o.rows; y++) cells.push({ x, y });
  const want = Math.min(MAX_SYSTEMS, Math.max(2, Math.round(cells.length * FILL[o.density])));
  const taken = new Set<string>();
  const systems: System[] = [];
  const near = (c: Cell) => systems.filter((s) => distance(s, c) === 1).length;
  while (systems.length < want && cells.length) {
    /* 各抽兩格，選旁邊比較空的，散得比較開 */
    const i = Math.floor(r.next() * cells.length);
    const j = Math.floor(r.next() * cells.length);
    const at = near(cells[i] as Cell) <= near(cells[j] as Cell) ? i : j;
    const cell = cells.splice(at, 1)[0] as Cell;
    const s = makeSystem(r, cell, `s${systems.length + 1}`, o.names, taken);
    taken.add(s.name);
    systems.push(s);
  }
  const factions = makeFactions(r, o.factions);
  claim(r, systems, factions);
  const routes = makeRoutes(r, systems);
  /* 人少的星系比較可能沒有人聽過 */
  const quiet = [...systems].sort((a, b) => busy(a) - busy(b) + (r.next() - 0.5) * 8);
  quiet.slice(0, Math.round((systems.length * o.unknown) / 100)).forEach((s, i) => {
    s.seen = i % 3 === 2 ? 'none' : 'dot';
  });
  systems.sort((a, b) => coord(a).localeCompare(coord(b)));
  return { systems, routes, factions };
}
