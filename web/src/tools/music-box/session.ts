/** 不列入復原的狀態：目前的分頁、紙帶的工具、正在用的播放器與 3D 畫面。 */
import { useSyncExternalStore } from 'react';
import { createPreviewStore } from '@/core/storage';
import { createLive } from './live';
import { TOOL_ID, tool } from './model';
import type { Extras } from './stage';

export type TabId = 'sample' | 'song' | 'sound' | 'look' | 'output';
interface View {
  tab: TabId;
  /** 盒子下面放什麼 */
  lower: 'strip' | 'keys';
  mode: 'punch' | 'pick';
  /** 對齊到幾格（一拍 12 格） */
  snap: number;
  /** 一拍多寬（px） */
  wide: number;
  /** 電腦鍵盤最低的 C */
  low: number;
  /** 錄音時一起放原本的曲子 */
  over: boolean;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'sample',
  lower: 'strip',
  mode: 'punch',
  snap: 6,
  wide: 48,
  low: 60,
  over: true,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export const live = createLive();
tool.store.subscribe(() => live.refresh());

export const usePlaying = (): boolean => useSyncExternalStore(live.subscribe, () => live.playing);
export const usePlan = () => useSyncExternalStore(live.subscribe, live.plan);

/** 匯出要用的圖與字型（預覽載好的那一份） */
let extras: Extras = { lidImage: null, figureImage: null, font: '', fonts: 0 };
export const extrasNow = (): Extras => extras;
export const setExtras = (x: Extras): void => {
  extras = x;
};

/** 音樂盒最高多少：矮的螢幕要留位置給下面的紙帶 */
export const BOX_HEIGHT = 'clamp(190px, 100dvh - 555px, 440px)';
