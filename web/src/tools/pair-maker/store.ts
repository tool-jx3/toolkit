/**
 * 角色介紹圖產生器的狀態與存取：
 * - 每個版型一個 createToolStore（localStorage 鍵 `trpg-toolkit:pair-maker:<版型 id>`，有復原／重做）；
 * - 圖片（格子裁切後的 PNG、貼紙）存在 IndexedDB 的圖片庫（core/assets），編輯內容只記圖片的 id；
 * - 介面狀態（目前的編輯對象、分類、選取的貼紙、只看一張）不保存。
 */
import { create } from 'zustand';
import { createAssetStore } from '@/core/assets';
import { makeCanvas } from '@/core/image';
import { createToolStore, pageImageSaves, type ToolStore } from '@/core/storage';
import {
  DRAFT_VERSION,
  type Draft,
  draftAssets,
  migrateDraft,
  type TemplateDef,
  validateDraft,
} from './model';
import { TEMPLATES } from './templates';

export const TOOL_ID = 'pair-maker';
/** 專案檔的資料版本（與自動儲存、存檔槽相同） */
export const PROJECT_VERSION = DRAFT_VERSION;

export const assets = createAssetStore(TOOL_ID);

const stores = new Map<string, ToolStore<Draft>>();

/*
 * 正在存的圖（2026-12-09）：格子的裁切按「套用」、加入貼紙之後，存進圖片庫、解碼、寫進編輯內容這一段在背景跑
 * （裁切對話框按下就關了）。下載 PNG／PDF 前先等它們（outputDraft），下載的才是剛套用的圖——
 * 以前套用後馬上按下載（機器忙時一兩秒內都算），輸出的還是套用前的內容（e2e 偶發失敗）。
 * 存專案檔（專案選單的 pending）、存進存檔槽前也等（2026-12-09 同類問題一批）。做法搬到共用的 createPendingWork。
 * 2026-12-10 起就是這一頁共用的 `pageImageSaves()`：選檔、拖放、貼上之後還在存的圖也一起等（沒有對話框的加圖）。
 */
export const imageSaves = pageImageSaves();

/** 登記一段「存圖、寫進內容」的工作（回傳原本的 promise） */
export function trackImageSave<T>(work: Promise<T>): Promise<T> {
  return imageSaves.track(work);
}

/** 等正在存的圖都寫進內容（等的期間又開始的也一起等）；false＝等到上限還沒存好（照常輸出、提示） */
export function imagesSaved(): Promise<boolean> {
  return imageSaves.settled();
}

/** 自動保存的鍵名（工具 id） */
export const draftToolId = (templateId: string) => `${TOOL_ID}:${templateId}`;

function localGet(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** 版型的編輯內容 store（第一次用到時建立；建立時從 localStorage 讀回） */
export function draftStore(def: TemplateDef): ToolStore<Draft> {
  let s = stores.get(def.id);
  if (!s) {
    const initial = def.initial();
    s = createToolStore<Draft>(draftToolId(def.id), initial, {
      version: DRAFT_VERSION,
      /* 舊版本的自動儲存：補上新的設定（之後 openDraft 再檢查一次） */
      migrate: (data, from) => {
        const m = migrateDraft(def, data, from);
        return m && typeof m === 'object' ? { ...initial, ...(m as Partial<Draft>) } : initial;
      },
      historyLimit: 60,
      coalesceMs: 500,
    });
    stores.set(def.id, s);
  }
  return s;
}

/** 不記進復原紀錄的變更（自動分頁、讀回時的修正） */
export function silently(store: ToolStore<Draft>, fn: () => void): void {
  const t = store.temporal.getState();
  t.pause();
  try {
    fn();
  } finally {
    t.resume();
  }
}

export interface OpenResult {
  store: ToolStore<Draft>;
  /** 有讀回上次的內容 */
  restored: boolean;
  /** 讀回的內容不能用（已換成初始內容） */
  failed: boolean;
}

/**
 * 開啟版型：建立（或取用）store；有自動保存的內容時檢查一次（不合格就回到初始內容）。
 */
export function openDraft(def: TemplateDef): OpenResult {
  const existed = stores.has(def.id);
  const had = existed || localGet(`trpg-toolkit:${draftToolId(def.id)}`) !== null;
  const store = draftStore(def);
  if (existed || !had) return { store, restored: false, failed: false };
  try {
    const fixed = validateDraft(def, store.getState().data);
    silently(store, () => store.getState().replace(fixed));
    store.temporal.getState().clear();
    return { store, restored: true, failed: false };
  } catch {
    silently(store, () => store.getState().replace(def.initial()));
    store.temporal.getState().clear();
    return { store, restored: false, failed: true };
  }
}

/* ---------- 介面狀態 ---------- */

export interface UiState {
  /** 版型 → 目前的編輯對象 */
  side: Record<string, string>;
  /** `版型|對象` → 分類 */
  group: Record<string, string>;
  /** 選取的貼紙 */
  sticker: string | null;
  /** 多人資料框：只看目前的角色 */
  solo: boolean;
  /** 最近一次從畫布點的項目（設定欄要捲過去） */
  revealTick: number;
  setSide: (tpl: string, side: string) => void;
  setGroup: (tpl: string, side: string, group: string) => void;
  open: (tpl: string, side: string, group?: string) => void;
  setSticker: (id: string | null) => void;
  setSolo: (on: boolean) => void;
}

export const STICKER_SIDE = '__stickers';

export const useUi = create<UiState>()((set) => ({
  side: {},
  group: {},
  sticker: null,
  solo: false,
  revealTick: 0,
  setSide: (tpl, side) => set((s) => ({ side: { ...s.side, [tpl]: side } })),
  setGroup: (tpl, side, group) =>
    set((s) => ({ group: { ...s.group, [`${tpl}|${side}`]: group } })),
  open: (tpl, side, group) =>
    set((s) => ({
      side: { ...s.side, [tpl]: side },
      group: group ? { ...s.group, [`${tpl}|${side}`]: group } : s.group,
      revealTick: s.revealTick + 1,
    })),
  setSticker: (id) => set({ sticker: id }),
  setSolo: (on) => set({ solo: on }),
}));

/* ---------- 量字寬用的 context ---------- */

let measureCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
export function measureContext(): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  if (!measureCtx) measureCtx = makeCanvas(4, 4).getContext('2d') as CanvasRenderingContext2D;
  return measureCtx;
}

/* ---------- 圖片庫的整理 ---------- */

/** 所有版型（目前內容＋復原紀錄）與存檔槽用到的圖片 */
export async function referencedIds(slotIds: Iterable<string>): Promise<Set<string>> {
  const keep = new Set<string>(slotIds);
  for (const def of TEMPLATES) {
    const had = stores.has(def.id) || localGet(`trpg-toolkit:${draftToolId(def.id)}`) !== null;
    if (!had) continue;
    const st = draftStore(def);
    const add = (d: Draft | undefined) => {
      if (d) for (const id of draftAssets(d)) keep.add(id);
    };
    add(st.getState().data);
    const t = st.temporal.getState();
    for (const p of t.pastStates) add(p.data as Draft | undefined);
    for (const f of t.futureStates) add(f.data as Draft | undefined);
  }
  return keep;
}
