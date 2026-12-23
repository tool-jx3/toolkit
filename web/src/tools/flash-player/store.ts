/**
 * 狀態：
 * - useSettings：播放與錄製的設定，自動存檔。
 * - useSession：這次打開的動畫、錄好的一段、進度（不存檔；動畫檔不會留在瀏覽器裡）。
 */
import { create } from 'zustand';
import { createToolStore } from '@/core/storage';
import type { Clip, Cut } from './clip';
import type { FileRequest } from './engine/files';
import type { MovieFile, MovieMeta, PlayerProblem, Quality } from './engine/host';
import type { SwfPacking } from './swf/parse';

export const TOOL_ID = 'flash-player';

export const QUALITIES = ['low', 'medium', 'high', 'best'] as const satisfies readonly Quality[];
export const FPS_CHOICES = [0, 10, 12, 15, 20, 24, 30, 60] as const;
export const SCALES = [0.5, 1, 1.5, 2, 3, 4] as const;
export const SECONDS_MAX = 60;

export interface Settings {
  transparent: boolean;
  quality: Quality;
  /** 0～100 */
  volume: number;
  /** 從頭錄，或從現在的畫面錄 */
  start: 'begin' | 'now';
  /** 從頭錄時先跳過幾秒 */
  skip: number;
  seconds: number;
  /** 0＝和動畫一樣 */
  fps: number;
  scale: number;
}

export const DEFAULT_SETTINGS: Settings = {
  transparent: false,
  quality: 'high',
  volume: 60,
  start: 'begin',
  skip: 0,
  seconds: 4,
  fps: 0,
  scale: 1,
};

export const useSettings = createToolStore<Settings>(TOOL_ID, DEFAULT_SETTINGS);

/** 存檔被改壞時夾回可以用的範圍（純函式） */
export function repairSettings(d: Settings): Settings {
  const num = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const one = <V>(list: readonly V[], v: V, fallback: V) => (list.includes(v) ? v : fallback);
  const D = DEFAULT_SETTINGS;
  return {
    transparent: d.transparent === true,
    quality: one<Quality>(QUALITIES, d.quality, D.quality),
    volume: num(d.volume, 0, 100, D.volume),
    start: d.start === 'now' ? 'now' : 'begin',
    skip: num(d.skip, 0, 600, D.skip),
    seconds: num(d.seconds, 0.2, SECONDS_MAX, D.seconds),
    fps: one<number>(FPS_CHOICES, d.fps, D.fps),
    scale: one<number>(SCALES, d.scale, D.scale),
  };
}
useSettings.getState().patch(repairSettings(useSettings.getState().data));
useSettings.temporal.getState().clear();

export const patchSettings = (p: Partial<Settings>) => useSettings.getState().patch(p);

/** 打開的動畫 */
export interface Movie {
  id: number;
  file: MovieFile;
  /** 一起放進來的全部檔案（含這一個） */
  files: readonly MovieFile[];
  /** 裡面可以播的動畫（一個以上時可以選） */
  choices: readonly MovieFile[];
  packing: SwfPacking;
}

export type PanelTab = 'file' | 'record' | 'trim' | 'contents';
export type PlayerStatus = 'loading' | 'ready' | PlayerProblem;

export interface Recording {
  mode: 'steps' | 'live';
  /** 0～1；邊玩邊錄時沒有 */
  progress: number | null;
}

export interface Session {
  opening: boolean;
  movie: Movie | null;
  meta: MovieMeta | null;
  status: PlayerStatus;
  playing: boolean;
  /** 沒有硬體加速 */
  slow: boolean;
  missing: readonly FileRequest[];
  recording: Recording | null;
  clip: Clip | null;
  cut: Cut | null;
  /** 選到「修剪與匯出」時右邊是錄好的一段，其他分頁都是動畫本身 */
  tab: PanelTab;
  /** 影片與 GIF 的底色；null＝動畫自己的底色 */
  backdrop: string | null;
  exporting: boolean;
}

export const useSession = create<Session>(() => ({
  opening: false,
  movie: null,
  meta: null,
  status: 'loading',
  playing: false,
  slow: false,
  missing: [],
  recording: null,
  clip: null,
  cut: null,
  tab: 'file',
  backdrop: null,
  exporting: false,
}));
