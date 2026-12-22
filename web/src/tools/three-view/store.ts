/**
 * 狀態：
 * - useDoc：作業（自動儲存 `trpg-toolkit:three-view`、復原／重做、專案檔）。圖片存在資產庫（raster.ts 的 images），作業只記 id。
 * - useView：不列入復原的畫面狀態（分頁、匯出的格式、倍率、每秒格數…）。
 * - useSession：這次開頁做出來的立體、進度與問題。
 */
import { create } from 'zustand';
import { referencedAssetIds } from '@/core/assets';
import {
  createPreviewStore,
  createStartScreen,
  createToolStore,
  historyGesture,
} from '@/core/storage';
import type { BuiltSolid } from './build';
import { DATA_VERSION, type Doc, docImages, newDoc, normalizeDoc, TOOL_ID } from './model';
import type { EmptyReason } from './raster';
import type { FaceId } from './views';

/** 觸控的裝置先做粗一點（算得快、畫得動） */
const coarse =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

/** 觸控的裝置：範本、空白的作業都從 48 開始（使用者自己存的檔不改） */
export const forDevice = (d: Doc): Doc => (coarse ? { ...d, size: Math.min(d.size, 48) } : d);

const blankDoc = (): Doc => forDevice(newDoc());

export const useDoc = createToolStore<Doc>(TOOL_ID, blankDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
});

/** 開頁的範本畫面（第一次造訪、全部重來之後） */
export const startScreen = createStartScreen(useDoc);

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const now = useDoc.getState().data;
  const tidy = normalizeDoc(now);
  if (JSON.stringify(tidy) !== JSON.stringify(now)) useDoc.getState().replace(tidy);
  useDoc.temporal.getState().clear();
}

export const docNow = (): Doc => useDoc.getState().data;

/** 連續的調整（拉桿、打字）：0.4 秒內的變更併成一步 */
export function tweak(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => recipe(d as Doc));
}

/** 一次做完的動作（按鈕、選單、開關）：自己算一步 */
export function step(recipe: (d: Doc) => void): void {
  if (useDoc.inGesture()) {
    tweak(recipe);
    return;
  }
  useDoc.beginGesture();
  try {
    tweak(recipe);
  } finally {
    useDoc.endGesture();
  }
}

/** 文字欄：從進入到離開算一步 */
export const gesture = historyGesture(useDoc);

export function openDoc(d: Doc): void {
  useDoc.beginGesture();
  try {
    useDoc.getState().replace(d);
  } finally {
    useDoc.endGesture();
  }
}

/** 目前的作業、復原紀錄、開頁畫面的「上次的作業」用到的圖 */
export function imagesInUse(): Set<string> {
  const keep = new Set(referencedAssetIds(useDoc, docImages));
  const previous = startScreen.get().previous?.data;
  if (previous) for (const id of docImages(normalizeDoc(previous))) keep.add(id);
  return keep;
}

/* ---------- 不列入復原的畫面狀態 ---------- */

export const TABS = ['faces', 'solid', 'look', 'riddle'] as const;
export type TabId = (typeof TABS)[number];
export const EXPORT_IDS = [
  'apng',
  'gif',
  'webp',
  'video',
  'png',
  'sheet',
  'html',
  'glb',
  'stl',
] as const;
export type ExportId = (typeof EXPORT_IDS)[number];
export const FPS_CHOICES = [12, 15, 20, 24, 30] as const;
export const SCALE_CHOICES = [0.5, 0.75, 1, 1.5, 2] as const;

export interface ViewState {
  tab: TabId;
  /** 正在編輯哪一面 */
  face: FaceId;
  format: ExportId;
  fps: number;
  plays: number;
  scale: number;
  quantize: boolean;
}

const VIEW: ViewState = {
  tab: 'faces',
  face: 'front',
  format: 'apng',
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: true,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW);

{
  const v = useView.getState().data as Partial<ViewState>;
  const pick = <T>(value: unknown, list: readonly T[], or: T): T =>
    list.includes(value as T) ? (value as T) : or;
  const tidy: ViewState = {
    tab: pick(v.tab, TABS, VIEW.tab),
    face: pick(v.face, ['front', 'side', 'top'] as const, VIEW.face),
    format: pick(v.format, EXPORT_IDS, VIEW.format),
    fps: pick<number>(v.fps, FPS_CHOICES, VIEW.fps),
    plays:
      Number.isInteger(v.plays) && (v.plays as number) >= 0 ? Math.min(99, v.plays as number) : 0,
    scale: pick<number>(v.scale, SCALE_CHOICES, VIEW.scale),
    quantize: v.quantize !== false,
  };
  if (JSON.stringify(tidy) !== JSON.stringify(v)) useView.getState().replace(tidy);
}

export const viewNow = (): ViewState => useView.getState().data;
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

/* ---------- 這次開頁 ---------- */

export type Trouble =
  | { kind: 'empty'; face: FaceId; reason: EmptyReason }
  | { kind: 'nothing' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; message: string };

export interface Session {
  solid: BuiltSolid | null;
  /** solid 是哪一份設定做的 */
  solidKey: string;
  /** 畫面還沒跟上設定（等停頓、畫剪影、做立體） */
  working: boolean;
  trouble: Trouble | null;
  webgl: boolean;
  exporting: boolean;
  playing: boolean;
  /** 按「再做一次」 */
  retry: number;
}

export const useSession = create<Session>(() => ({
  solid: null,
  solidKey: '',
  working: false,
  trouble: null,
  webgl: true,
  exporting: false,
  playing: false,
  retry: 0,
}));

/** 等立體跟上目前的設定；signal 取消時丟 AbortError */
export function whenReady(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!useSession.getState().working) {
      resolve();
      return;
    }
    const abort = () => {
      done();
      reject(new DOMException('已取消', 'AbortError'));
    };
    const off = useSession.subscribe((s) => {
      if (s.working) return;
      done();
      resolve();
    });
    const done = () => {
      off();
      signal?.removeEventListener('abort', abort);
    };
    signal?.addEventListener('abort', abort, { once: true });
  });
}
