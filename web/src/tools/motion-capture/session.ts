/** 不列入復原的狀態：分頁、鏡頭、抓動作的設定；只在這次開頁有的影片、角色、3D 畫面。 */
import { create } from 'zustand';
import type { Crop, Look, MapKind } from '@/core/doll/stage';
import { createPreviewStore } from '@/core/storage';
import type { Actor } from './actor';
import { TOOL_ID } from './model';
import type { Take } from './take';
import type { Character } from './vrm';

export const TABS = ['film', 'motion', 'actor', 'camera', 'output'] as const;
export type TabId = (typeof TABS)[number];
interface View {
  tab: TabId;
  kind: MapKind;
  /** 跟著人走時，at 是從人站的地方算；null＝還沒取過景 */
  look: Look | null;
  crop: Crop;
  follow: boolean;
  /** 預覽角落放原來的影片對照 */
  compare: boolean;
  /* 抓動作 */
  fps: 15 | 30;
  heavy: boolean;
  fingers: boolean;
  face: boolean;
  output: 'movie' | 'file';
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'film',
  kind: 'doll',
  look: null,
  crop: 'full',
  follow: false,
  compare: true,
  fps: 30,
  heavy: false,
  fingers: true,
  face: true,
  output: 'movie',
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 放進來的影片：只留在這一頁，不會存起來 */
export interface Film {
  blob: Blob;
  url: string;
  name: string;
  width: number;
  height: number;
  duration: number;
}
interface Live {
  film: Film | null;
  /** 動作是從影片的第幾秒開始抓的 */
  filmStart: number;
  /** filmStart 是哪一份動作的 */
  filmTake: string;
  /** 讀好的動作 */
  take: { id: string; take: Take } | null;
  character: { id: string; who: Character } | null;
  /** 讀動作、讀角色失敗的說明 */
  takeError: string;
  vrmError: string;
  actor: Actor | null;
  /** 匯出中：預覽停下來 */
  exporting: boolean;
  /** 抓動作中：預覽停下來，把速度讓給辨識 */
  capturing: boolean;
}
export const useLive = create<Live>(() => ({
  film: null,
  filmStart: 0,
  filmTake: '',
  take: null,
  character: null,
  takeError: '',
  vrmError: '',
  actor: null,
  exporting: false,
  capturing: false,
}));
export const live = () => useLive.getState();
export const patchLive = (v: Partial<Live>) => useLive.setState(v);

export function setFilm(film: Film | null): void {
  const old = live().film;
  if (old && old !== film) URL.revokeObjectURL(old.url);
  patchLive({ film, filmTake: film ? live().filmTake : '' });
}
