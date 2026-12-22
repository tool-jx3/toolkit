/** 星域圖的資料：設定、讀回存檔、編輯的動作、玩家看得到什麼 */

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
} from '@/core/storage/docTool';
import { createRandom } from '@/core/timeline/random';
import {
  DENSITIES,
  type Faction,
  generateSector,
  LANES,
  MAX_FACTIONS,
  MAX_SYSTEMS,
  MAX_WORLDS,
  makeSystem,
  NAMES,
  type Route,
  SEEN,
  type SectorOptions,
  type System,
  type World,
} from './generate';
import { type Cell, distance, type Lane } from './hex';
import { FACTION_COLORS, LEVELS, PEOPLE, STAR_IDS, WORLD_KINDS } from './words';

export const LIMITS = {
  cols: [4, 16],
  rows: [4, 14],
  factions: [0, MAX_FACTIONS],
  unknown: [0, 100],
  perHex: [0.5, 30],
} as const;

export const THEMES = {
  space: {
    label: '深空',
    bg: '#0b0e1a',
    grid: '#2a3350',
    text: '#e9edf8',
    dim: '#7f8bad',
    lane: '#7f93c8',
    secret: '#c98bff',
    specks: true,
  },
  blueprint: {
    label: '藍圖',
    bg: '#123a63',
    grid: '#2f5f8f',
    text: '#eef6ff',
    dim: '#a3c3e2',
    lane: '#cfe4f8',
    secret: '#ffd27a',
    specks: false,
  },
  paper: {
    label: '印出來用',
    bg: '#ffffff',
    grid: '#c9cdd3',
    text: '#1c1f24',
    dim: '#6b7078',
    lane: '#5c6470',
    secret: '#8a3fc0',
    specks: false,
  },
} as const;
export type ThemeId = keyof typeof THEMES;
export type View = 'gm' | 'pl';

/** 兩個星系之間的航線的鍵（不分方向） */
export const routeKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export interface StarDoc {
  options: SectorOptions;
  title: string;
  subtitle: string;
  systems: System[];
  routes: Route[];
  factions: Faction[];
  /** 走一格要多久，單位自己寫 */
  perHex: number;
  unit: string;
  theme: ThemeId;
  coords: boolean;
  territory: boolean;
  lanes: boolean;
  days: boolean;
  dots: boolean;
  legend: boolean;
}

const OPTIONS: SectorOptions = {
  cols: 12,
  rows: 8,
  seed: 12,
  density: 'normal',
  factions: 3,
  names: 'mix',
  unknown: 20,
};

export const initialDoc = (): StarDoc => ({
  options: { ...OPTIONS },
  title: '蒼燈星域',
  subtitle: '航行管理局第 7 版',
  ...generateSector(OPTIONS),
  perHex: 3,
  unit: '天',
  theme: 'space',
  coords: true,
  territory: true,
  lanes: true,
  days: true,
  dots: true,
  legend: true,
});

const worldOf = (v: unknown, id: string): World => {
  const o = asRecord(v);
  return {
    id,
    name: asText(o.name, '', 20),
    kind: asOneOf(o.kind, WORLD_KINDS, 'rock'),
    people: asInt(o.people, 0, 0, PEOPLE.length - 1),
    level: asInt(o.level, 0, 0, LEVELS.length - 1),
    hook: asText(o.hook, '', 300),
  };
};

export function normalize(raw: unknown): StarDoc {
  const o = asRecord(raw);
  const base = initialDoc();
  const opt = asRecord(o.options);
  const options: SectorOptions = {
    cols: asInt(opt.cols, base.options.cols, ...LIMITS.cols),
    rows: asInt(opt.rows, base.options.rows, ...LIMITS.rows),
    seed: asInt(opt.seed, base.options.seed, 0, 1e9),
    density: asOneOf(opt.density, DENSITIES, 'normal'),
    factions: asInt(opt.factions, base.options.factions, ...LIMITS.factions),
    names: asOneOf(opt.names, NAMES, 'mix'),
    unknown: asInt(opt.unknown, base.options.unknown, ...LIMITS.unknown),
  };
  let { systems, routes, factions } = base;
  if (Array.isArray(o.systems)) {
    const seenId = new Set<string>();
    factions = asArray(o.factions)
      .slice(0, MAX_FACTIONS)
      .map((v, i) => {
        const f = asRecord(v);
        return {
          id: asText(f.id, `f${i + 1}`, 20) || `f${i + 1}`,
          name: asText(f.name, '', 20),
          color: asHex(f.color, FACTION_COLORS[i] as string),
        };
      })
      .filter((f) => !seenId.has(f.id) && seenId.add(f.id));
    const ids = new Set<string>();
    const cells = new Set<string>();
    systems = [];
    for (const v of asArray(o.systems).slice(0, MAX_SYSTEMS)) {
      const s = asRecord(v);
      const id = asText(s.id, '', 20);
      const x = asInt(s.x, -1, -1, 99);
      const y = asInt(s.y, -1, -1, 99);
      const cell = `${x},${y}`;
      if (!id || ids.has(id) || cells.has(cell)) continue;
      if (x < 0 || y < 0 || x >= options.cols || y >= options.rows) continue;
      ids.add(id);
      cells.add(cell);
      systems.push({
        id,
        x,
        y,
        name: asText(s.name, '', 20),
        star: asOneOf(s.star, STAR_IDS, 'yellow'),
        faction: factions.some((f) => f.id === s.faction) ? String(s.faction) : '',
        seen: asOneOf(s.seen, SEEN, 'full'),
        note: asText(s.note, '', 400),
        gm: asText(s.gm, '', 1000),
        worlds: asArray(s.worlds)
          .slice(0, MAX_WORLDS)
          .map((w, i) => worldOf(w, `${id}-${i + 1}`)),
      });
    }
    const pairs = new Set<string>();
    routes = [];
    for (const v of asArray(o.routes)) {
      const r = asRecord(v);
      const a = String(r.a);
      const b = String(r.b);
      const key = routeKey(a, b);
      if (a === b || !ids.has(a) || !ids.has(b) || pairs.has(key)) continue;
      pairs.add(key);
      routes.push({
        a,
        b,
        kind: asOneOf(r.kind, LANES, 'normal'),
        days: asNumber(r.days, 0, 0, 9999),
      });
    }
  }
  return {
    options,
    title: asText(o.title, base.title, 40),
    subtitle: asText(o.subtitle, base.subtitle, 60),
    systems,
    routes,
    factions,
    perHex: asNumber(o.perHex, base.perHex, ...LIMITS.perHex),
    unit: asText(o.unit, base.unit, 8),
    theme: asOneOf(o.theme, Object.keys(THEMES) as ThemeId[], 'space'),
    coords: asBool(o.coords, true),
    territory: asBool(o.territory, true),
    lanes: asBool(o.lanes, true),
    days: asBool(o.days, true),
    dots: asBool(o.dots, true),
    legend: asBool(o.legend, true),
  };
}

export const tool = createDocTool<StarDoc>({ id: 'star-map', initial: initialDoc, normalize });

/* ---------- 查詢 ---------- */

export const at = (d: Pick<StarDoc, 'systems'>, c: Cell): System | undefined =>
  d.systems.find((s) => s.x === c.x && s.y === c.y);
const round = (v: number) => Math.round(v * 10) / 10;

/** 這條航線要走多久 */
export function laneDays(d: StarDoc, r: Route): number {
  if (r.days > 0) return round(r.days);
  const a = d.systems.find((s) => s.id === r.a);
  const b = d.systems.find((s) => s.id === r.b);
  return a && b ? round(distance(a, b) * d.perHex) : 0;
}

/** 玩家版看得到的星系與航線：不知道的星系、秘密航線、通往不知道的星系的航線都不出現 */
export function visible(d: StarDoc, view: View): { systems: System[]; routes: Route[] } {
  if (view === 'gm') return { systems: d.systems, routes: d.routes };
  const systems = d.systems.filter((s) => s.seen !== 'none');
  const ids = new Set(systems.map((s) => s.id));
  return {
    systems,
    routes: d.routes.filter((r) => r.kind !== 'secret' && ids.has(r.a) && ids.has(r.b)),
  };
}
export const lanes = (d: StarDoc, view: View): Lane[] =>
  visible(d, view).routes.map((r) => ({ a: r.a, b: r.b, days: laneDays(d, r) }));

/** 每一格屬於哪個勢力：兩格以內最近的星系；一樣近而勢力不同的是中立 */
export function territory(d: StarDoc, view: View): Map<string, string> {
  const owners = visible(d, view).systems.filter((s) => view === 'gm' || s.seen === 'full');
  const out = new Map<string, string>();
  for (let x = 0; x < d.options.cols; x++)
    for (let y = 0; y < d.options.rows; y++) {
      let best = 3;
      let who = '';
      for (const s of owners) {
        const n = distance(s, { x, y });
        if (n < best) {
          best = n;
          who = s.faction;
        } else if (n === best && s.faction !== who) who = '';
      }
      if (who) out.set(`${x},${y}`, who);
    }
  return out;
}

/* ---------- 編輯（在 tool.edit 裡用） ---------- */

const nextId = (d: StarDoc): string => {
  let n = d.systems.length + 1;
  while (d.systems.some((s) => s.id === `s${n}`)) n++;
  return `s${n}`;
};
const fresh = (): string => String(Math.random());

export function addSystem(d: StarDoc, c: Cell): string | null {
  if (at(d, c) || d.systems.length >= MAX_SYSTEMS) return null;
  const id = nextId(d);
  const taken = new Set(d.systems.map((s) => s.name));
  d.systems.push(makeSystem(createRandom(fresh()), c, id, d.options.names, taken));
  return id;
}
/** 換一個：位置、勢力與玩家知道多少不變，星、行星與名字重新抽 */
export function rerollSystem(d: StarDoc, id: string): void {
  const i = d.systems.findIndex((s) => s.id === id);
  const old = d.systems[i];
  if (!old) return;
  const taken = new Set(d.systems.map((s) => s.name));
  const next = makeSystem(createRandom(fresh()), old, id, d.options.names, taken);
  d.systems[i] = { ...next, faction: old.faction, seen: old.seen };
}
export function removeSystem(d: StarDoc, id: string): void {
  d.systems = d.systems.filter((s) => s.id !== id);
  d.routes = d.routes.filter((r) => r.a !== id && r.b !== id);
}
/** 接上或拿掉 */
export function toggleRoute(d: StarDoc, a: string, b: string): boolean {
  const key = routeKey(a, b);
  const i = d.routes.findIndex((r) => routeKey(r.a, r.b) === key);
  if (i >= 0) {
    d.routes.splice(i, 1);
    return false;
  }
  d.routes.push({ a, b, kind: 'normal', days: 0 });
  return true;
}
/** 改大小：放不下的星系先收掉（和航線一起） */
export function resize(d: StarDoc, cols: number, rows: number): void {
  d.options.cols = cols;
  d.options.rows = rows;
  for (const s of d.systems.filter((v) => v.x >= cols || v.y >= rows)) removeSystem(d, s.id);
}
