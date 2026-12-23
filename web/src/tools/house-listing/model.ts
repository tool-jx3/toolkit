import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { createRandom, type Random } from '@/core/vector/kit';
import { asImageRef } from '@/ui/DocImage';
import { BUILDINGS, type Building, LIGHTS, type Light } from './buildings';
import { LAYOUT_LABEL, LAYOUTS, type Layout, ODDS, type Odd } from './plan';
import { BANK } from './words';

export const TOOL_ID = 'house-listing';
export const assets = createAssetStore(TOOL_ID);
export const MOODS = ['plain', 'cozy', 'cheap', 'haunted'] as const;
export type Mood = (typeof MOODS)[number];

export interface House {
  name: string;
  building: Building;
  light: Light;
  wall: string;
  figure: boolean;
  layout: Layout;
  flipX: boolean;
  flipY: boolean;
  odd: Odd[];
  address: string;
  access: string;
  /** 坪 */
  area: number;
  age: number;
  floor: string;
  rent: number;
  fee: number;
  /** 押金幾個月 */
  deposit: number;
  tags: string;
  agent: string;
  /** 告知事項；空的就不寫 */
  notice: string;
  seed: number;
}
export interface HouseDoc extends House {
  site: string;
  unit: string;
  accent: string;
  contact: string;
  image: AssetImageRef | null;
  /** 隨機產生的條件 */
  mood: Mood;
  wantBuilding: Building | 'any';
  wantLayout: Layout | 'any';
}

const WALLS: Record<Building, readonly string[]> = {
  walkup: ['#c9a58a', '#b9b3a6', '#c4b49a', '#a9b0a8'],
  tower: ['#d8d2c4', '#bfc6cc', '#cdbfb0', '#e3ddd0'],
  townhouse: ['#e2cfae', '#d9d4c8', '#c7d0c8', '#d8b9a0'],
  shophouse: ['#b0644c', '#9c6b54', '#b98d68'],
  rooftop: ['#a9998a', '#b5ada0', '#9ea5a3'],
  bungalow: ['#e5dcc8', '#d8cdb4', '#cfd2c6'],
  cabin: ['#a5744b', '#8a6446', '#96795c'],
  mansion: ['#b9b0a4', '#c7b9a2', '#a9a3a8', '#a88f86'],
};
/** 每種建築常見的格局 */
const FITS: Record<Building, readonly Layout[]> = {
  walkup: ['share', 'studio', 'one', 'two', 'three'],
  tower: ['studio', 'one', 'two', 'three'],
  townhouse: ['two', 'three'],
  shophouse: ['share', 'one', 'two'],
  rooftop: ['share', 'studio', 'one'],
  bungalow: ['old', 'two'],
  cabin: ['one', 'two', 'old'],
  mansion: ['three', 'old', 'share'],
};
const AREA: Record<Layout, readonly [number, number]> = {
  share: [3.5, 7],
  studio: [6, 12],
  one: [12, 20],
  two: [19, 30],
  three: [28, 46],
  old: [24, 40],
};
/** 每坪的租金 */
const RATE: Record<Building, number> = {
  walkup: 780,
  tower: 1250,
  townhouse: 640,
  shophouse: 700,
  rooftop: 620,
  bungalow: 420,
  cabin: 380,
  mansion: 560,
};
const FLOORS: Record<Building, (r: Random) => string> = {
  walkup: (r) => `${r.int(1, 4)}F／4F（沒有電梯）`,
  tower: (r) => `${r.int(2, 11)}F／11F`,
  townhouse: () => '整棟 1～3F',
  shophouse: (r) => (r.next() < 0.5 ? '2F／2F' : '整棟 1～2F'),
  rooftop: () => '頂樓加蓋（沒有電梯）',
  bungalow: () => '平房，獨門獨院',
  cabin: () => '1F，有閣樓',
  mansion: (r) => `整棟 1～2F${r.next() < 0.5 ? '，有地下室' : ''}`,
};
const some = <T>(r: Random, list: readonly T[], n: number): T[] => {
  const a = [...list];
  const out: T[] = [];
  while (out.length < n && a.length) out.push(...a.splice(r.int(0, a.length - 1), 1));
  return out;
};
const one = <T>(r: Random, list: readonly T[]): T => list[r.int(0, list.length - 1)]!;

/** 照條件編一間房子；同一個 seed 永遠一樣 */
export function generate(
  seed: number,
  want: { mood: Mood; building: Building | 'any'; layout: Layout | 'any' },
): House {
  const r = createRandom(`house-listing-${seed}`);
  const { mood } = want;
  const homes = BUILDINGS.filter((b) => want.layout === 'any' || FITS[b].includes(want.layout));
  const building =
    want.building !== 'any'
      ? want.building
      : mood === 'cheap'
        ? one(
            r,
            homes.filter((b) => b !== 'tower' && b !== 'mansion').length
              ? homes.filter((b) => b !== 'tower' && b !== 'mansion')
              : homes,
          )
        : one(r, homes);
  const layout = want.layout !== 'any' ? want.layout : one(r, FITS[building]);
  const [lo, hi] = AREA[layout];
  const area = Math.round((lo + (hi - lo) * r.next()) * 10) / 10;
  const old =
    mood === 'cheap' || mood === 'haunted' || building === 'shophouse' || building === 'bungalow';
  const age = old ? r.int(26, 68) : r.int(1, 32);
  const haunted = mood === 'haunted';
  const k = (haunted ? 0.42 : mood === 'cheap' ? 0.62 : 1) * r.range(0.85, 1.2) * (1 - age / 160);
  const small = layout === 'share' ? 1.6 : layout === 'studio' ? 1.35 : 1;
  const rent = Math.max(1800, Math.round((area * RATE[building] * k * small) / 100) * 100);
  const wild = building === 'cabin' || building === 'mansion';
  const floor = FLOORS[building](r);
  const tags = [
    ...some(r, BANK.gear, r.int(3, 5)),
    ...some(r, mood === 'cozy' ? BANK.cozy : BANK.rules, 2),
    ...(haunted ? ['即可入住', '長期空屋'] : []),
  ];
  const strange = haunted ? some(r, ODDS, r.int(1, 2)) : [];
  const odd = ODDS.filter((o) => strange.includes(o));
  return {
    name: `${one(r, BANK.first)}${one(r, BANK.last[building])}`,
    building,
    light: haunted
      ? one(r, ['night', 'dusk', 'rain'] as const)
      : one(r, ['day', 'day', 'dusk'] as const),
    wall: one(r, WALLS[building]),
    figure: haunted && r.next() < 0.6,
    layout,
    flipX: r.next() < 0.5,
    flipY: false,
    odd,
    address: `${one(r, BANK.city)}${one(r, wild ? BANK.wild : BANK.road)} ${r.int(1, 240)} 號`,
    access: wild
      ? `${one(r, BANK.stop)}公車站步行 ${r.int(18, 55)} 分鐘`
      : `${one(r, BANK.station)}站步行 ${r.int(3, 19)} 分鐘`,
    area,
    age,
    floor,
    rent,
    fee: building === 'tower' ? r.int(8, 28) * 100 : r.next() < 0.4 ? r.int(2, 8) * 100 : 0,
    deposit: haunted ? r.int(0, 1) : 2,
    tags: tags.join('、'),
    agent: haunted ? one(r, BANK.sayHaunted) : one(r, mood === 'cozy' ? BANK.sayCozy : BANK.say),
    notice: haunted ? some(r, BANK.notice, 2).join('\n') : '',
    seed: r.int(1, 99999),
  };
}

export const initialDoc = (): HouseDoc => ({
  ...generate(28, { mood: 'haunted', building: 'walkup', layout: 'two' }),
  site: '有間租屋',
  unit: '元',
  accent: '#c2553a',
  contact: '有間租屋 青霧門市　03-000-0000',
  image: null,
  mood: 'haunted',
  wantBuilding: 'any',
  wantLayout: 'any',
});
export function normalize(raw: unknown): HouseDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    name: asText(d.name, f.name, 30),
    building: asOneOf(d.building, BUILDINGS, f.building),
    light: asOneOf(d.light, LIGHTS, f.light),
    wall: asHex(d.wall, f.wall),
    figure: asBool(d.figure, f.figure),
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    flipX: asBool(d.flipX, f.flipX),
    flipY: asBool(d.flipY, f.flipY),
    odd: Array.isArray(d.odd) ? ODDS.filter((o) => asArray(d.odd).includes(o)) : f.odd,
    address: asText(d.address, f.address, 60),
    access: asText(d.access, f.access, 60),
    area: asNumber(d.area, f.area, 1, 500),
    age: asInt(d.age, f.age, 0, 999),
    floor: asText(d.floor, f.floor, 40),
    rent: asInt(d.rent, f.rent, 0, 99_999_999),
    fee: asInt(d.fee, f.fee, 0, 9_999_999),
    deposit: asInt(d.deposit, f.deposit, 0, 12),
    tags: asText(d.tags, f.tags, 300),
    agent: asText(d.agent, f.agent, 400),
    notice: asText(d.notice, f.notice, 400),
    seed: asInt(d.seed, f.seed, 1, 99999),
    site: asText(d.site, f.site, 20),
    unit: asText(d.unit, f.unit, 6),
    accent: asHex(d.accent, f.accent),
    contact: asText(d.contact, f.contact, 60),
    image: asImageRef(d.image),
    mood: asOneOf(d.mood, MOODS, f.mood),
    wantBuilding: asOneOf(d.wantBuilding, ['any', ...BUILDINGS] as const, f.wantBuilding),
    wantLayout: asOneOf(d.wantLayout, ['any', ...LAYOUTS] as const, f.wantLayout),
  };
}
export const tool = createDocTool<HouseDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: HouseDoc) => [d.image?.id];
export const tagsOf = (h: Pick<House, 'tags'>): string[] =>
  h.tags
    .split(/[、,，\n]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 16);
export const layoutName = (h: Pick<House, 'layout'>): string => LAYOUT_LABEL[h.layout];
/** 搜尋結果裡的另外幾間（照這間的 seed） */
export const neighbours = (h: House, n: number): House[] => {
  const r = createRandom(`near-${h.seed}`);
  const seen: Building[] = [h.building];
  return Array.from({ length: n }, () => {
    const free = BUILDINGS.filter((b) => !seen.includes(b));
    const building = one(r, free.length ? free : BUILDINGS);
    seen.push(building);
    return {
      ...generate(r.int(1, 99999), {
        mood: r.next() < 0.5 ? 'plain' : 'cozy',
        building,
        layout: 'any',
      }),
      address: h.address.replace(/\d+ 號$/, `${r.int(1, 240)} 號`),
    };
  });
};
