/** 不列入復原的狀態：分頁、部位、鏡頭；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { PartId } from './pattern';
import type { SewStage, SewView } from './stage';

export type TabId = 'start' | 'body' | 'style' | 'cloth' | 'output';
export type InfoId = 'steps' | 'cutting' | 'check';
export const HOME: SewView = { yaw: 22, pitch: 4, zoom: 1 };
interface View {
  tab: TabId;
  part: PartId;
  info: InfoId;
  look: SewView;
  /** 還在算布怎麼垂 */
  busy: boolean;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'start',
  part: 'collar',
  info: 'steps',
  look: HOME,
  busy: true,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let stage: SewStage | null = null;
export const getStage = (): SewStage | null => stage;
export const setStage = (s: SewStage | null): void => {
  stage = s;
};
/** 匯出中：預覽先不要畫，不然兩邊會搶畫布的大小 */
export const lease = { busy: false };
