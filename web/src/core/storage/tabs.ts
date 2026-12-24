/**
 * 同一個工具開在兩個分頁時不互相蓋掉（2026-12-23）。
 *
 * 每個分頁自動儲存時都是整份寫進去，後寫的會蓋掉先寫的。別的分頁存了不一樣的內容時，這個分頁先**暫停**自動儲存，
 * ToolShell 顯示一條提醒，由使用者選「載入最新的內容」或「改用這個分頁的內容」。
 * - createToolStore 存在 localStorage 的內容自動處理（`storage` 事件）；自己會跟著別的分頁更新的工具給 `otherTabs: 'own'`。
 * - 內容存在 IndexedDB 的工具：寫入前看 `isSavePaused`、寫完呼叫 `announceSave`、開頁時呼叫一次 `watchSaves`。
 */
import { create } from 'zustand';

interface Pause {
  /** 暫停之後這個分頁又改過（離開頁面前要問） */
  dirty: boolean;
  /** 使用者選了不留這個分頁的內容 */
  dropped?: boolean;
  /** 改用這個分頁的內容：恢復儲存之後立刻寫一次 */
  keep: () => void;
}

/** 儲存用的 id 是不是這個工具的：`<id>` 本身，或 `<id>:<名稱>`（一個工具有好幾份自動儲存） */
export const belongsTo = (id: string, toolId: string): boolean =>
  id === toolId || id.startsWith(`${toolId}:`);

const paused = create<Record<string, Pause | undefined>>(() => ({}));

/** 自動儲存是不是因為別的分頁改過而暫停 */
export const isSavePaused = (toolId: string): boolean => !!paused.getState()[toolId];

/** 這個工具有沒有任何一份內容暫停儲存 */
export const useSavePaused = (toolId: string): boolean =>
  paused((s) => Object.keys(s).some((k) => s[k] && belongsTo(k, toolId)));

const pausedIds = (toolId: string): string[] => {
  const s = paused.getState();
  return Object.keys(s).filter((k) => s[k] && belongsTo(k, toolId));
};

/** 別的分頁存了不一樣的內容：暫停這個分頁的自動儲存 */
export function pauseSaves(toolId: string, keep: () => void): void {
  if (isSavePaused(toolId)) return;
  paused.setState({ [toolId]: { dirty: false, keep } });
}

/** 暫停中本來要存一次（內容沒有寫進去） */
export function markUnsaved(toolId: string): void {
  const p = paused.getState()[toolId];
  if (p && !p.dirty) paused.setState({ [toolId]: { ...p, dirty: true } });
}

/** 暫停之後這個分頁有沒有改過 */
export const hasUnsaved = (toolId: string): boolean =>
  pausedIds(toolId).some((k) => {
    const p = paused.getState()[k];
    return !!p?.dirty && !p.dropped;
  });

const beforeKeep = new Map<string, Set<() => void>>();

/**
 * 使用者選「改用這個分頁的內容」時先做的事（圖片資產庫：把別的分頁刪掉的圖存回去）。
 * 一個工具可以登記好幾個；登記之後一直留著（資產庫和頁面一樣長命）。
 */
export function onKeepThisTab(toolId: string, run: () => void): void {
  const list = beforeKeep.get(toolId) ?? new Set();
  beforeKeep.set(toolId, list.add(run));
}

/** 改用這個分頁的內容（蓋過別的分頁存的） */
export function keepThisTab(toolId: string): void {
  for (const run of beforeKeep.get(toolId) ?? []) run();
  for (const id of pausedIds(toolId)) {
    const p = paused.getState()[id];
    paused.setState({ [id]: undefined });
    p?.keep();
  }
}

/** 不留這個分頁的內容（重新載入之前呼叫，離開時就不再問） */
export function dropUnsaved(toolId: string): void {
  for (const id of pausedIds(toolId)) {
    const p = paused.getState()[id];
    if (p) paused.setState({ [id]: { ...p, dropped: true } });
  }
}

/* ---------- 內容存在 IndexedDB 的工具 ---------- */

const channels = new Map<string, BroadcastChannel>();

/**
 * 開始聽別的分頁的存檔，傳回停止的函式。`doc`：目前開著哪一份（一個工具有好幾份作品時，只有同一份才會暫停）；
 * `keep`：使用者選「改用這個分頁的內容」時立刻存一次。
 */
export function watchSaves(
  toolId: string,
  keep: () => void,
  doc: () => string = () => '',
): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  channels.get(toolId)?.close();
  const channel = new BroadcastChannel(`trpg-toolkit:saved:${toolId}`);
  channel.onmessage = (e: MessageEvent<unknown>) => {
    if (e.data === doc()) pauseSaves(toolId, keep);
  };
  channels.set(toolId, channel);
  return () => {
    channel.close();
    if (channels.get(toolId) === channel) channels.delete(toolId);
    /* 換成別份作品：之前那一份的暫停不再有意義 */
    paused.setState({ [toolId]: undefined });
  };
}

/** 告訴別的分頁：這一份剛存過 */
export function announceSave(toolId: string, doc = ''): void {
  channels.get(toolId)?.postMessage(doc);
}

/* ---------- 同一份資料開在幾個分頁 ---------- */

/** 開頁時占一個共用的名字（Web Locks），離開頁面時瀏覽器自動放掉；別的分頁用 `openElsewhere` 看得到 */
export function markOpen(name: string): void {
  if (typeof navigator === 'undefined' || !navigator.locks) return;
  /* 回傳不會結束的 Promise：一直占到頁面關掉。瀏覽器不讓用（隱私設定）就算了 */
  void navigator.locks
    .request(name, { mode: 'shared' }, () => new Promise<void>(() => {}))
    .catch(() => undefined);
}

/** 別的分頁是不是也開著（用 `markOpen` 占了同一個名字）；瀏覽器不支援時當作沒有 */
export async function openElsewhere(name: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.locks) return false;
  try {
    const { held = [] } = await navigator.locks.query();
    return held.filter((l) => l.name === name).length > 1;
  } catch {
    return false;
  }
}
