/**
 * 內容很多的一份文件（2026-12-24，角色與世界觀維基引入）：自動儲存放在 IndexedDB，不佔 localStorage 的 5 MB。
 * 開頁時先讀進記憶體，之後 createDocTool 照平常同步讀；寫入在背景做，失敗時一樣有提醒。
 *
 * ```ts
 * import { dbSave } from '@/core/storage/dbSave'; // 不在 @/core/storage 的入口：很少頁用到
 * export const tool = createDocTool({ id, initial, normalize, save: dbSave(id) });
 * // main.tsx：讀好再畫，不然會先閃一下範例，這時的修改也會被蓋掉
 * void tool.ready.then(() => createRoot(…).render(<App />));
 * ```
 *
 * 不要用頂層的 await 等它：打包時每一頁共用的區塊會整個重新分割，首頁會超過大小上限（2026-12-24 量過）。
 */
import { hasIndexedDb, idbGet, idbSetNow, toolDb } from './idb';
import { announceSave, watchSaves } from './tabs';

const KEY = 'autosave';

export interface DbSave {
  getItem: () => string | null;
  setItem: (name: string, value: string) => Promise<void>;
  removeItem: () => void;
  /** 開頁時讀一次；讀不到資料庫時不會失敗，內容只留在這個分頁，寫入時才說存不進去 */
  load: () => Promise<void>;
  /** 別的分頁存了新的內容 */
  watch: (on: () => void) => void;
}

export function dbSave(toolId: string): DbSave {
  let kept: string | null = null;
  let state: 'waiting' | 'ready' | 'closed' = 'waiting';
  return {
    load: async () => {
      if (!hasIndexedDb()) {
        state = 'closed';
        return;
      }
      try {
        const v = await idbGet<unknown>(KEY, toolDb(toolId));
        kept = typeof v === 'string' ? v : null;
        state = 'ready';
      } catch {
        state = 'closed';
      }
    },
    getItem: () => kept,
    setItem: async (_name, value) => {
      /* 還沒讀好：現在的內容只是範例，不可以蓋掉存檔 */
      if (state === 'waiting') return;
      kept = value;
      if (state === 'closed') throw new Error('這個瀏覽器不能用 IndexedDB');
      await idbSetNow(KEY, value, toolDb(toolId));
      announceSave(toolId);
    },
    removeItem: () => {
      kept = null;
    },
    watch: (on) => {
      watchSaves(toolId, on);
    },
  };
}
