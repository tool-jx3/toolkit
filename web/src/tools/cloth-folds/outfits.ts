/** 一整套（規格 4.3）：衣服、顏色與最好看的姿勢。純資料。 */
import type { ClothDoc, Worn } from './model';
import { wornOf } from './model';
import { SLOT_IDS, type Slot } from './wardrobe';

type Bit = { id: string } & Partial<Omit<Worn, 'garment'>>;
export interface Outfit {
  id: string;
  name: string;
  tags: readonly string[];
  wear: Partial<Record<Slot, Bit>>;
  tuck?: boolean;
  pose: string;
  /** 建議的風 */
  wind?: number;
}
export const OUTFITS: readonly Outfit[] = [
  {
    id: 'school',
    name: '制服',
    tags: ['現代'],
    tuck: true,
    pose: 'contrapposto',
    wear: {
      top: { id: 'shirt', color: '#eef0f2', trim: '#3f5f94' },
      bottom: { id: 'pleats', color: '#3c4a66' },
    },
  },
  {
    id: 'street',
    name: '連帽衣與束口褲',
    tags: ['現代'],
    pose: 'pockets',
    wear: { top: { id: 'hoodie', color: '#c9614a' }, bottom: { id: 'jogger', color: '#4d525c' } },
  },
  {
    id: 'detective',
    name: '偵探',
    tags: ['現代'],
    tuck: true,
    pose: 'magnifier',
    wear: {
      top: { id: 'shirt', color: '#e9e4d8', trim: '#e9e4d8' },
      bottom: { id: 'pants', color: '#4c4540' },
      outer: { id: 'coat', color: '#a98a5f', trim: '#8c6f49' },
    },
  },
  {
    id: 'casual',
    name: 'T 恤與牛仔褲',
    tags: ['現代'],
    pose: 'crossed',
    wear: { top: { id: 'tee', color: '#e7e2d8' }, bottom: { id: 'jeans', color: '#4f6d96' } },
  },
  {
    id: 'winter',
    name: '毛衣與長裙',
    tags: ['現代'],
    tuck: true,
    pose: 'clasp',
    wear: {
      top: { id: 'turtle', color: '#d8c3a5' },
      bottom: { id: 'longskirt', color: '#7a4b45', fabric: 'wool' },
    },
  },
  {
    id: 'dress',
    name: '洋裝',
    tags: ['現代'],
    pose: 'spin',
    wear: { top: { id: 'dress', color: '#d98f9c', trim: '#f2dfe2' } },
  },
  {
    id: 'gown',
    name: '長禮服',
    tags: ['現代'],
    pose: 'curtsy',
    wear: { top: { id: 'gown', color: '#5a3f7d', trim: '#cdb9e6' } },
  },
  {
    id: 'wizard',
    name: '法師',
    tags: ['奇幻'],
    pose: 'staff-raise',
    wear: { top: { id: 'robe', color: '#41507a', trim: '#c8a64b' } },
  },
  {
    id: 'adventurer',
    name: '披風冒險者',
    tags: ['奇幻'],
    pose: 'hero',
    wind: 28,
    wear: {
      top: { id: 'blouse', color: '#e6ddc8', trim: '#e6ddc8' },
      bottom: { id: 'pants', color: '#6b5239' },
      outer: { id: 'cape', color: '#8e3b36', trim: '#5e2320' },
    },
  },
  {
    id: 'hooded',
    name: '斗篷旅人',
    tags: ['奇幻'],
    pose: 'lantern',
    wear: {
      top: { id: 'tee', color: '#b9a98c' },
      bottom: { id: 'pants', color: '#5b5348' },
      outer: { id: 'cloak', color: '#55664f', trim: '#39452f' },
    },
  },
  {
    id: 'magical',
    name: '短披肩與圓裙',
    tags: ['奇幻'],
    tuck: true,
    pose: 'magical-girl',
    wear: {
      top: { id: 'blouse', color: '#f4eef2', trim: '#f4eef2' },
      bottom: { id: 'skirt', color: '#e79ab6' },
      outer: { id: 'poncho', color: '#8f6bc0', trim: '#f0d36b' },
    },
  },
  {
    id: 'kimono',
    name: '和服',
    tags: ['和風'],
    pose: 'prayer',
    wear: { top: { id: 'kimono', color: '#6f86ad', trim: '#ad4a4a' } },
  },
  {
    id: 'samurai',
    name: '劍士',
    tags: ['和風'],
    tuck: true,
    pose: 'iai',
    wear: {
      top: { id: 'gi', color: '#e7e3d9', trim: '#e7e3d9' },
      bottom: { id: 'hakama', color: '#39435c' },
    },
  },
  {
    id: 'haori',
    name: '羽織',
    tags: ['和風'],
    tuck: true,
    pose: 'sword-mid',
    wear: {
      top: { id: 'gi', color: '#d9d4c8', trim: '#d9d4c8' },
      bottom: { id: 'hakama', color: '#4a4a52' },
      outer: { id: 'haori', color: '#4f8077', trim: '#2f4d48' },
    },
  },
  {
    id: 'ninja',
    name: '忍者',
    tags: ['和風'],
    pose: 'ninja-run',
    wind: 45,
    wear: {
      top: { id: 'turtle', color: '#3f4450', fabric: 'cotton' },
      bottom: { id: 'jogger', color: '#33363f' },
      neck: { id: 'streamer', color: '#c2453b' },
    },
  },
  {
    id: 'scarf',
    name: '圍巾與外套',
    tags: ['現代'],
    pose: 'walk',
    wind: 18,
    wear: {
      top: { id: 'sweat', color: '#dcd3c4' },
      bottom: { id: 'jeans', color: '#3f4c63' },
      neck: { id: 'scarf', color: '#b5483c' },
    },
  },
];
export const outfitOf = (id: string): Outfit | undefined => OUTFITS.find((o) => o.id === id);
/** 換上一整套（沒寫到的格子就不穿） */
export function wearOutfit(d: ClothDoc, o: Outfit): void {
  d.mode = 'figure';
  d.tuck = !!o.tuck;
  d.wear = Object.fromEntries(
    SLOT_IDS.map((slot) => {
      const b = o.wear[slot];
      const base = wornOf(slot, b?.id ?? '');
      return [slot, b ? { ...base, ...b, garment: b.id, id: undefined } : base];
    }),
  ) as ClothDoc['wear'];
  for (const slot of SLOT_IDS) delete (d.wear[slot] as { id?: unknown }).id;
  d.wind.power = o.wind ?? 0;
}
export const wearing = (d: Pick<ClothDoc, 'wear'>): string | null =>
  OUTFITS.find((o) => SLOT_IDS.every((s) => (o.wear[s]?.id ?? '') === d.wear[s].garment))?.id ??
  null;
