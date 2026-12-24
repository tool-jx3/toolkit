/** 不列入復原的狀態：目前的分頁、選到哪一個、會不會動；還有這次開頁的引擎。 */
import { createPreviewStore } from '@/core/storage';
import type { GlassEngine } from './engine';
import { TOOL_ID } from './model';

export const TABS = ['samples', 'glass', 'drink', 'label', 'room', 'output'] as const;
export type TabId = (typeof TABS)[number];
interface View {
  tab: TabId;
  /** 選到哪一個杯瓶 */
  prop: string;
  play: boolean;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'samples',
  prop: '',
  play: false,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export interface Studio {
  engine: GlassEngine;
  /** 有東西變了，重新累加 */
  redraw(): void;
  /** 標籤、背景的圖都貼好了 */
  ready(): Promise<void>;
}
let studio: Studio | null = null;
export const getStudio = (): Studio | null => studio;
export const setStudio = (s: Studio | null): void => {
  studio = s;
};
/** 匯出時預覽先停住；這段時間改的東西等存完再換上去，才不會跑進存到一半的圖裡 */
export const lease = { busy: false };
let waiting: (() => void)[] = [];
export const whenFree = (run: () => void): void => {
  if (lease.busy) waiting.push(run);
  else run();
};
export const release = (): void => {
  lease.busy = false;
  const list = waiting;
  waiting = [];
  for (const run of list) run();
};
