/** 不列入復原的狀態：分頁、看哪一種圖、鏡頭、篩選、匯出設定；這次開頁的 3D 畫面與播放。 */
import { useSyncExternalStore } from 'react';
import type { AngleId as PlainAngle } from '@/core/doll/angles';
import type { Look, MapKind } from '@/core/doll/stage';
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { Phase } from './routine';
import type { GymStage } from './stage';

export type TabId = 'clips' | 'study' | 'look' | 'output';
/** best＝這個動作最清楚的角度、guide＝看得出這種錯誤的角度 */
export type AngleId = PlainAngle | 'best' | 'guide';
interface View {
  tab: TabId;
  kind: MapKind;
  /** null＝還沒取過景 */
  look: Look | null;
  /** 換動作、換錯誤時轉到最清楚的角度 */
  follow: boolean;
  /** 換動作時馬上播放 */
  auto: boolean;
  /** 只列出練這塊肌肉、用這種器材的；-1＝不限 */
  muscle: number;
  gear: number;
  /** 暖身、訓練、收操伸展 */
  phase: Phase;
  output: 'image' | 'movie' | 'model' | 'send';
  kinds: MapKind[];
  angles: AngleId[];
  /** 存哪些時刻：這一刻、起點與最遠點、平均分成幾格 */
  moments: 'now' | 'ends' | 'even';
  count: number;
  /** 正確與錯誤都存 */
  both: boolean;
  sheet: boolean;
  names: boolean;
  /** 整段動作、停住轉一圈、正確與錯誤並排 */
  movie: 'motion' | 'spin' | 'pair';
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
  auto: true,
  muscle: -1,
  gear: -1,
  phase: 'all',
  output: 'image',
  kinds: ['doll'],
  angles: ['now'],
  moments: 'now',
  count: 6,
  both: false,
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
export const stageBox = box<GymStage | null>(null);
export const getStage = (): GymStage | null => stageBox.get();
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
/** 剛才點到哪一塊肌肉 */
export const touchedBox = box<number | null>(null);
