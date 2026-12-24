/** 不列入復原的狀態：目前的分頁、選到哪一顆；還有這次開頁的引擎。 */
import { createPreviewStore } from '@/core/storage';
import type { RollEngine } from './engine';
import { TOOL_ID } from './model';

export const TABS = ['samples', 'gem', 'entry', 'paper', 'light', 'text', 'output'] as const;
export type TabId = (typeof TABS)[number];
interface View {
  tab: TabId;
  /** 選到哪一顆 */
  gem: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, { tab: 'samples', gem: '' });
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export interface Studio {
  engine: RollEngine;
  /** 有東西變了，重新畫 */
  redraw(): void;
  /** 從頭播一次（換了滾法就播給使用者看） */
  replay(): void;
  /** 現在播到第幾秒 */
  time(): number;
  /** 紙和字照這個大小貼好 */
  dress(w: number, h: number, clear?: boolean): Promise<void>;
  /** 預覽用的紙有多大 */
  sheet(): [number, number];
}
let studio: Studio | null = null;
export const getStudio = (): Studio | null => studio;
export const setStudio = (s: Studio | null): void => {
  studio = s;
};
export const replay = (): void => studio?.replay();
/** 匯出時預覽先停住，不然會搶同一張畫布 */
export const lease = { busy: false };
export const release = (): void => {
  lease.busy = false;
  studio?.redraw();
};
