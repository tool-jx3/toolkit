/**
 * 擺設 → 地圖編輯器的裝飾圖章：用哪一個圖章、預設大小（格）、怎麼放進那個大小。
 * - stretch：本站畫的平面擺設（俯視，`decors/` 裡 genre 是 plan 的），拉伸到擺設的大小；
 * - contain：沿用既有的圖示（床、書桌、寶箱…），等比縮放到放得進擺設的大小、置中。
 * 預設大小參考 eugea-map-maker 的 props.ts、furniture.ts（MIT）。
 */
import type { PropKind } from './types';

export interface PropDef {
  decor: string;
  w: number;
  h: number;
  fit: 'stretch' | 'contain';
  /** 圖章的改色（F124 的填色；木頭、石頭、植物…） */
  fill: string;
}

const WOOD = '#5b3d24';
const LIGHT_WOOD = '#6b4a2b';
const STONE = '#625d55';
const IRON = '#3a3a3a';
const s = (decor: string, w: number, h: number, fill = WOOD): PropDef => ({
  decor,
  w,
  h,
  fit: 'stretch',
  fill,
});
const c = (decor: string, w: number, h: number, fill = WOOD): PropDef => ({
  decor,
  w,
  h,
  fit: 'contain',
  fill,
});

export const PROP_DEFS: Readonly<Record<PropKind, PropDef>> = {
  door: s('door-top', 1, 0.28, LIGHT_WOOD),
  window: s('window', 1, 0.2, '#86a9bf'),
  stairs: c('stairs', 1, 2),
  ladder: c('ladder', 0.6, 1),
  table: s('table', 2, 1),
  tableRound: s('table-round', 2, 2),
  chair: s('chair', 1, 1),
  bench: s('bench', 2, 0.6),
  bed: c('bed', 1, 2),
  bedDouble: c('bed', 2, 2),
  chest: c('chest', 1, 1),
  barrel: c('barrel', 1, 1),
  cask: c('barrel', 1.4, 0.9),
  crate: s('crate', 1, 1),
  sacks: s('sacks', 1, 1, '#a68b5b'),
  rug: s('rug', 2, 3, '#8c2d3f'),
  fireplace: c('fireplace', 2, 1, STONE),
  counter: s('counter', 4, 0.8),
  stool: s('stool', 0.5, 0.5),
  shelf: s('shelf', 2, 0.5),
  wardrobe: s('wardrobe', 1.5, 0.7),
  desk: c('desk', 1.6, 0.9),
  worktable: s('worktable', 2, 0.9),
  workbench: s('worktable', 2, 0.9),
  cauldron: s('cauldron', 1, 1, IRON),
  oven: s('oven', 1.5, 1.5, STONE),
  candelabra: s('candelabra', 0.6, 0.6, '#b8902a'),
  anvil: s('anvil', 1, 0.7, IRON),
  forge: s('forge', 1.5, 1.5, STONE),
  weaponRack: s('weapon-rack', 1.6, 0.5, IRON),
  altar: s('altar', 2, 1, STONE),
  pew: s('pew', 3, 0.8),
  lectern: s('lectern', 0.8, 0.8),
  statue: s('statue', 1, 1, STONE),
  haystack: s('haystack', 1, 1, '#b8943f'),
  trough: s('trough', 2, 0.6, LIGHT_WOOD),
  cart: s('cart', 1.6, 2.4),
  fence: s('fence', 2, 0.4),
  well: s('well', 1, 1, STONE),
  fountain: s('fountain', 2, 2, '#6d7a85'),
  stall: s('stall', 2, 1.6, '#9a4434'),
  signpost: s('signpost', 1, 1),
  lantern: s('lantern', 0.6, 0.6, '#c99a2e'),
  bridge: s('bridge', 2, 3, LIGHT_WOOD),
  gravestone: s('gravestone', 1, 0.5, STONE),
  garden: s('garden', 3, 2, '#4f6f2c'),
  plantPot: s('plant-pot', 0.6, 0.6, '#3f6a2a'),
  woodpile: c('wood-pile', 1.5, 0.8, LIGHT_WOOD),
  bush: s('bush', 1, 1, '#3f6e2e'),
  flowers: s('flowers', 1, 1, '#b8587a'),
  tree: s('tree-round', 2, 2, '#35612a'),
  pine: c('tree-pine', 2, 2, '#264a22'),
  cityGate: s('city-gate', 4, 1.6, STONE),
  palisadeGate: s('palisade-gate', 3, 0.8),
};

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

/** 擺設 → 圖章與大小（沒給 w、h 時用預設大小） */
export function propDef(kind: PropKind): PropDef {
  return PROP_DEFS[kind];
}
