/** 不列入復原的狀態：分頁、看哪一種圖、鏡頭、匯出設定；這次開頁的 3D 畫面與播放。 */
import { useSyncExternalStore } from 'react';
import type { Look, MapKind } from '@/core/doll/stage';
import { createPreviewStore } from '@/core/storage';
import type { AngleId } from './angles';
import { TOOL_ID } from './model';
import type { HandStage } from './stage';

export type TabId = 'clips' | 'bend' | 'hand' | 'look' | 'output';
interface View {
  tab: TabId;
  kind: MapKind;
  /** null＝還沒取過景 */
  look: Look | null;
  /** 換動作時轉到最清楚的角度 */
  follow: boolean;
  /** 換動作時馬上播放 */
  auto: boolean;
  /** 正在彎哪一隻手、哪一根手指 */
  hand: 0 | 1;
  finger: number;
  output: 'image' | 'movie' | 'model' | 'prompt';
  kinds: MapKind[];
  angles: AngleId[];
  /** 存哪些時刻：這一刻、分解動作、平均分成幾格 */
  moments: 'now' | 'beats' | 'even';
  count: number;
  sheet: boolean;
  names: boolean;
  movie: 'motion' | 'spin';
  /** 轉一圈幾秒 */
  seconds: number;
  english: boolean;
  who: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'clips',
  kind: 'doll',
  look: null,
  follow: true,
  auto: false,
  hand: 0,
  finger: 0,
  output: 'image',
  kinds: ['doll'],
  angles: ['now'],
  moments: 'now',
  count: 8,
  sheet: true,
  names: true,
  movie: 'motion',
  seconds: 4,
  english: false,
  who: '',
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 會通知畫面的小盒子 */
function box<T>(first: T) {
  let value = first;
  const watchers = new Set<() => void>();
  const watch = (w: () => void) => {
    watchers.add(w);
    return () => {
      watchers.delete(w);
    };
  };
  const get = () => value;
  return {
    get,
    set(v: T) {
      if (Object.is(v, value)) return;
      value = v;
      for (const w of watchers) w();
    },
    use: () => useSyncExternalStore(watch, get, () => first),
  };
}
export const stageBox = box<HandStage | null>(null);
export const getStage = (): HandStage | null => stageBox.get();
/** 預覽的播放 */
export interface Player {
  time: () => number;
  seek: (t: number) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
}
export const playerBox = box<Player | null>(null);
/** 正在存檔：預覽先停住，不和它搶著畫 */
export const savingBox = box(false);
/** 模型與動作的資料：loading＝下載中、ready＝可以畫、failed＝讀不到 */
export const dataBox = box<'loading' | 'ready' | 'failed'>('loading');
