/** 不列入復原的狀態：目前的分頁、要放哪一種東西、鏡頭的角度；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import type { PieceKind } from './furniture';
import { TOOL_ID } from './model';
import { HOME, type Look, type RoomStage } from './stage';

export type TabId = 'room' | 'walls' | 'things' | 'light' | 'output';
export type OutputKind = 'view' | 'map' | 'model';
interface View {
  tab: TabId;
  kind: PieceKind;
  group: string;
  output: OutputKind;
  look: Look;
  animate: boolean;
}
const calm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'room',
  kind: 'table',
  group: '桌椅',
  output: 'view',
  look: HOME,
  animate: !calm,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let stage: RoomStage | null = null;
export const getStage = (): RoomStage | null => stage;
export const setStage = (s: RoomStage | null): void => {
  stage = s;
};
