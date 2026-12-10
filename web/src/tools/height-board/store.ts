/**
 * 立繪身高比較板的資料：角色清單（復原／重做、自動保存）＋圖片資產庫。
 *
 * - 角色資料很小，用 createToolStore 存 localStorage（鍵名 trpg-toolkit:height-board），但寫入延後約 0.4 秒
 *   （規格 F48：每次變更後約 0.4 秒保存）；離開頁面時立即寫入。
 * - 原始圖片存 IndexedDB（core/assets），角色只記圖片的 id。
 * - 寫不進去（瀏覽器不允許、空間不足）時記下原因、之後不再嘗試；工具其餘功能照常。
 */

import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { type ImageSaveFailure, imageOpaqueBounds, isQuotaError } from '@/core/image';
import { createToolStore, pageImageSaves } from '@/core/storage';
import {
  AUTOSAVE_DELAY_MS,
  type BoardData,
  EMPTY_BOARD,
  HISTORY_LIMIT,
  OPAQUE_THRESHOLD,
  type Rect,
} from './logic';

export const TOOL_ID = 'height-board';
/** 專案檔的資料版本 */
export const PROJECT_VERSION = 1;

/* ---------- 自動保存的狀態 ---------- */

export type SaveFailure = 'unavailable' | 'quota';

interface SaveState {
  savedAt: number | null;
  failure: SaveFailure | null;
}

export const useSaveState = create<SaveState>(() => ({ savedAt: null, failure: null }));

let disabled = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let pending: { name: string; value: string } | null = null;

function local(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 自動保存無法使用：記下原因，之後不再嘗試 */
export function disableAutosave(reason: ImageSaveFailure | SaveFailure | undefined): void {
  if (disabled) return;
  disabled = true;
  pending = null;
  clearTimeout(timer);
  useSaveState.setState({ failure: reason === 'quota' ? 'quota' : 'unavailable' });
}

export const autosaveDisabled = (): boolean => disabled;

/** 立即寫入還沒寫的變更 */
export function flushAutosave(): void {
  clearTimeout(timer);
  timer = undefined;
  const p = pending;
  pending = null;
  if (!p || disabled) return;
  const ls = local();
  if (!ls) {
    disableAutosave('unavailable');
    return;
  }
  try {
    ls.setItem(p.name, p.value);
    useSaveState.setState({ savedAt: Date.now() });
  } catch (e) {
    disableAutosave(isQuotaError(e) ? 'quota' : 'unavailable');
  }
}

/** 延後寫入的 localStorage（給 createToolStore） */
const delayedStorage: StateStorage = {
  getItem: (key) => {
    try {
      return local()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    if (disabled) return;
    pending = { name: key, value };
    clearTimeout(timer);
    timer = setTimeout(flushAutosave, AUTOSAVE_DELAY_MS);
  },
  removeItem: (key) => {
    try {
      local()?.removeItem(key);
    } catch {
      /* 不能刪就算了 */
    }
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushAutosave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAutosave();
  });
}

/** 角色清單（每個動作各自一步復原；連續動作用 beginGesture／endGesture 合成一步） */
export const useBoard = createToolStore<BoardData>(TOOL_ID, EMPTY_BOARD, {
  version: 1,
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
  storage: delayedStorage,
});

/* ---------- 圖片 ---------- */

export const assets = createAssetStore(TOOL_ID);

/**
 * 正在加入的圖（2026-12-09）：「加入角色」的對話框按「加入」就關，存進資產庫、解碼、放上盤面這一段在背景跑。
 * 匯出 PNG、存專案檔前先等它（拿到的才有剛加入的角色）。
 * 2026-12-10 起就是這一頁共用的 `pageImageSaves()`：選檔、拖放、貼上之後還在存的圖也一起等（沒有對話框的加圖）。
 */
export const imageSaves = pageImageSaves();

export interface PreparedImage {
  imageId: string;
  /** 去除透明留白後的範圍（門檻 16；整張透明時是整張圖） */
  crop: Rect;
  persisted: boolean;
  reason?: ImageSaveFailure;
}

/** 範圍：不透明度大於 16 的像素的外接矩形；整張透明時整張圖 */
export function cropOf(bmp: ImageBitmap): Rect {
  return (
    imageOpaqueBounds(bmp, OPAQUE_THRESHOLD) ?? { x: 0, y: 0, width: bmp.width, height: bmp.height }
  );
}

/** 存進資產庫並解碼、找出範圍；讀不了時丟錯 */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const r = await assets.add(file);
  let bmp: ImageBitmap | undefined;
  try {
    bmp = await assets.bitmap(r.id);
  } catch {
    bmp = undefined;
  }
  if (!bmp?.width || !bmp.height) throw new Error('decode');
  return { imageId: r.id, crop: cropOf(bmp), persisted: r.persisted, reason: r.reason };
}

/**
 * 清掉以前留下、沒有人用的圖（目前的角色＋復原／重做歷史都保留；這次開頁加進資產庫的也保留——
 * assets.gcStale，避免和進行中的加入、讀到一半的專案檔互相干擾）。開頁還原後、開啟專案檔後呼叫。
 */
export async function collectGarbage(): Promise<void> {
  const keep = referencedAssetIds(useBoard, (d) => d.characters.map((c) => c.imageId));
  try {
    await assets.gcStale(keep);
  } catch {
    /* 清不掉就下次再清 */
  }
}

/* ---------- 解碼後的圖與清單縮圖 ---------- */

let bitmapVersion = 0;
const bitmapListeners = new Set<() => void>();
const loading = new Set<string>();
/** 不存進資產庫的圖（操作導覽的練習用人形）：只在記憶體裡 */
const transient = new Map<string, ImageBitmap>();

const notifyBitmaps = () => {
  bitmapVersion++;
  for (const f of bitmapListeners) f();
};

export function setTransientBitmap(id: string, bmp: ImageBitmap): void {
  transient.set(id, bmp);
  notifyBitmaps();
}

/**
 * 讀不到的圖（開頁時資料庫裡沒有、資料庫暫時打不開，或解碼失敗）：角色照樣留在盤面資料裡（自動保存不會把它們洗掉），
 * 盤面上畫成「圖片讀不到」的框、清單標示出來；這次開頁不再重讀（避免一直重試），下次開頁讀得到就回來。
 * 之後同一張圖讀得到了（加入同一個檔、開啟含這張圖的專案檔）就自動恢復（驗證後修正，見規格 D8）。
 */
const unreadable = new Set<string>();

/** 記下讀不到的圖（開頁還原時 preload 找不到的） */
export function markUnreadable(ids: Iterable<string>): void {
  let changed = false;
  for (const id of ids) {
    if (transient.has(id) || assets.peekBitmap(id) || unreadable.has(id)) continue;
    unreadable.add(id);
    changed = true;
  }
  if (changed) notifyBitmaps();
}

/** 這張圖讀不到（讀得到之後自動恢復） */
export function isUnreadable(id: string): boolean {
  if (!unreadable.has(id)) return false;
  if (transient.has(id) || assets.peekBitmap(id)) {
    unreadable.delete(id);
    return false;
  }
  return true;
}

/** 要畫某張圖：還沒解碼就開始解碼，好了通知重畫；讀不到的圖不重讀 */
export function requestBitmap(id: string): ImageBitmap | undefined {
  const temp = transient.get(id);
  if (temp) return temp;
  const hit = assets.peekBitmap(id);
  if (hit) {
    unreadable.delete(id);
    return hit;
  }
  if (loading.has(id) || unreadable.has(id)) return undefined;
  loading.add(id);
  assets
    .bitmap(id)
    .catch(() => undefined)
    .then((bmp) => {
      loading.delete(id);
      if (!bmp) unreadable.add(id);
      notifyBitmaps();
    });
  return undefined;
}

export function subscribeBitmaps(f: () => void): () => void {
  bitmapListeners.add(f);
  return () => bitmapListeners.delete(f);
}

export const getBitmapVersion = (): number => bitmapVersion;

const THUMB_BOX = { width: 120, height: 168 };
const thumbs = new Map<string, HTMLCanvasElement>();

/** 清單縮圖：去除留白後的圖，等比縮進 120 × 168（顯示 60 × 84 的兩倍） */
export function thumbnailOf(id: string, crop: Rect): HTMLCanvasElement | null {
  const key = `${id}|${crop.x},${crop.y},${crop.width},${crop.height}`;
  const hit = thumbs.get(key);
  if (hit) return hit;
  const bmp = requestBitmap(id);
  if (!bmp || typeof document === 'undefined') return null;
  const k = Math.min(1, THUMB_BOX.width / crop.width, THUMB_BOX.height / crop.height);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(crop.width * k));
  c.height = Math.max(1, Math.round(crop.height * k));
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, crop.x, crop.y, crop.width, crop.height, 0, 0, c.width, c.height);
  thumbs.set(key, c);
  return c;
}
