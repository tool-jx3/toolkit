import type { KindId } from './kinds';
import type { Recipe } from './make';

/** 現成的組合：材質＋老舊的程度（光影、尺寸不動） */
export interface Preset {
  id: string;
  label: string;
  kind: KindId;
  set?: Partial<Recipe>;
}
export const PRESETS: readonly Preset[] = [
  { id: 'dungeon', label: '地城石板', kind: 'flagstone', set: { wear: 30, dirt: 40, crack: 35 } },
  {
    id: 'ruin',
    label: '長青苔的牆',
    kind: 'ashlar',
    set: { moss: 55, dirt: 30, crack: 40, wear: 25 },
  },
  { id: 'rainy', label: '雨後的石子路', kind: 'cobble', set: { wet: 60, dirt: 20 } },
  { id: 'alley', label: '舊紅磚', kind: 'brick', set: { wear: 45, dirt: 50, crack: 20 } },
  { id: 'cabin', label: '小屋地板', kind: 'planks', set: { wear: 35, dirt: 20 } },
  {
    id: 'deck',
    label: '泡過水的甲板',
    kind: 'planks',
    set: { wet: 55, moss: 30, dirt: 45, colors: ['#8d8471', '#5f5a4e', '#1e1b17'] },
  },
  { id: 'palace', label: '宮殿大理石', kind: 'marble' },
  {
    id: 'bath',
    label: '荒廢的澡堂',
    kind: 'tiles',
    set: { dirt: 60, crack: 45, moss: 25, wear: 20 },
  },
  {
    id: 'lab',
    label: '廢棄實驗室',
    kind: 'tiles',
    set: { colors: ['#dfe4e2', '#cfd8d6', '#7d8583'], dirt: 65, crack: 35, dirtColor: '#5a3a26' },
  },
  { id: 'bunker', label: '地下碉堡', kind: 'concrete', set: { crack: 50, dirt: 45, wet: 25 } },
  {
    id: 'ship',
    label: '太空船地板',
    kind: 'panel',
    set: { colors: ['#69737f', '#4a525d', '#5fe0ff'], wear: 25 },
  },
  { id: 'wreck', label: '沉船鐵板', kind: 'rust', set: { wet: 40, moss: 25 } },
  {
    id: 'factory',
    label: '工廠走道',
    kind: 'tread',
    set: { wear: 40, dirt: 45, dirtColor: '#2e2620' },
  },
  { id: 'volcano', label: '火山口', kind: 'lava' },
  { id: 'tundra', label: '結冰的湖', kind: 'ice', set: { crack: 30 } },
  {
    id: 'swamp',
    label: '沼澤',
    kind: 'dirt',
    set: { wet: 80, moss: 55, colors: ['#6b6243', '#423c2a', '#8c8465'] },
  },
  {
    id: 'dragon',
    label: '黑龍的鱗',
    kind: 'scales',
    set: { colors: ['#4a4558', '#1d1a26', '#08070c'] },
  },
  { id: 'beast', label: '活著的牆', kind: 'flesh', set: { wet: 40 } },
  {
    id: 'cave',
    label: '水晶洞',
    kind: 'crystal',
    set: { colors: ['#8fd6ee', '#2a6f9e', '#effcff'] },
  },
  { id: 'map', label: '舊地圖的紙', kind: 'paper', set: { dirt: 25, dirtColor: '#7a5228' } },
];
