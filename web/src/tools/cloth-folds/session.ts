/** 不列入復原的狀態：分頁、看哪一種圖、鏡頭、匯出設定；這次開頁的 3D 畫面與模擬的進度。 */
import { useSyncExternalStore } from 'react';
import type { AngleId } from '@/core/doll/angles';
import type { Crop, Look } from '@/core/doll/stage';
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { ClothKind, ClothStage } from './stage';
import type { Slot } from './wardrobe';

export type TabId = 'wear' | 'poses' | 'scenes' | 'move' | 'look' | 'output';
interface View {
  tab: TabId;
  kind: ClothKind;
  /** null＝還沒取過景 */
  look: Look | null;
  crop: Crop;
  follow: boolean;
  slot: Slot;
  /** 拖布，或只轉鏡頭 */
  mode: 'grab' | 'look';
  output: 'image' | 'movie' | 'model' | 'prompt';
  kinds: ClothKind[];
  angles: AngleId[];
  flip: boolean;
  sheet: boolean;
  names: boolean;
  /** 會動的圖幾秒 */
  seconds: number;
  english: boolean;
  who: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'wear',
  kind: 'doll',
  look: null,
  crop: 'full',
  follow: true,
  slot: 'top',
  mode: 'grab',
  output: 'image',
  kinds: ['doll'],
  angles: ['now'],
  flip: false,
  sheet: true,
  names: true,
  seconds: 2,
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
export const stageBox = box<ClothStage | null>(null);
export const getStage = (): ClothStage | null => stageBox.get();

/** making＝在裁衣服、moving＝布在動、still＝靜下來了、failed＝出錯 */
export type Phase = 'making' | 'moving' | 'still' | 'failed';
export const phaseBox = box<Phase>('making');
export const playingBox = box(true);
/** 釘著幾個點 */
export const heldBox = box(0);
