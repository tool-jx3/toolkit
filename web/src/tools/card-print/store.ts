/**
 * 狀態與動作：
 * - useDoc：卡片、共用的背面、兩個分頁的設定、小冊子的 PDF（只記 id）——自動儲存、可以復原；
 * - useView：分頁、預覽的第幾張紙與哪一面（自動儲存，不列入復原）；
 * - useRuntime：只在這次開頁有效的東西（PDF 讀出來的頁面資訊、匯出中）。
 * 卡片的圖存在 IndexedDB 的資產庫（core/assets），PDF 存在另一個資產庫；狀態只記 id。
 */
import { create } from 'zustand';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import type { PageBox } from './impose';
import {
  type BookletSettings,
  CARD_MAX,
  CARD_MIN,
  CARD_SIZES,
  CARDS_MAX,
  type CardItem,
  type CardsSettings,
  COUNT_MAX,
  CUSTOM,
  clamp,
  DATA_VERSION,
  docImageIds,
  initialDoc,
  normalizeDoc,
  type PrintDoc,
  TOOL_ID,
} from './model';
import type { Mode } from './strings';

export { TOOL_ID };

export const assets = createAssetStore(TOOL_ID);
export const pdfAssets = createAssetStore(TOOL_ID, { name: 'pdf' });

export const useDoc = createToolStore<PrintDoc>(TOOL_ID, initialDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
  coalesceMs: 0,
  historyLimit: 100,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

/** 滑桿、數字欄、文字欄：放開（離開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): PrintDoc => useDoc.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: PrintDoc) => void): void {
  useDoc.getState().update((d) => {
    recipe(d as PrintDoc);
  });
}

export function historyStep(kind: 'undo' | 'redo'): void {
  useDoc.endGesture();
  const t = useDoc.temporal.getState();
  if (kind === 'undo') t.undo();
  else t.redo();
}

export const setCards = (patch: Partial<CardsSettings>): void =>
  edit((d) => {
    Object.assign(d.cards.settings, patch);
  });

export const setBooklet = (patch: Partial<BookletSettings>): void =>
  edit((d) => {
    Object.assign(d.booklet.settings, patch);
  });

/** 手勢中的設定變更（滑桿、數字欄打字中）：放開才記一步 */
export const liveCards = gesture.live((patch: Partial<CardsSettings>) => setCards(patch));
export const liveBooklet = gesture.live((patch: Partial<BookletSettings>) => setBooklet(patch));

/* ---------- 卡片 ---------- */

/** 加在最後；超過上限的不加，回傳加了幾張 */
/** `size`：順便設定成品大小（別的工具送來的） */
export function addCards(list: CardItem[], size: { w: number; h: number } | null = null): number {
  let added = 0;
  edit((d) => {
    if (size) {
      const s = d.cards.settings;
      const same = CARD_SIZES.find((c) => c.w === size.w && c.h === size.h);
      s.sizePreset = same?.id ?? CUSTOM;
      s.w = clamp(size.w, CARD_MIN, CARD_MAX);
      s.h = clamp(size.h, CARD_MIN, CARD_MAX);
    }
    const room = Math.max(0, CARDS_MAX - d.cards.cards.length);
    const take = list.slice(0, room);
    d.cards.cards.push(...take);
    added = take.length;
  });
  return added;
}

export function removeCard(id: string): void {
  edit((d) => {
    d.cards.cards = d.cards.cards.filter((c) => c.id !== id);
  });
}

export function clearCards(): void {
  edit((d) => {
    d.cards.cards = [];
  });
}

export function moveCard(from: number, to: number): void {
  edit((d) => {
    const list = d.cards.cards;
    if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return;
    const [it] = list.splice(from, 1);
    list.splice(to, 0, it);
  });
}

export const setCount = gesture.live((id: string, count: number) => {
  edit((d) => {
    const c = d.cards.cards.find((x) => x.id === id);
    if (c) c.count = clamp(Math.round(count), 1, COUNT_MAX);
  });
});

export function setAllCounts(count: number): void {
  edit((d) => {
    for (const c of d.cards.cards) c.count = clamp(Math.round(count), 1, COUNT_MAX);
  });
}

export function setCardBack(id: string, back: CardItem['back']): void {
  edit((d) => {
    const c = d.cards.cards.find((x) => x.id === id);
    if (c) c.back = back;
  });
}

export function setSharedBack(back: PrintDoc['cards']['back']): void {
  edit((d) => {
    d.cards.back = back;
  });
}

/** 換掉整份內容（開專案檔、全部重來）並清空復原紀錄之外的東西：復原紀錄保留，可以復原 */
export function replaceDoc(next: PrintDoc): void {
  useDoc.getState().replace(next);
}

/* ---------- 介面（不列入復原） ---------- */

export interface ViewState {
  mode: Mode;
  /** 卡牌預覽的第幾張紙（0 起算）與哪一面 */
  cardsSheet: number;
  cardsSide: 'front' | 'back';
  bookletSheet: number;
  bookletSide: 'outer' | 'inner';
}

export const initialView = (): ViewState => ({
  mode: 'cards',
  cardsSheet: 0,
  cardsSide: 'front',
  bookletSheet: 0,
  bookletSide: 'outer',
});

export const useView = createPreviewStore<ViewState>(TOOL_ID, initialView());

/* 存下來的介面狀態可能被改壞：開頁時整理一次 */
{
  const v = useView.getState().data;
  const d = initialView();
  const fixed: ViewState = {
    mode: v.mode === 'booklet' ? 'booklet' : 'cards',
    cardsSheet: Number.isInteger(v.cardsSheet) && v.cardsSheet >= 0 ? v.cardsSheet : 0,
    cardsSide: v.cardsSide === 'back' ? 'back' : d.cardsSide,
    bookletSheet: Number.isInteger(v.bookletSheet) && v.bookletSheet >= 0 ? v.bookletSheet : 0,
    bookletSide: v.bookletSide === 'inner' ? 'inner' : d.bookletSide,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(v)) useView.getState().replace(fixed);
}

export const setView = (patch: Partial<ViewState>): void => useView.getState().patch(patch);

/** 這次開頁才有的狀態 */
export interface RuntimeState {
  /** 讀進來的 PDF 的頁面資訊（id 對到 useDoc 的 booklet.source.id） */
  pdf: { id: string; boxes: PageBox[] } | null;
  pdfStatus: 'none' | 'loading' | 'ready' | 'missing' | 'error';
  pdfError: string | null;
}

export const useRuntime = create<RuntimeState>(() => ({
  pdf: null,
  pdfStatus: 'none',
  pdfError: null,
}));

/** 目前的狀態＋復原紀錄用到的圖（整理資產庫時保留） */
export const referencedImages = (): Set<string> =>
  referencedAssetIds(useDoc, (d) => docImageIds(d));
export const referencedPdfs = (): Set<string> =>
  referencedAssetIds(useDoc, (d) => (d.booklet.source ? [d.booklet.source.id] : []));
