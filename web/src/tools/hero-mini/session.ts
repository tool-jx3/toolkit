/** 不列入復原的狀態：分頁、鏡頭、做好的模型；還有這次開頁的 3D 畫面。 */
import type { Meshed } from '@/core/sdf';
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { MiniStage, MiniView } from './stage';

export type TabId = 'start' | 'body' | 'wear' | 'gear' | 'pose' | 'base' | 'color' | 'output';
export type OutputKind = 'print' | 'image';
export const HOME: MiniView = { yaw: 24, pitch: 12, zoom: 1 };
interface View {
  tab: TabId;
  output: OutputKind;
  look: MiniView;
  spin: boolean;
  stats: (Meshed['stats'] & { faces: number }) | null;
  busy: boolean;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'start',
  output: 'print',
  look: HOME,
  spin: false,
  stats: null,
  busy: true,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let stage: MiniStage | null = null;
export const getStage = (): MiniStage | null => stage;
export const setStage = (s: MiniStage | null): void => {
  stage = s;
};
/** 匯出中：預覽先不要畫，不然兩邊會搶畫布的大小 */
export const lease = { busy: false };
