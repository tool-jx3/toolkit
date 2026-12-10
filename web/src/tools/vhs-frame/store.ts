/**
 * 狀態與動作：
 * - useDoc：照片（id）與位置、字幕（場景）與樣子、左上文字、字型、時間碼與頻道、日期戳記、磨損度、比例、色調與效果、動畫的演出、
 *   映像管、數位攝影、NTSC 訊號、Screen Loop
 *   （自動儲存、可以復原；滑桿放開、文字欄離開、拖曳放開才記一步，滾輪與按鍵 0.4 秒內連續的算一步）；
 * - usePrefs：預覽模式、匯出的設定（格式、PNG 與動畫的大小、GIF 色數、播放次數）、「錄影帶」的時間與暫停、比較原圖（自動儲存，不列入復原）；
 * - 照片原檔存在 IndexedDB 的資產庫（core/assets），狀態只記 id。
 */
import { create } from 'zustand';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import {
  type Aspect,
  clampView,
  DEFAULT_PNG_SIZE,
  DEFAULT_VIEW,
  EXPORT_FORMATS,
  type ExportFormat,
  GIF_COLOR_OPTIONS,
  GIF_COLORS,
  type ImageRef,
  initialState,
  migrateV1,
  normalizeState,
  type PhotoView,
  screenSize,
  stateAssetIds,
  TAPE_LOOP,
  type VhsState,
} from './model';

export const TOOL_ID = 'vhs-frame';
/**
 * 專案檔與自動儲存的資料版本：
 * 1（2026-10-19）；2（2026-11-05：字幕分場景，加了樣子、日期戳記、頻道、色調、效果的開關、動畫的演出——第 1 版照讀，見 migrateV1）；
 * 3（2026-11-10：映像管、數位攝影、NTSC 訊號、Screen Loop——第 2 版照讀，新的設定用預設〔全關〕）；
 * 4（2026-11-12：數位攝影多了編碼〔方塊色〕、CCD 的反應、彩虹鋸齒、低光雜訊、銳利化的寬度、單場的掃描線——
 * 第 3 版以前照讀，沒有的欄位用「和以前一樣」的值〔DCT、0、寬度 1、關〕，畫出來和以前相同）。
 */
export const DATA_VERSION = 4;

/** 讀回來的資料（自動儲存、專案檔）→ 目前的狀態 */
export const upgradeState = (raw: unknown, fromVersion: number): VhsState =>
  normalizeState(fromVersion < 2 ? migrateV1(raw) : raw);

export const useDoc = createToolStore<VhsState>(TOOL_ID, initialState(), {
  version: DATA_VERSION,
  migrate: (persisted, from) => upgradeState(persisted, from),
  historyLimit: 150,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeState(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

/** 滑桿、文字欄、拖曳：放開（離開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): VhsState => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外；0.4 秒內連續的變更合成一步） */
export function edit(recipe: (d: VhsState) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as VhsState);
  });
}

/** 復原／重做（手勢中不做事） */
export function historyStep(kind: 'undo' | 'redo'): void {
  if (useDoc.inGesture()) return;
  const t = useDoc.temporal.getState();
  if (kind === 'undo') t.undo();
  else t.redo();
}

/* ---------- 不列入復原的設定 ---------- */

export type PreviewMode = 'tape' | 'gif';

export interface Prefs {
  /** 預覽：錄影帶（PNG 用的畫面）／GIF 動畫 */
  preview: PreviewMode;
  format: ExportFormat;
  /** PNG 的大小：0 小（640）、1 標準（1280）、2 大（1920） */
  pngSize: number;
  /** 動畫大小：0 小、1 中、2 大 */
  animSize: number;
  /** GIF 的色數：64、128、256 */
  gifColors: number;
  /** 播放次數（0＝無限循環） */
  plays: number;
  /** APNG 減色 */
  quantize: boolean;
  /** 「錄影帶」暫停時的時間（秒） */
  tapeTime: number;
  tapePaused: boolean;
  /** 比較原圖（2026-11-10：預覽左邊效果、右邊原圖；不影響匯出）與分割線的位置（0～1） */
  compare: boolean;
  compareAt: number;
}

/** 比較的分割線的範圍 */
export const COMPARE_RANGE = { min: 0.05, max: 0.95 } as const;

export const initialPrefs = (): Prefs => ({
  preview: 'tape',
  format: 'png',
  pngSize: DEFAULT_PNG_SIZE,
  animSize: 0,
  gifColors: GIF_COLORS,
  plays: 0,
  quantize: false,
  tapeTime: 0,
  tapePaused: false,
  compare: false,
  compareAt: 0.5,
});

export const usePrefs = createPreviewStore<Prefs>(TOOL_ID, initialPrefs());

/* 存下來的設定可能被改壞：開頁時整理一次 */
{
  const p = usePrefs.getState().data;
  const n = (v: unknown, lo: number, hi: number, d: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
  const fixed: Prefs = {
    preview: p.preview === 'gif' ? 'gif' : 'tape',
    format: EXPORT_FORMATS.includes(p.format) ? p.format : 'png',
    pngSize: Math.round(n(p.pngSize, 0, 2, DEFAULT_PNG_SIZE)),
    animSize: Math.round(n(p.animSize, 0, 2, 0)),
    gifColors: GIF_COLOR_OPTIONS.includes(p.gifColors) ? p.gifColors : GIF_COLORS,
    plays: Math.round(n(p.plays, 0, 99, 0)),
    quantize: p.quantize === true,
    tapeTime: n(p.tapeTime, 0, TAPE_LOOP, 0),
    tapePaused: p.tapePaused === true,
    compare: p.compare === true,
    compareAt: n(p.compareAt, COMPARE_RANGE.min, COMPARE_RANGE.max, 0.5),
  };
  if (JSON.stringify(fixed) !== JSON.stringify(p)) usePrefs.getState().replace(fixed);
}

export const prefsNow = (): Prefs => usePrefs.getState().data;
export const setPrefs = (patch: Partial<Prefs>): void => usePrefs.getState().patch(patch);

/* ---------- 資產 ---------- */

export const assets = createAssetStore(TOOL_ID);

/** 目前的狀態與復原紀錄用到的圖（開頁的整理時保留） */
export function referencedImages(): Set<string> {
  return referencedAssetIds(useDoc, stateAssetIds);
}

/* ---------- 照片 ---------- */

/** 讀不回來的照片（提醒用；換上新的照片時清掉） */
export const useMissingPhoto = create<{ name: string | null }>(() => ({ name: null }));

/**
 * 照片讀不回來（已從這個瀏覽器清除）：把它從內容裡拿掉（回到無訊號；「目前的照片」、位置的按鈕、匯出的檔名一起清掉），
 * 不記成一步復原（復原回去也只是一張讀不到的照片）；預覽下方留著提醒，直到換上新的照片。
 */
export function dropMissingPhoto(id: string): void {
  const s = docNow();
  if (s.photo?.id !== id) return;
  useMissingPhoto.setState({ name: s.photo.name });
  const t = useDoc.temporal.getState();
  t.pause();
  try {
    useDoc.getState().update((d) => {
      d.photo = null;
      d.view = { ...DEFAULT_VIEW };
    });
  } finally {
    t.resume();
  }
}

/** 換上照片：位置回到初始（蓋滿、置中；一步復原） */
export function setPhoto(image: ImageRef): void {
  useMissingPhoto.setState({ name: null });
  edit((d) => {
    d.photo = { ...image };
    d.view = { ...DEFAULT_VIEW };
  });
}

/** 拿掉照片（回到無訊號） */
export function clearPhoto(): void {
  edit((d) => {
    d.photo = null;
    d.view = { ...DEFAULT_VIEW };
  });
}

/**
 * 連續的滾輪：和上一下相隔這麼久以內（滾輪事件的時間，毫秒）算一步復原（和方向鍵、＋／－的連按同一串、同樣 0.4 秒）。
 * 2026-12-10：以前靠 store 的 coalesceMs 看處理的時間，重畫慢時滾輪處理得晚、一下變成一步。
 */
export const WHEEL_MERGE_MS = 400;

/** 改位置（夾回範圍；沒有照片時不做事） */
export function setView(view: PhotoView): void {
  const s = docNow();
  if (!s.photo) return;
  const next = clampView(s.photo, screenSize(s.aspect), view);
  const cur = s.view;
  if (next.zoom === cur.zoom && next.x === cur.x && next.y === cur.y) return;
  edit((d) => {
    d.view = next;
  });
}

/** 換比例：位置照比例保留，再夾回範圍 */
export function setAspect(aspect: Aspect): void {
  edit((d) => {
    d.aspect = aspect;
    if (d.photo) d.view = clampView(d.photo, screenSize(aspect), d.view);
  });
}

/* ---------- 重設 ---------- */

/** 換掉整份內容（重設、開啟專案檔；可以復原） */
export function resetAll(next: VhsState = initialState()): void {
  useDoc.getState().replace(next);
}
