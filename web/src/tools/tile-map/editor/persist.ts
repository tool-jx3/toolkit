/**
 * 自動存檔（IndexedDB `trpg-toolkit:tool:tile-map`）：
 * - `workspace`：目前的地圖（編碼後的格子；改了 0.6 秒後寫入）。
 * - `library`：圖庫（改了 0.1 秒後寫入）。
 * 離開頁面、切到背景時兩者還沒寫的立刻寫（有還沒寫的時候從 beforeunload 就開始寫）。
 * 寫入一律寫完就提交（`idbSetNow`）：還沒提交的交易在頁面被拿掉時會被放棄。
 * 自訂圖塊的圖片在資產庫（同一個工具的另一個資料庫，依內容產生 id）。
 * 開頁時：讀圖庫、讀上次的地圖、讀好用到的圖片、清掉沒人用的舊圖片；讀完之前不寫，免得蓋掉上次的地圖。
 */
import {
  announceSave,
  hasIndexedDb,
  idbGet,
  idbSetNow,
  isSavePaused,
  markUnsaved,
  toolDb,
  watchSaves,
} from '@/core/storage';
import { decodeMap, encodeMap } from '../model/codec';
import { readLibrary } from '../model/library';
import { pruneDefs } from '../model/map';
import type { TileMap } from '../model/types';
import { builtinTile } from '../tiles/builtin';
import { editorNow, libraryNow, mapNow, setEditor, TOOL_ID, useLibrary, useMap } from './store';
import { assets, loadBuiltins, preloadImages, usedImages } from './tiles';

const WORKSPACE = 'workspace';
const LIBRARY = 'library';
const SAVE_DELAY_MS = 600;

let db: ReturnType<typeof toolDb> | null = null;
const store = () => {
  db ??= toolDb(TOOL_ID);
  return db;
};

type Notify = (kind: 'restoreFailed' | 'saveFailed' | 'libraryFailed' | 'restored') => void;
let notify: Notify = () => {};
export function bindPersistNotify(fn: Notify): void {
  notify = fn;
}

/**
 * 寫一筆，寫完就提交（`@/core/storage` 的 idbSetNow）。離開頁面、切到背景時頁面接著可能被拿掉，
 * 還沒提交的交易會被放棄（重新整理時圖庫的變更因此丟過）；平常的寫入也這樣寫，離開頁面時剛好在寫的那一筆也不會丟。
 */
const put = (key: string, value: unknown): Promise<void> => idbSetNow(key, value, store());

/* ---------- 地圖 ---------- */

let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let warned = false;

async function writeWorkspace(map: TileMap): Promise<void> {
  if (!hasIndexedDb()) return;
  /* 別的分頁存過：先不寫，免得蓋掉那邊的（@/core/storage 的 tabs.ts） */
  if (isSavePaused(TOOL_ID)) {
    markUnsaved(TOOL_ID);
    return;
  }
  try {
    await put(WORKSPACE, encodeMap(pruneDefs(map)));
    announceSave(TOOL_ID);
    setEditor({ savedAt: Date.now(), saveError: false });
  } catch {
    setEditor({ saveError: true });
    if (!warned) {
      warned = true;
      notify('saveFailed');
    }
  }
}

function flushWorkspace(): void {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  armLeave();
  void writeWorkspace(mapNow());
}

function scheduleSave(): void {
  if (!started) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    armLeave();
    void writeWorkspace(mapNow());
  }, SAVE_DELAY_MS);
  armLeave();
}

/* ---------- 圖庫 ---------- */

let libTimer: ReturnType<typeof setTimeout> | null = null;
let libWarned = false;

function writeLibrary(): void {
  if (isSavePaused(TOOL_ID)) {
    markUnsaved(TOOL_ID);
    return;
  }
  const done = put(LIBRARY, libraryNow()).then(() => announceSave(TOOL_ID));
  done.catch(() => {
    if (!libWarned) {
      libWarned = true;
      notify('libraryFailed');
    }
  });
}

/** 還沒存的圖庫變更立刻存（離開頁面、切到背景時） */
function flushLibrary(): void {
  if (!libTimer) return;
  clearTimeout(libTimer);
  libTimer = null;
  armLeave();
  writeLibrary();
}

function scheduleLibrary(): void {
  if (!started || !hasIndexedDb()) return;
  if (libTimer) clearTimeout(libTimer);
  libTimer = setTimeout(() => {
    libTimer = null;
    armLeave();
    writeLibrary();
  }, 100);
  armLeave();
}

/** 離開頁面、切到背景：地圖與圖庫都立刻存 */
function flushAll(): void {
  flushWorkspace();
  flushLibrary();
}

let armed = false;
/**
 * 有還沒寫的時候才掛 beforeunload：關分頁、重新整理、換網址時它比 pagehide 早，頁面還會再跑一下，
 * 寫入比較來得及（只在 pagehide 寫時，重新整理約 1～2％ 還是丟）。一直掛著的話有的瀏覽器不把這一頁放進上一頁的快取，
 * 所以寫完就拿掉；pagehide、切到背景照舊（手機不一定有 beforeunload）。
 */
function armLeave(): void {
  const pending = timer !== null || libTimer !== null;
  if (pending === armed) return;
  armed = pending;
  if (pending) window.addEventListener('beforeunload', flushAll);
  else window.removeEventListener('beforeunload', flushAll);
}

/** 圖庫換掉（改名、匯入、刪除…）；自動存 */
export function setLibrary(lib: ReturnType<typeof libraryNow>): void {
  useLibrary.setState({ lib });
}

/* ---------- 開頁 ---------- */

let booting: Promise<void> | null = null;

/** 開頁的整理（只做一次） */
export function bootPersistence(): Promise<void> {
  booting ??= boot();
  return booting;
}

async function boot(): Promise<void> {
  const builtins = loadBuiltins();
  let restored = false;
  if (hasIndexedDb()) {
    try {
      const raw = await idbGet<unknown>(LIBRARY, store());
      if (raw) useLibrary.setState({ lib: readLibrary(raw) });
    } catch {
      notify('libraryFailed');
    }
    try {
      const raw = await idbGet<unknown>(WORKSPACE, store());
      if (raw) {
        const map = decodeMap(raw, builtinTile);
        useMap.getState().replace(map);
        restored = true;
      }
    } catch {
      notify('restoreFailed');
    }
  }
  useMap.temporal.getState().clear();
  useLibrary.setState({ loaded: true });
  /* 畫的圖層：第一層 */
  const first = mapNow().layers[0]?.id ?? 'layer-0';
  if (!mapNow().layers.some((l) => l.id === editorNow().active))
    setEditor({ active: first, layers: [first], layerAnchor: first });
  await builtins.catch(() => undefined);
  const keep = usedImages([mapNow()]);
  await preloadImages(keep).catch(() => []);
  setEditor({ ready: true });
  started = true;
  watchSaves(TOOL_ID, () => {
    void writeWorkspace(mapNow());
    writeLibrary();
  });
  if (restored) notify('restored');
  /* 沒人用的舊圖片（地圖、復原紀錄、圖庫都沒用到）清掉 */
  void assets.gcStale(keepImages()).catch(() => []);
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAll();
  });
}

/** 還有人用的圖片：目前的地圖、復原／重做紀錄裡的地圖、圖庫 */
export function keepImages(): Set<string> {
  const t = useMap.temporal.getState();
  const maps = [
    mapNow(),
    ...t.pastStates.map((s) => s.data),
    ...t.futureStates.map((s) => s.data),
  ].filter((m): m is TileMap => !!m);
  return usedImages(maps);
}

useMap.subscribe((s, prev) => {
  if (s.data !== prev.data) scheduleSave();
});
useLibrary.subscribe((s, prev) => {
  if (s.lib !== prev.lib) scheduleLibrary();
});
