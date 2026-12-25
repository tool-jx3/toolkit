/** 範本：一件衣服的樣子、布料與顏色。身體的尺寸照使用者現在的，只有人和娃娃不同時才換。 */
import type { FabricId } from '@/core/cloth';
import { BASE, type Design, EASE, settle } from './design';
import { type Print, type SewDoc, usualAllow } from './model';
import { DEFAULT_SIZE, isToy, type Who } from './sizes';

export interface Sample {
  id: string;
  name: string;
  who: Who;
  d: Partial<Design>;
  fabric: FabricId;
  color: string;
  print?: Print;
  ink?: string;
  repeat?: number;
  /** 領子、袖口、腰頭的另一塊布 */
  trim?: string;
}
const slim = { fit: 'slim', ease: EASE.slim } as const;
const loose = { fit: 'loose', ease: EASE.loose } as const;
export const SAMPLES: readonly Sample[] = [
  { id: 'shirt', name: '基本襯衫', who: 'woman', d: {}, fabric: 'cotton', color: '#d5e0ec' },
  {
    id: 'maid',
    name: '小圓領洋裝',
    who: 'woman',
    d: {
      ...slim,
      collar: 'peter',
      open: 'back',
      skirt: 'flare',
      skirtLong: 58,
      sleeve: 'puff',
      sleeveLong: 24,
      cuff: 'band',
    },
    fabric: 'cotton',
    color: '#3a4257',
    trim: '#f1ede2',
  },
  {
    id: 'sailor',
    name: '水手服上衣',
    who: 'woman',
    d: { neck: 'v', collar: 'sailor', open: 'pull', long: 16, sleeve: 'plain', cuff: 'band' },
    fabric: 'cotton',
    color: '#f0eee8',
    trim: '#33456b',
  },
  {
    id: 'pleats',
    name: '百褶裙',
    who: 'woman',
    d: { kind: 'skirt', skirt: 'pleat', skirtFull: 110, skirtLong: 48 },
    fabric: 'wool',
    color: '#c7ccd6',
    print: 'plaid',
    ink: '#3b4a6b',
    repeat: 9,
  },
  {
    id: 'peasant',
    name: '中世紀抽皺衫',
    who: 'woman',
    d: {
      collar: 'none',
      neckWide: 40,
      neckDeep: 25,
      chest: 'gather',
      chestFull: 170,
      open: 'slit',
      ...loose,
      long: 26,
      sleeve: 'bishop',
      cuff: 'ruffle',
    },
    fabric: 'linen',
    color: '#e6dcc6',
  },
  {
    id: 'tavern',
    name: '酒館洋裝',
    who: 'woman',
    d: {
      neck: 'square',
      neckDeep: 30,
      collar: 'none',
      open: 'zip',
      ...slim,
      skirt: 'gather',
      skirtFull: 200,
      skirtLong: 82,
      sleeve: 'puff',
      sleeveLong: 38,
      cuff: 'elastic',
    },
    fabric: 'linen',
    color: '#8d5a45',
  },
  {
    id: 'wizard',
    name: '巫師長袍',
    who: 'man',
    d: { collar: 'hood', open: 'zip', ...loose, long: 88, flare: 60, sleeve: 'bell', cuff: 'hem' },
    fabric: 'wool',
    color: '#3d3a5c',
  },
  {
    id: 'priest',
    name: '神官長衣',
    who: 'man',
    d: { collar: 'stand', open: 'front', long: 84, flare: 40, sleeve: 'plain', cuff: 'band' },
    fabric: 'cotton',
    color: '#e8e5de',
    trim: '#a88b4a',
  },
  {
    id: 'cloak',
    name: '冒險者披風',
    who: 'man',
    d: { kind: 'cape', capeNeck: 'hood', capeFull: 75, capeLong: 72 },
    fabric: 'wool',
    color: '#4d5b45',
  },
  {
    id: 'lantern',
    name: '肩襠燈籠袖上衣',
    who: 'woman',
    d: {
      collar: 'peter',
      open: 'back',
      chest: 'yoke',
      chestFull: 170,
      long: 14,
      sleeve: 'lantern',
      cuff: 'band',
    },
    fabric: 'cotton',
    color: '#dfe5ea',
    print: 'stripe',
    ink: '#8fa6bf',
    repeat: 1.6,
    trim: '#f4f1ea',
  },
  {
    id: 'tiers',
    name: '荷葉領蛋糕裙洋裝',
    who: 'woman',
    d: {
      collar: 'ruffle',
      open: 'zip',
      ...slim,
      skirt: 'tier',
      skirtFull: 150,
      skirtLong: 66,
      sleeve: 'plain',
      sleeveLong: 30,
      cuff: 'ruffle',
    },
    fabric: 'cotton',
    color: '#e7c7cc',
  },
  {
    id: 'circle',
    name: '圓裙',
    who: 'woman',
    d: { kind: 'skirt', skirt: 'flare', skirtFull: 100, skirtLong: 60 },
    fabric: 'cotton',
    color: '#b4443c',
    print: 'dots',
    ink: '#f4ead8',
    repeat: 4,
  },
  {
    id: 'trousers',
    name: '直筒長褲',
    who: 'man',
    d: { kind: 'pants', legs: 'straight', waist: 'band' },
    fabric: 'cotton',
    color: '#4b505c',
  },
  {
    id: 'bloomer',
    name: '燈籠褲',
    who: 'child',
    d: { kind: 'pants', legs: 'bloomer', legLong: 52, waist: 'elastic' },
    fabric: 'cotton',
    color: '#c9b48c',
  },
  {
    id: 'dollsailor',
    name: '娃娃水手洋裝',
    who: 'doll',
    d: {
      neck: 'v',
      collar: 'sailor',
      open: 'zip',
      ...slim,
      skirt: 'gather',
      skirtFull: 190,
      skirtLong: 40,
      sleeve: 'puff',
      sleeveLong: 30,
      cuff: 'band',
    },
    fabric: 'cotton',
    color: '#f0eee8',
    trim: '#5b7ea6',
  },
  {
    id: 'plushhood',
    name: '布偶連帽上衣',
    who: 'plush',
    d: { collar: 'hood', open: 'zip', long: 40, sleeve: 'plain', cuff: 'band' },
    fabric: 'knit',
    color: '#d9a441',
  },
];
export const designOf = (s: Sample): Design => settle({ ...BASE, ...s.d });
/** 換成範本。填過自己的尺寸就留著身體，只有人和娃娃互換時才改 */
export function applySample(d: SewDoc, s: Sample): void {
  const mine = Object.keys(d.own).length > 0 && isToy(d.who) === isToy(s.who);
  if (d.who !== s.who && !mine) {
    d.who = s.who;
    d.size = DEFAULT_SIZE[s.who];
    d.own = {};
    d.allow = usualAllow(s.who);
  }
  d.name = s.name;
  d.d = designOf(s);
  d.fabric = s.fabric;
  d.color = s.color;
  d.print = s.print ?? 'solid';
  if (s.ink) d.ink = s.ink;
  if (s.repeat) d.repeat = isToy(d.who) ? s.repeat / 3 : s.repeat;
  d.two = !!s.trim;
  if (s.trim) d.trim = s.trim;
}
