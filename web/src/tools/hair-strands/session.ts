/** 不列入復原的狀態：分頁、看哪一種、鏡頭、匯出設定；這次開頁的 3D 畫面與播放。 */
import { useSyncExternalStore } from 'react';
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { HairStage, Look } from './stage';

export const TABS = ['model', 'style', 'color', 'move', 'output'] as const;
export type TabId = (typeof TABS)[number];
export const VIEWS = ['fiber', 'compare', 'source', 'flow', 'shell'] as const;
export type ViewId = (typeof VIEWS)[number];
export const OUTPUTS = ['image', 'movie', 'curves', 'mesh'] as const;
export type OutputId = (typeof OUTPUTS)[number];
export const TARGETS = ['blender', 'unreal', 'maya'] as const;
export type Target = (typeof TARGETS)[number];

/** 手機（用手指的）先畫少一點，轉起來才順 */
const coarse = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

interface View {
  tab: TabId;
  show: ViewId;
  /** 對照線在哪裡（0～1） */
  wipe: number;
  look: Look | null;
  /** 預覽畫幾成（百分比） */
  density: number;
  output: OutputId;
  angles: AngleId[];
  sheet: boolean;
  movie: 'motion' | 'spin';
  spin: number;
  target: Target;
  strands: 'all' | 'guides';
  /** 換成真人的大小 */
  real: boolean;
  withHead: boolean;
  mesh: 'shell' | 'texture' | 'scalp';
  texture: number;
}
export const ANGLES = ['now', 'front', 'quarter', 'side', 'back', 'top'] as const;
export type AngleId = (typeof ANGLES)[number];
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'model',
  show: 'fiber',
  wipe: 0.5,
  look: null,
  density: coarse ? 50 : 100,
  output: 'image',
  angles: ['now'],
  sheet: true,
  movie: 'motion',
  spin: 5,
  target: 'blender',
  strands: 'all',
  real: false,
  withHead: true,
  mesh: 'shell',
  texture: 2048,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 會通知畫面的小盒子 */
export function box<T>(first: T) {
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
      for (const w of [...watchers]) w();
    },
    use: () => useSyncExternalStore(watch, get, () => first),
  };
}
export const stageBox = box<HairStage | null>(null);
export const getStage = (): HairStage | null => stageBox.get();
/** 正在存檔：預覽先停住，不和它搶著畫 */
export const savingBox = box(false);
export interface Player {
  toggle: () => void;
  rewind: () => void;
  time: () => number;
}
export const playerBox = box<Player | null>(null);
