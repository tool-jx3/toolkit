/** 不列入復原的狀態：分頁、鏡頭；只在這次開頁有的素材庫、角色、3D 畫面 */
import { create } from 'zustand';
import type { Crop, Look } from '@/core/doll/stage';
import { createPreviewStore } from '@/core/storage';
import type { Body } from './body';
import type { DazClient } from './daz/client';
import type { Entry } from './daz/pack';
import type { Grid } from './fit/grid';
import type { PointId, Points, Stand } from './fit/joints';
import { TOOL_ID } from './model';
import type { ModelBody } from './modelBody';
import type { FigureStage } from './stage';

export const TABS = ['who', 'shape', 'move', 'gravity', 'scene', 'output'] as const;
export type TabId = (typeof TABS)[number];
interface View {
  tab: TabId;
  look: Look | null;
  crop: Crop;
}
export const useView = createPreviewStore<View>(TOOL_ID, { tab: 'who', look: null, crop: 'full' });
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export interface Shelfful {
  client: DazClient;
  entries: Entry[];
  files: number;
  /** 這一份素材的編號：重放一次就換一個 */
  id: number;
}
/** 正在對關節：按「裝上骨架」之前都不算數 */
export interface Placing {
  /** 擺正、改大小過幾次：擺好之後才重新取景 */
  turned: number;
  stand: Stand;
  /** 還在找的時候是 null */
  points: Points | null;
  grid: Grid | null;
  /** 左右一起動 */
  both: boolean;
  /** 剛剛碰的那一點 */
  at: PointId | null;
}
interface Live {
  placing: Placing | null;
  /** 同一個人要重新打開一次（對關節對到一半不裝了） */
  again: number;
  /** 放進來的 DAZ 素材 */
  daz: Shelfful | null;
  body: Body | null;
  /** body 是照哪一個 who 做的 */
  bodyOf: string;
  /** 衣服、體型改過幾次：清單與滑桿要跟著更新 */
  turn: number;
  /** 正在做什麼 */
  busy: string;
  error: string;
  /** 找不到、畫不出來的檔案 */
  notes: string[];
  /** 動作檔 */
  motion: { id: string; body: ModelBody } | null;
  motionError: string;
  stage: FigureStage | null;
  exporting: boolean;
}
export const useLive = create<Live>(() => ({
  placing: null,
  again: 0,
  daz: null,
  body: null,
  bodyOf: '',
  turn: 0,
  busy: '',
  error: '',
  notes: [],
  motion: null,
  motionError: '',
  stage: null,
  exporting: false,
}));
export const live = () => useLive.getState();
export const patchLive = (v: Partial<Live>) => useLive.setState(v);
export const bump = () => patchLive({ turn: live().turn + 1 });
