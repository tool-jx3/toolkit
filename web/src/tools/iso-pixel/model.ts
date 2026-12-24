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
import {
  type Cell,
  covers,
  GROUNDS,
  type Ground,
  type Item,
  isFlat,
  MAX_SIDE,
  MAX_Z,
  MIN_SIDE,
  place,
  sizeOf,
} from './grid';
import { SCENES } from './presets';
import { SEASONS, type Season, THING, THING_IDS, type ThingId } from './things';

export const TOOL_ID = 'iso-pixel';
export const TIMES = ['day', 'dusk', 'night'] as const;
export const WEATHERS = ['none', 'petals', 'leaves', 'snow', 'rain', 'fireflies'] as const;
export interface IsoDoc {
  title: string;
  w: number;
  h: number;
  cells: Cell[];
  items: Item[];
  season: Season;
  time: (typeof TIMES)[number];
  weather: (typeof WEATHERS)[number];
  /** 下雪、下雨多大 */
  amount: number;
  back: string;
  clear: boolean;
  outline: boolean;
  /** 底座的側面多厚（階） */
  base: number;
  seconds: number;
  /** 每一格的邊畫線（戰棋、量距離用） */
  grid: boolean;
  /** 存檔時一個像素放大成幾個 */
  scale: number;
  /** 最後套用的現成場景與編號（「換個排法」用） */
  scene: string;
  seed: number;
}
export const initialDoc = (): IsoDoc => {
  const s = SCENES[0]!;
  return {
    title: '',
    season: 'summer',
    time: 'day',
    weather: 'none',
    amount: 50,
    back: '#cfe3e6',
    clear: false,
    outline: true,
    base: 2,
    seconds: 3,
    grid: false,
    scale: 2,
    scene: s.id,
    seed: 7,
    ...s.make(7),
    ...s.set,
  };
};
/** 套用現成的場景；keep＝季節、天氣照現在的 */
export function applyScene(d: IsoDoc, id: string, seed: number, keep = false): void {
  const s = SCENES.find((v) => v.id === id) ?? SCENES[0]!;
  Object.assign(d, s.make(seed), keep ? {} : { amount: 50, ...s.set });
  d.scene = s.id;
  d.seed = seed;
}
/** 這一格最上面的東西（地毯、橋在最下面） */
export function itemAt(d: Pick<IsoDoc, 'items'>, x: number, y: number): Item | undefined {
  const here = d.items.filter((i) => covers(i, x, y));
  return here.find((i) => !isFlat(i.k)) ?? here[0];
}
/** 在這一格放東西：已經有一樣的就轉個方向、換成選好的顏色 */
export function putThing(d: IsoDoc, item: Item): boolean {
  const same = d.items.find((i) => i.k === item.k && covers(i, item.x, item.y));
  if (!same) return place(d, item);
  if (same.c !== item.c) {
    same.c = item.c;
    return true;
  }
  return place(d, { ...same, r: (same.r + 1) % 4 });
}
/** 存在哪裡都放得下：靠邊的往裡面推 */
export function inside(d: Pick<IsoDoc, 'w' | 'h'>, i: Item): Item {
  const [w, h] = sizeOf(i);
  return { ...i, x: Math.max(0, Math.min(i.x, d.w - w)), y: Math.max(0, Math.min(i.y, d.h - h)) };
}
export function resize(d: IsoDoc, w: number, h: number): void {
  const old = d.cells;
  d.cells = Array.from({ length: w * h }, (_, i) => {
    const x = Math.min(i % w, d.w - 1);
    const y = Math.min(Math.floor(i / w), d.h - 1);
    return { ...old[y * d.w + x]! };
  });
  d.w = w;
  d.h = h;
  d.items = d.items.filter((i) => {
    const [a, b] = sizeOf(i);
    return i.x + a <= w && i.y + b <= h;
  });
}
export function normalize(raw: unknown): IsoDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const w = asInt(d.w, b.w, MIN_SIDE, MAX_SIDE);
  const h = asInt(d.h, b.h, MIN_SIDE, MAX_SIDE);
  const cells = asArray(d.cells);
  const good = cells.length === w * h;
  const out: IsoDoc = {
    title: asText(d.title, '', 60),
    w: good ? w : b.w,
    h: good ? h : b.h,
    cells: good
      ? cells.map((c) => {
          const r = asRecord(c);
          return {
            g: asOneOf<Ground>(r.g as Ground, GROUNDS, 'grass'),
            z: asInt(r.z, 0, 0, MAX_Z),
          };
        })
      : b.cells,
    items: good ? [] : b.items,
    season: asOneOf(d.season as Season, SEASONS, b.season),
    time: asOneOf(d.time as IsoDoc['time'], TIMES, b.time),
    weather: asOneOf(d.weather as IsoDoc['weather'], WEATHERS, b.weather),
    amount: asInt(d.amount, b.amount, 0, 100),
    back: asHex(d.back, b.back),
    clear: asBool(d.clear, b.clear),
    outline: asBool(d.outline, b.outline),
    base: asInt(d.base, b.base, 0, 8),
    seconds: asInt(d.seconds, b.seconds, 2, 6),
    grid: asBool(d.grid, b.grid),
    scale: asInt(d.scale, b.scale, 1, 4),
    scene: asOneOf(
      d.scene as string,
      SCENES.map((s) => s.id),
      b.scene,
    ),
    seed: asInt(d.seed, b.seed, 1, 99999),
  };
  if (good)
    for (const v of asArray(d.items).slice(0, MAX_SIDE * MAX_SIDE)) {
      const r = asRecord(v);
      const k = r.k as ThingId;
      if (!THING_IDS.includes(k)) continue;
      const n = THING[k].colors?.length ?? 1;
      place(out, {
        k,
        x: asInt(r.x, 0, 0, w - 1),
        y: asInt(r.y, 0, 0, h - 1),
        r: asInt(r.r, 0, 0, 3),
        c: asInt(r.c, 0, 0, n - 1),
      });
    }
  return out;
}
export const tool = createDocTool<IsoDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
