/** 不列入復原的狀態：分頁、鏡頭、現在在畫面上做什麼；還有這次開頁的攝影棚。 */
import { createPreviewStore } from '@/core/storage';
import type { ClothSlot, GearSlot } from './avatar';
import { TOOL_ID } from './model';
import type { Trinket } from './salon';
import type { Camera3 } from './stage';
import type { Shot, Studio } from './studio';

export type TabId =
  | 'start'
  | 'body'
  | 'face'
  | 'hair'
  | 'wear'
  | 'gear'
  | 'pose'
  | 'scene'
  | 'output';
/** 在畫面上拖曳時做什麼：轉鏡頭、擺姿勢、弄頭髮 */
export type Mode = 'look' | 'pose' | 'hair';
export const HAIR_TOOLS = [
  'pick',
  'tie',
  'comb',
  'smooth',
  'pinch',
  'puff',
  'length',
  'cut',
  'trim',
  'dye',
  'add',
  'pluck',
  'trinket',
] as const;
export type HairTool = (typeof HAIR_TOOLS)[number];
/** 有圓圈的筆刷；後面四個按著不動也會一直作用 */
export const HOLD_TOOLS = ['smooth', 'pinch', 'puff', 'length'] as const;
export type HoldTool = (typeof HOLD_TOOLS)[number];
export const isHold = (t: HairTool): t is HoldTool => (HOLD_TOOLS as readonly string[]).includes(t);
export const hasRing = (t: HairTool): boolean => t === 'comb' || t === 'tie' || isHold(t);
export type OutputKind = 'image' | 'moods' | 'motion' | 'making' | 'model';
interface View {
  tab: TabId;
  mode: Mode;
  output: OutputKind;
  /** null＝還沒取過景 */
  cam: Camera3 | null;
  shot: Shot;
  play: boolean;
  tool: HairTool;
  /** 選到的那一縷 */
  lock: string;
  /** 綁：抓了哪幾縷、選到的那一個綁好的 */
  grab: string[];
  knot: string;
  /** 選到的那一個髮飾；沒有選時，下一個要別的 */
  trinket: string;
  charm: Pick<Trinket, 'kind' | 'a' | 'b' | 'size'>;
  /** 左右一起 */
  twin: boolean;
  /** 梳子、剪刀的大小（px） */
  brush: number;
  /** 筆刷多用力（%） */
  force: number;
  /** 反過來：蓬鬆變壓平、變長變成變短、抓變成放掉 */
  flip: boolean;
  dye: string;
  slot: ClothSlot;
  gear: GearSlot;
  follow: boolean;
  /** making＝在做衣服 */
  busy: boolean;
  look: { ready: boolean; failed: boolean };
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'start',
  mode: 'look',
  output: 'image',
  cam: null,
  shot: 'full',
  play: false,
  tool: 'pick',
  lock: '',
  grab: [],
  knot: '',
  trinket: '',
  charm: { kind: 'flower', a: '#c8404c', b: '#f3d9a4', size: 100 },
  twin: true,
  brush: 60,
  force: 50,
  flip: false,
  dye: '#e85a8a',
  slot: 'top',
  gear: 'hat',
  follow: true,
  busy: true,
  look: { ready: false, failed: false },
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let studio: Studio | null = null;
export const getStudio = (): Studio | null => studio;
export const setStudio = (s: Studio | null): void => {
  studio = s;
};
/** 匯出中：預覽先不要畫，不然兩邊會搶畫布的大小 */
export const lease = { busy: false };
