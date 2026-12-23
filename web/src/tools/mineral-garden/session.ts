/** 不列入復原的狀態：目前的分頁、鏡頭、種到一半的礦石、圖鑑收集到什麼；還有這次開頁的 3D 引擎。 */
import { createPreviewStore } from '@/core/storage';
import type { GemEngine, GemView } from './engine';
import { type GrowKit, growKit } from './grow';
import { TOOL_ID } from './model';
import type { FeedId, SeedId } from './species';

export const grow: GrowKit = growKit();

export type TabId = 'grow' | 'book' | 'shape' | 'light' | 'card' | 'output';
export type OutputKind = 'view' | 'card' | 'model' | 'play';
export const HOME: GemView = { yaw: 24, pitch: 17, zoom: 1.15 };

export interface Plant {
  seed: SeedId;
  feeds: FeedId[];
  /** 這一顆的排法 */
  roll: number;
  days: number;
  done: boolean;
}
export interface Found {
  id: string;
  times: number;
  best: number;
}
interface View {
  tab: TabId;
  output: OutputKind;
  look: GemView;
  spin: boolean;
  animate: boolean;
  plant: Plant | null;
  found: Found[];
  /** 圖鑑全部翻開 */
  open: boolean;
  /** 圖鑑裡正在看的 */
  peek: string;
  days: number;
}
const calm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'grow',
  output: 'view',
  look: HOME,
  spin: !calm,
  animate: !calm,
  plant: null,
  found: [],
  open: false,
  peek: '',
  days: 5,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 還沒收成之前長到多少 */
export const growthOf = (p: Plant): number =>
  p.done ? 1 : 0.16 + 0.68 * (p.feeds.length / Math.max(1, p.days));

let engine: GemEngine | null = null;
export const getEngine = (): GemEngine | null => engine;
export const setEngine = (e: GemEngine | null): void => {
  engine = e;
};
/** 匯出中：預覽先不要畫，不然兩邊會搶畫布的大小 */
export const lease = { busy: false };
/** 揭曉的光芒從什麼時候開始（performance.now） */
export const reveal = { at: -1e9 };
export const REVEAL_MS = 2600;
export const burstAt = (now: number): number => {
  const t = (now - reveal.at) / REVEAL_MS;
  return t < 0 || t >= 1 ? 0 : t < 0.18 ? t / 0.18 : (1 - (t - 0.18) / 0.82) ** 1.5;
};
