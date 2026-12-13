/**
 * 狀態：
 * - useSettings：參數、預設集、種子、背景、長邊上限、圖片（資產庫的 id）、固定筆刷的筆畫——自動儲存、可以復原
 *   （滑桿放開、一筆畫完才記一步）。
 * - usePrefs：不列入復原的偏好（筆刷的工具與粗細、洋蔥皮、匯出格式、影片長度），自動儲存。
 * - assets：原圖（IndexedDB）。
 */
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import {
  BRUSH_RANGE,
  DATA_VERSION,
  defaultSettings,
  normalizeSettings,
  type Settings,
  TOOL_ID,
} from './model';

export { DATA_VERSION, TOOL_ID };

export const assets = createAssetStore(TOOL_ID);

export const useSettings = createToolStore<Settings>(TOOL_ID, defaultSettings(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeSettings(persisted),
  coalesceMs: 0,
  historyLimit: 100,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useSettings.getState().data;
  const fixed = normalizeSettings(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useSettings.getState().replace(fixed);
  useSettings.temporal.getState().clear();
}

/** 滑桿：拖曳到放開算一步 */
export const gesture = historyGesture(useSettings);

export const settingsNow = (): Settings => useSettings.getState().data;

/** 一次變更＝一步復原（手勢中併進手勢） */
export function edit(recipe: (d: Settings) => void): void {
  useSettings.getState().update((d) => {
    recipe(d as Settings);
  });
}

/** 改了抖動的參數：預設集不再算數 */
export function editParams(recipe: (d: Settings) => void): void {
  edit((d) => {
    recipe(d);
    d.preset = null;
  });
}

export type ExportFormatId = 'gif' | 'apng' | 'webp' | 'video' | 'zip' | 'sheet';
export const EXPORT_FORMAT_IDS: readonly ExportFormatId[] = [
  'gif',
  'apng',
  'webp',
  'video',
  'zip',
  'sheet',
];
export const VIDEO_SECONDS = [3, 5, 8, 10] as const;

export interface Prefs {
  /** 在預覽上塗 */
  brushOn: boolean;
  brushErase: boolean;
  brushSize: number;
  brushSoft: number;
  onion: boolean;
  format: ExportFormatId;
  plays: number;
  quantize: boolean;
  videoSeconds: number;
}

export const usePrefs = createPreviewStore<Prefs>(TOOL_ID, {
  brushOn: false,
  brushErase: false,
  brushSize: BRUSH_RANGE.size.default,
  brushSoft: BRUSH_RANGE.soft.default,
  onion: false,
  format: 'gif',
  plays: 0,
  quantize: false,
  videoSeconds: 5,
});

/* 存下來的偏好可能被改壞：開頁時整理一次 */
{
  const p = usePrefs.getState().data;
  const clampInt = (v: unknown, min: number, max: number, d: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d;
  const fixed: Prefs = {
    brushOn: p.brushOn === true,
    brushErase: p.brushErase === true,
    brushSize: clampInt(
      p.brushSize,
      BRUSH_RANGE.size.min,
      BRUSH_RANGE.size.max,
      BRUSH_RANGE.size.default,
    ),
    brushSoft: clampInt(
      p.brushSoft,
      BRUSH_RANGE.soft.min,
      BRUSH_RANGE.soft.max,
      BRUSH_RANGE.soft.default,
    ),
    onion: p.onion === true,
    format: EXPORT_FORMAT_IDS.includes(p.format) ? p.format : 'gif',
    plays: clampInt(p.plays, 0, 99, 0),
    quantize: p.quantize === true,
    videoSeconds: (VIDEO_SECONDS as readonly number[]).includes(p.videoSeconds)
      ? p.videoSeconds
      : 5,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(p)) usePrefs.getState().replace(fixed);
}

export const prefsNow = (): Prefs => usePrefs.getState().data;
export const setPrefs = (patch: Partial<Prefs>): void => usePrefs.getState().patch(patch);

/* ---------- 資產 ---------- */

/** 目前的狀態與復原紀錄用到的圖（整理資產庫時保留） */
export function referencedImages(): Set<string> {
  return referencedAssetIds(useSettings, (d) => (d.image ? [d.image.id] : []));
}

/**
 * 清掉沒有人用的圖：開頁時（onOpen）只清以前留下的（gcStale：這次開頁放進來、還沒寫進狀態的圖不刪）；
 * 全部重來、開了別的專案檔之後照常釋放（gc）。
 */
export async function collectGarbage({ onOpen = false } = {}): Promise<void> {
  try {
    await (onOpen ? assets.gcStale(referencedImages()) : assets.gc(referencedImages()));
  } catch {
    /* 下次再清 */
  }
}
