/** 不列入復原的狀態：目前的分頁、筆刷、要放哪一種地標、鏡頭的角度；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import type { Brush } from './land';
import { type LabelLook, type ThingKind, TOOL_ID } from './model';
import { HOME, type Look, type TerrainStage } from './stage';

export const TABS = ['land', 'carve', 'nature', 'things', 'names', 'light', 'output'] as const;
export type TabId = (typeof TABS)[number];
export type OutputKind = 'view' | 'map' | 'model';

interface View {
  tab: TabId;
  brush: Brush;
  size: number;
  power: number;
  soft: number;
  thing: ThingKind;
  labelLook: LabelLook;
  output: OutputKind;
  look: Look;
  animate: boolean;
}
const calm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'land',
  brush: 'up',
  size: 90,
  power: 50,
  soft: 70,
  thing: 'castle',
  labelLook: 'sign',
  output: 'view',
  look: HOME,
  animate: !calm,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let stage: TerrainStage | null = null;
export const getStage = (): TerrainStage | null => stage;
export const setStage = (s: TerrainStage | null): void => {
  stage = s;
};
