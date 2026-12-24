/** 不列入復原的狀態：目前的分頁、鏡頭、用哪一種手勢；還有這次開頁的引擎。 */
import { createPreviewStore } from '@/core/storage';
import type { SlimeEngine } from './engine';
import type { Camera, ViewKind } from './look';
import { TOOL_ID } from './model';
import type { PlayKit, ToolKind, Toy } from './play';

export const TABS = ['shape', 'skin', 'face', 'touch', 'screen', 'output'] as const;
export type TabId = (typeof TABS)[number];
export type OutputKind = 'view' | 'set' | 'play';
interface View {
  tab: TabId;
  output: OutputKind;
  hand: ToolKind;
  cam: Camera;
  view: ViewKind;
  sound: boolean;
}
export const CAM: Camera = { yaw: -16, pitch: 11, zoom: 1 };
export const isCalm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'shape',
  output: 'view',
  hand: 'poke',
  cam: CAM,
  view: 'skin',
  sound: false,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);
export const clampCam = (c: Camera): Camera => ({
  yaw: ((((c.yaw + 180) % 360) + 360) % 360) - 180,
  pitch: Math.max(-4, Math.min(80, c.pitch)),
  zoom: Math.max(0.5, Math.min(2.4, c.zoom)),
});

export interface Rig {
  engine: SlimeEngine;
  toy: Toy;
  kit: PlayKit;
  /** 有東西變了，下一格要重畫 */
  redraw(): void;
}
let rig: Rig | null = null;
export const getRig = (): Rig | null => rig;
export const setRig = (r: Rig | null): void => {
  rig = r;
};
/** 匯出時預覽先停住 */
export const lease = { busy: false };
