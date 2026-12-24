/**
 * 一份文件的工具（2026-12-22，密碼謎題、路線圖、光束機關、星域圖、拼圖、錄音道具共用）：
 * 自動儲存、可以復原的狀態，加上每個工具都要的那幾個小動作（讀回時整理、一次變更一步復原、復原／重做、換掉整份）。
 * 搭配 `@/ui/DocToolShell`。
 */
import type { Draft } from 'immer';
import { normalizeSwaps, type Swapped } from '../fonts/swaps';
import type { DbSave } from './dbSave';
import { createToolStore, historyGesture, type ToolStore } from './index';

export interface DocTool<T extends object> {
  id: string;
  version: number;
  store: ToolStore<T>;
  /** 存檔讀好了（有給 `save` 的工具要等它再畫畫面；其他的一開始就好了） */
  ready: Promise<void>;
  /** 滑桿、文字欄：放開（離開）才記一步 */
  gesture: ReturnType<typeof historyGesture<T>>;
  initial: () => T;
  /** 讀回的資料一律經過它：缺欄位補預設、數值夾在範圍裡、看不懂的選項回到預設 */
  normalize: (raw: unknown) => T;
  now: () => T;
  use: <R>(pick: (d: T) => R) => R;
  edit: (recipe: (d: T) => void) => void;
  replace: (next: T) => void;
  history: (kind: 'undo' | 'redo') => void;
}

export function createDocTool<T extends object>({
  id,
  version = 1,
  initial,
  normalize: tidy,
  save,
}: {
  id: string;
  version?: number;
  initial: () => T;
  normalize: (raw: unknown) => T;
  /** 內容很多時改存 IndexedDB（見 dbSave.ts）；不給就存 localStorage */
  save?: DbSave;
}): DocTool<T> {
  /* 「圖上的字型」每個工具的文件都可以有，工具自己的 normalize 不用管 */
  const normalize = (raw: unknown): T => {
    const doc = tidy(raw);
    const pictureFonts = normalizeSwaps((raw as Swapped | null | undefined)?.pictureFonts);
    return pictureFonts ? { ...doc, pictureFonts } : doc;
  };
  const store = createToolStore<T>(id, initial(), {
    version,
    migrate: (persisted) => normalize(persisted),
    historyLimit: 100,
    ...(save ? { storage: save, deferMs: 600, live: false } : {}),
  });
  /* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
  const tidyUp = () => {
    const cur = store.getState().data;
    const fixed = normalize(cur);
    if (JSON.stringify(fixed) !== JSON.stringify(cur)) store.getState().replace(fixed);
    store.temporal.getState().clear();
  };
  tidyUp();
  const ready = save
    ? save.load().then(async () => {
        await (store as unknown as { persist: { rehydrate: () => unknown } }).persist.rehydrate();
        tidyUp();
        save.watch(() => {
          store.setState({});
          store.flushSave();
        });
      })
    : Promise.resolve();
  return {
    id,
    version,
    store,
    ready,
    gesture: historyGesture(store),
    initial,
    normalize,
    now: () => store.getState().data,
    use: (pick) => store((s) => pick(s.data)),
    edit: (recipe) => store.getState().update((d: Draft<T>) => recipe(d as T)),
    replace: (next) => store.getState().replace(next),
    history: (kind) => {
      store.endGesture();
      const t = store.temporal.getState();
      if (kind === 'undo') t.undo();
      else t.redo();
    },
  };
}

/* ---------- 整理讀回的資料 ---------- */

export const asRecord = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
export const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const asText = (v: unknown, fallback: string, max: number): string =>
  typeof v === 'string' ? v.slice(0, max) : fallback;
export const asNumber = (v: unknown, fallback: number, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
export const asInt = (v: unknown, fallback: number, min: number, max: number): number =>
  Math.round(asNumber(v, fallback, min, max));
export const asBool = (v: unknown, fallback: boolean): boolean =>
  typeof v === 'boolean' ? v : fallback;
export const asOneOf = <V extends string | number>(
  v: unknown,
  list: readonly V[],
  fallback: V,
): V => (list.includes(v as V) ? (v as V) : fallback);
export const asHex = (v: unknown, fallback: string): string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback;
