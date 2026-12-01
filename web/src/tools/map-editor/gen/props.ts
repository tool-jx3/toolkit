/**
 * 擺設 → 地圖編輯器的裝飾圖章：用哪一個圖章、預設大小（格）、怎麼放進那個大小、改成什麼顏色。
 * - 拉伸：本站畫的平面擺設（俯視，`decors/` 裡分類是 plan 的），拉到擺設的寬 × 高；
 * - 等比：沿用既有的圖示（床、書桌、寶箱…），縮放到放得進擺設的大小、置中。
 * 預設大小的數字參考 eugea-map-maker 的物件定義（MIT）。
 */
import type { PropKind } from './types';

export interface StampSpec {
  /** 裝飾圖章的 id */
  decor: string;
  /** 預設的寬、深（格；擺設的正面朝下時） */
  w: number;
  h: number;
  /** 拉伸或等比 */
  fit: 'stretch' | 'contain';
  /** 改色（F124 的填色） */
  fill: string;
}

const PAINT = {
  wood: '#5b3d24',
  pale: '#6b4a2b',
  stone: '#625d55',
  iron: '#3a3a3a',
} as const;

/** [擺設, 圖章, 寬, 深, 拉伸／等比, 顏色] */
type Row = readonly [PropKind, string, number, number, 'stretch' | 'contain', string];

const ROWS: readonly Row[] = [
  ['door', 'door-top', 1, 0.28, 'stretch', PAINT.pale],
  ['window', 'window', 1, 0.2, 'stretch', '#86a9bf'],
  ['stairs', 'stairs', 1, 2, 'contain', PAINT.wood],
  ['ladder', 'ladder', 0.6, 1, 'contain', PAINT.wood],
  ['table', 'table', 2, 1, 'stretch', PAINT.wood],
  ['round-table', 'table-round', 2, 2, 'stretch', PAINT.wood],
  ['chair', 'chair', 1, 1, 'stretch', PAINT.wood],
  ['bench', 'bench', 2, 0.6, 'stretch', PAINT.wood],
  ['bed', 'bed', 1, 2, 'contain', PAINT.wood],
  ['double-bed', 'bed', 2, 2, 'contain', PAINT.wood],
  ['chest', 'chest', 1, 1, 'contain', PAINT.wood],
  ['barrel', 'barrel', 1, 1, 'contain', PAINT.wood],
  ['keg', 'barrel', 1.4, 0.9, 'contain', PAINT.wood],
  ['crate', 'crate', 1, 1, 'stretch', PAINT.wood],
  ['sacks', 'sacks', 1, 1, 'stretch', '#a68b5b'],
  ['rug', 'rug', 2, 3, 'stretch', '#8c2d3f'],
  ['hearth', 'fireplace', 2, 1, 'contain', PAINT.stone],
  ['bar', 'counter', 4, 0.8, 'stretch', PAINT.wood],
  ['stool', 'stool', 0.5, 0.5, 'stretch', PAINT.wood],
  ['shelf', 'shelf', 2, 0.5, 'stretch', PAINT.wood],
  ['wardrobe', 'wardrobe', 1.5, 0.7, 'stretch', PAINT.wood],
  ['desk', 'desk', 1.6, 0.9, 'contain', PAINT.wood],
  ['worktable', 'worktable', 2, 0.9, 'stretch', PAINT.wood],
  ['cauldron', 'cauldron', 1, 1, 'stretch', PAINT.iron],
  ['oven', 'oven', 1.5, 1.5, 'stretch', PAINT.stone],
  ['candles', 'candelabra', 0.6, 0.6, 'stretch', '#b8902a'],
  ['anvil', 'anvil', 1, 0.7, 'stretch', PAINT.iron],
  ['forge', 'forge', 1.5, 1.5, 'stretch', PAINT.stone],
  ['rack', 'weapon-rack', 1.6, 0.5, 'stretch', PAINT.iron],
  ['altar', 'altar', 2, 1, 'stretch', PAINT.stone],
  ['pew', 'pew', 3, 0.8, 'stretch', PAINT.wood],
  ['lectern', 'lectern', 0.8, 0.8, 'stretch', PAINT.wood],
  ['statue', 'statue', 1, 1, 'stretch', PAINT.stone],
  ['hay', 'haystack', 1, 1, 'stretch', '#b8943f'],
  ['trough', 'trough', 2, 0.6, 'stretch', PAINT.pale],
  ['cart', 'cart', 1.6, 2.4, 'stretch', PAINT.wood],
  ['fence', 'fence', 2, 0.4, 'stretch', PAINT.wood],
  ['well', 'well', 1, 1, 'stretch', PAINT.stone],
  ['fountain', 'fountain', 2, 2, 'stretch', '#6d7a85'],
  ['stall', 'stall', 2, 1.6, 'stretch', '#9a4434'],
  ['signpost', 'signpost', 1, 1, 'stretch', PAINT.wood],
  ['lantern', 'lantern', 0.6, 0.6, 'stretch', '#c99a2e'],
  ['bridge', 'bridge', 2, 3, 'stretch', PAINT.pale],
  ['grave', 'gravestone', 1, 0.5, 'stretch', PAINT.stone],
  ['veg-patch', 'garden', 3, 2, 'stretch', '#4f6f2c'],
  ['pot-plant', 'plant-pot', 0.6, 0.6, 'stretch', '#3f6a2a'],
  ['logs', 'wood-pile', 1.5, 0.8, 'contain', PAINT.pale],
  ['shrub', 'bush', 1, 1, 'stretch', '#3f6e2e'],
  ['flowerbed', 'flowers', 1, 1, 'stretch', '#b8587a'],
  ['tree', 'tree-round', 2, 2, 'stretch', '#35612a'],
  ['conifer', 'tree-pine', 2, 2, 'contain', '#264a22'],
  ['stone-gate', 'city-gate', 4, 1.6, 'stretch', PAINT.stone],
  ['wood-gate', 'palisade-gate', 3, 0.8, 'stretch', PAINT.wood],
];

export const STAMPS: Readonly<Record<PropKind, StampSpec>> = Object.fromEntries(
  ROWS.map(([kind, decor, w, h, fit, fill]) => [kind, { decor, w, h, fit, fill }]),
) as Record<PropKind, StampSpec>;

/**
 * 本站畫的平面擺設（俯視；`decors/<id>.svg`，裝飾面板的「平面擺設」分類）：id 與名稱。
 * 畫法照既有的圖章（單色 #505050 的形狀、`<title>` 是名稱），正面朝下。
 */
export const PLAN_DECORS: readonly { id: string; name: string }[] = [
  { id: 'door-top', name: '房門' },
  { id: 'window', name: '窗戶' },
  { id: 'counter', name: '吧台' },
  { id: 'stool', name: '凳子' },
  { id: 'table', name: '餐桌' },
  { id: 'table-round', name: '圓桌' },
  { id: 'chair', name: '椅子' },
  { id: 'bench', name: '長凳' },
  { id: 'candelabra', name: '燭台' },
  { id: 'rug', name: '地毯' },
  { id: 'wardrobe', name: '衣櫃' },
  { id: 'shelf', name: '層架' },
  { id: 'worktable', name: '工作台' },
  { id: 'cauldron', name: '大鍋' },
  { id: 'oven', name: '烤爐' },
  { id: 'crate', name: '木箱' },
  { id: 'sacks', name: '麻袋' },
  { id: 'anvil', name: '鐵砧' },
  { id: 'forge', name: '鍛爐' },
  { id: 'weapon-rack', name: '武器架' },
  { id: 'altar', name: '祭壇' },
  { id: 'pew', name: '長椅' },
  { id: 'lectern', name: '講經台' },
  { id: 'statue', name: '雕像' },
  { id: 'haystack', name: '乾草堆' },
  { id: 'trough', name: '水槽' },
  { id: 'cart', name: '推車' },
  { id: 'fence', name: '柵欄' },
  { id: 'well', name: '水井' },
  { id: 'fountain', name: '噴泉' },
  { id: 'stall', name: '攤位' },
  { id: 'signpost', name: '路標' },
  { id: 'lantern', name: '街燈' },
  { id: 'bridge', name: '橋' },
  { id: 'gravestone', name: '墓碑' },
  { id: 'garden', name: '菜園' },
  { id: 'plant-pot', name: '盆栽' },
  { id: 'bush', name: '灌木' },
  { id: 'flowers', name: '花叢' },
  { id: 'tree-round', name: '闊葉樹' },
  { id: 'city-gate', name: '城門' },
  { id: 'palisade-gate', name: '柵門' },
];
