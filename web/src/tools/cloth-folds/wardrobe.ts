/** 衣櫃：每一件是哪一種版、尺寸多少（規格 4.1）。純資料，加新衣服只改這裡。 */
import type { FabricId } from '@/core/cloth';
import {
  type CapeCut,
  type Made,
  type PantsCut,
  type ScarfCut,
  type SkirtCut,
  sewCape,
  sewPants,
  sewScarf,
  sewSkirt,
  sewTop,
  type Tailor,
  type TopCut,
} from './cut';

export const SLOT_IDS = ['top', 'bottom', 'outer', 'neck'] as const;
export type Slot = (typeof SLOT_IDS)[number];

type Cut =
  | ({ kind: 'top' } & TopCut)
  | ({ kind: 'skirt' } & SkirtCut)
  | ({ kind: 'pants' } & PantsCut)
  | ({ kind: 'cape' } & CapeCut)
  | ({ kind: 'scarf' } & ScarfCut);

export interface Garment {
  id: string;
  name: string;
  /** 給畫圖 AI 的英文 */
  en: string;
  slot: Slot;
  fabric: FabricId;
  /** 袖子最適合在手張開幾度時裁（0＝平舉） */
  down?: number;
  cut: Cut;
}
const TEE = { chest: 1.18, long: 0.16, flare: 0, armhole: 13, neck: [8, 8, 2] } as const;

export const GARMENTS: readonly Garment[] = [
  {
    id: 'tee',
    name: 'T 恤',
    en: 'T-shirt',
    slot: 'top',
    fabric: 'cotton',
    cut: { kind: 'top', ...TEE, sleeve: 0.38, cuff: 20 },
  },
  {
    id: 'tank',
    name: '背心',
    en: 'sleeveless tank top',
    slot: 'top',
    fabric: 'cotton',
    cut: { kind: 'top', ...TEE, chest: 1.1, sleeve: 0, cuff: 20, neck: [9.5, 11, 5] },
  },
  {
    id: 'shirt',
    name: '襯衫',
    en: 'long-sleeved collared shirt',
    slot: 'top',
    fabric: 'linen',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.2,
      long: 0.2,
      sleeve: 1.02,
      cuff: 13,
      cuffTight: 0.72,
      neck: [7.2, 6, 2],
      collar: 'fold',
    },
  },
  {
    id: 'turtle',
    name: '高領毛衣',
    en: 'turtleneck sweater',
    slot: 'top',
    fabric: 'knit',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.12,
      sleeve: 1.04,
      cuff: 11,
      cuffTight: 0.8,
      hemTight: 0.85,
      neck: [7.4, 4, 2],
      collar: 'roll',
    },
  },
  {
    id: 'sweat',
    name: '寬鬆衛衣',
    en: 'oversized sweatshirt',
    slot: 'top',
    fabric: 'knit',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.45,
      long: 0.2,
      armhole: 17,
      sleeve: 1.12,
      cuff: 17,
      cuffTight: 0.55,
      hemTight: 0.72,
    },
  },
  {
    id: 'hoodie',
    name: '連帽衣',
    en: 'hoodie with the hood down',
    slot: 'top',
    fabric: 'knit',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.36,
      long: 0.18,
      armhole: 16,
      sleeve: 1.1,
      cuff: 16,
      cuffTight: 0.58,
      hemTight: 0.75,
      neck: [7.5, 6, 2],
      collar: 'hood',
    },
  },
  {
    id: 'blouse',
    name: '泡泡袖上衣',
    en: 'blouse with billowy sleeves',
    slot: 'top',
    fabric: 'silk',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.25,
      long: 0.16,
      armhole: 13,
      sleeve: 1.12,
      cuff: 24,
      cuffTight: 0.34,
      neck: [9, 7, 2],
    },
  },
  {
    id: 'dress',
    name: '洋裝',
    en: 'short-sleeved dress with a flared skirt',
    slot: 'top',
    fabric: 'cotton',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.08,
      long: 0,
      sleeve: 0.3,
      cuff: 18,
      hemTight: 0.86,
      neck: [9, 8, 2],
      skirt: { full: 3, long: 0.62 },
    },
  },
  {
    id: 'gown',
    name: '長禮服',
    en: 'long sleeveless evening gown',
    slot: 'top',
    fabric: 'silk',
    cut: {
      kind: 'top',
      ...TEE,
      chest: 1.04,
      long: 0,
      sleeve: 0,
      cuff: 18,
      hemTight: 0.82,
      neck: [10, 12, 8],
      skirt: { full: 3.6, long: 1 },
    },
  },
  {
    id: 'kimono',
    name: '和服',
    en: 'kimono with wide sleeves and a waist sash',
    slot: 'top',
    fabric: 'cotton',
    down: 5,
    cut: {
      kind: 'top',
      chest: 1.2,
      long: 0.95,
      flare: 4,
      sleeve: 0.95,
      cuff: 42,
      armhole: 9,
      neck: [7, 8, 2],
      open: 'wrap',
      belt: 1.02,
      trim: 4,
    },
  },
  {
    id: 'robe',
    name: '法師長袍',
    en: 'long wizard robe with wide sleeves and a belt',
    slot: 'top',
    fabric: 'wool',
    down: 20,
    cut: {
      kind: 'top',
      chest: 1.25,
      long: 1,
      flare: 14,
      sleeve: 1,
      cuff: 30,
      armhole: 13,
      neck: [8, 6, 2],
      belt: 1.08,
      trim: 5,
    },
  },
  {
    id: 'gi',
    name: '道服上衣',
    en: 'martial arts gi jacket',
    slot: 'top',
    fabric: 'linen',
    down: 25,
    cut: {
      kind: 'top',
      chest: 1.2,
      long: 0.26,
      flare: 1,
      sleeve: 0.72,
      cuff: 20,
      armhole: 13,
      neck: [7, 8, 2],
      open: 'wrap',
      belt: 1.04,
      trim: 3.5,
    },
  },

  {
    id: 'skirt',
    name: '圓裙',
    en: 'flared skirt',
    slot: 'bottom',
    fabric: 'cotton',
    cut: { kind: 'skirt', long: 0.55, full: 3.5 },
  },
  {
    id: 'longskirt',
    name: '長圓裙',
    en: 'long flowing circle skirt',
    slot: 'bottom',
    fabric: 'silk',
    cut: { kind: 'skirt', long: 0.98, full: 5 },
  },
  {
    id: 'gather',
    name: '抽褶裙',
    en: 'gathered skirt',
    slot: 'bottom',
    fabric: 'cotton',
    cut: { kind: 'skirt', long: 0.6, full: 1.9 },
  },
  {
    id: 'pleats',
    name: '百褶裙',
    en: 'pleated skirt',
    slot: 'bottom',
    fabric: 'wool',
    cut: { kind: 'skirt', long: 0.46, full: 1, pleats: 20 },
  },
  {
    id: 'tight',
    name: '窄裙',
    en: 'pencil skirt',
    slot: 'bottom',
    fabric: 'wool',
    cut: { kind: 'skirt', long: 0.55, full: 1.22 },
  },
  {
    id: 'pants',
    name: '直筒褲',
    en: 'straight trousers',
    slot: 'bottom',
    fabric: 'cotton',
    cut: { kind: 'pants', long: 1, thigh: 1.15, hem: 21 },
  },
  {
    id: 'jeans',
    name: '牛仔褲',
    en: 'denim jeans',
    slot: 'bottom',
    fabric: 'denim',
    cut: { kind: 'pants', long: 1.03, thigh: 1.02, hem: 17 },
  },
  {
    id: 'jogger',
    name: '束口褲',
    en: 'baggy jogger pants gathered at the ankles',
    slot: 'bottom',
    fabric: 'cotton',
    cut: { kind: 'pants', long: 1.02, thigh: 1.4, hem: 24, hemTight: 0.5 },
  },
  {
    id: 'hakama',
    name: '袴（寬褲）',
    en: 'hakama wide-leg trousers',
    slot: 'bottom',
    fabric: 'linen',
    cut: { kind: 'pants', long: 0.97, thigh: 1.75, hem: 44 },
  },
  {
    id: 'shorts',
    name: '短褲',
    en: 'shorts',
    slot: 'bottom',
    fabric: 'cotton',
    cut: { kind: 'pants', long: 0.42, thigh: 1.2, hem: 27 },
  },

  {
    id: 'coat',
    name: '長外套',
    en: 'long open coat',
    slot: 'outer',
    fabric: 'wool',
    down: 35,
    cut: {
      kind: 'top',
      chest: 1.32,
      long: 0.72,
      flare: 6,
      sleeve: 1.04,
      cuff: 17,
      armhole: 14,
      neck: [8, 14, 2],
      open: 'open',
      collar: 'fold',
    },
  },
  {
    id: 'jacket',
    name: '短外套',
    en: 'open jacket',
    slot: 'outer',
    fabric: 'denim',
    down: 35,
    cut: {
      kind: 'top',
      chest: 1.32,
      long: 0.16,
      flare: 0,
      sleeve: 1.04,
      cuff: 16,
      armhole: 14,
      neck: [8, 12, 2],
      open: 'open',
      collar: 'fold',
    },
  },
  {
    id: 'haori',
    name: '羽織',
    en: 'haori worn over the shoulders with wide sleeves',
    slot: 'outer',
    fabric: 'cotton',
    down: 5,
    cut: {
      kind: 'top',
      chest: 1.4,
      long: 0.5,
      flare: 3,
      sleeve: 0.95,
      cuff: 40,
      armhole: 10,
      neck: [7.5, 10, 2],
      open: 'open',
      trim: 4,
    },
  },
  {
    id: 'cape',
    name: '披風',
    en: 'long flowing cape',
    slot: 'outer',
    fabric: 'wool',
    cut: { kind: 'cape', long: 0.92, fan: 165, round: 150 },
  },
  {
    id: 'cloak',
    name: '連帽斗篷',
    en: 'hooded cloak with the hood up',
    slot: 'outer',
    fabric: 'wool',
    cut: { kind: 'cape', long: 0.86, fan: 250, round: 300, hood: true },
  },
  {
    id: 'poncho',
    name: '短披肩',
    en: 'short shoulder cape',
    slot: 'outer',
    fabric: 'velvet',
    cut: { kind: 'cape', long: 0.3, fan: 300, round: 320 },
  },

  {
    id: 'scarf',
    name: '圍巾',
    en: 'scarf',
    slot: 'neck',
    fabric: 'knit',
    cut: { kind: 'scarf', tails: [42, 34], wide: 15, to: 'front' },
  },
  {
    id: 'streamer',
    name: '長飄帶',
    en: 'long flowing scarf trailing behind',
    slot: 'neck',
    fabric: 'chiffon',
    cut: { kind: 'scarf', tails: [110, 88], wide: 13, to: 'back' },
  },
];
export const garmentOf = (id: string): Garment | undefined => GARMENTS.find((g) => g.id === id);

export function sewGarment(t: Tailor, g: Garment, layer: number, long = 1): Made {
  const c = g.cut;
  switch (c.kind) {
    case 'top':
      return sewTop(
        t,
        c.skirt
          ? { ...c, skirt: { ...c.skirt, long: c.skirt.long * long } }
          : { ...c, long: c.long * long },
        layer,
      );
    case 'skirt':
      return sewSkirt(t, { ...c, long: c.long * long }, layer);
    case 'pants':
      return sewPants(t, { ...c, long: Math.min(1.08, c.long * long) }, layer);
    case 'cape':
      return sewCape(t, { ...c, long: c.long * long }, layer);
    case 'scarf':
      return sewScarf(t, { ...c, tails: [c.tails[0] * long, c.tails[1] * long] }, layer);
  }
}
/** 一起穿的時候，手張開幾度最合適 */
export const dressDown = (list: readonly Garment[]): number =>
  Math.min(40, ...list.map((g) => g.down ?? 40));
