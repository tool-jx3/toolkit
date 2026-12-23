/**
 * 開著的劇本：
 * - useWork：頁面、流程圖、說話者…，可以復原（Ctrl＋Z）。
 * - useDesk：內文（復原由編輯器自己管）、送出過的卡片、目前的頁、主持模式與存檔狀態。
 * 刪掉一頁時內文先留著，復原才拿得回來；存檔時只寫還在的頁。
 */
import { create } from 'zustand';
import {
  announceSave,
  createToolStore,
  hasIndexedDb,
  historyGesture,
  isSavePaused,
  markUnsaved,
  watchSaves,
} from '@/core/storage';
import {
  type Doc,
  type Docs,
  newScenario,
  newWork,
  type Scenario,
  type Sent,
  TOOL_ID,
  type Work,
} from './model';
import { sampleScenario } from './sample';
import {
  keepVersion,
  lastOpened,
  listAll,
  type Meta,
  readScenario,
  rememberOpened,
  tidy,
  VERSION_EVERY,
  writeScenario,
} from './storage';

export const useWork = createToolStore<Work>(`${TOOL_ID}:work`, newWork('新的劇本'), {
  persist: false,
  coalesceMs: 0,
});
export const workGesture = historyGesture(useWork);
export const workNow = (): Work => useWork.getState().data;
export const editWork = useWork.getState().update;

export interface Desk {
  /** null＝還在讀 */
  id: string | null;
  docs: Docs;
  /** 某一頁的內文從編輯器以外的地方改了（取代、匯入）：編輯器要重新讀 */
  stamp: Readonly<Record<string, number>>;
  sent: Sent;
  page: string;
  /** 主持模式 */
  host: boolean;
  savedAt: number | null;
  saveFailed: boolean;
  /** 搜尋的字：內文裡標出來 */
  find: string;
}

export const useDesk = create<Desk>(() => ({
  id: null,
  docs: {},
  stamp: {},
  sent: {},
  page: '',
  host: false,
  savedAt: null,
  saveFailed: false,
  find: '',
}));

export function scenarioNow(): Scenario {
  const { id, docs, sent, page } = useDesk.getState();
  const work = workNow();
  const kept: Record<string, Doc> = {};
  for (const p of work.pages) if (docs[p.id]) kept[p.id] = docs[p.id];
  return { id: id ?? '', work, docs: kept, sent, page };
}

/* ---------- 存檔 ---------- */

const SAVE_MS = 600;
let timer: ReturnType<typeof setTimeout> | null = null;
let versions: number[] = [];
let versionAt = 0;
let queue: Promise<unknown> = Promise.resolve();
let stopWatching = () => {};

const beforeLeave = () => void flush();
const arm = (on: boolean) =>
  on
    ? window.addEventListener('beforeunload', beforeLeave)
    : window.removeEventListener('beforeunload', beforeLeave);

/** 現在就存；離開頁面時交易要在這一輪就開好，所以寫入前不等任何東西 */
export function flush(force = false): Promise<void> {
  if (timer) clearTimeout(timer);
  else if (!force) return Promise.resolve();
  timer = null;
  arm(false);
  const s = scenarioNow();
  if (!s.id || !hasIndexedDb()) {
    useDesk.setState({ saveFailed: true });
    return Promise.resolve();
  }
  if (isSavePaused(TOOL_ID)) {
    markUnsaved(TOOL_ID);
    return Promise.resolve();
  }
  const writing = writeScenario(s, versions).then(
    () => {
      announceSave(TOOL_ID, s.id);
      if (useDesk.getState().id === s.id)
        useDesk.setState({ savedAt: Date.now(), saveFailed: false });
    },
    () => {
      if (useDesk.getState().id === s.id) useDesk.setState({ saveFailed: true });
    },
  );
  queue = Promise.all([queue, writing]);
  if (Date.now() - versionAt > VERSION_EVERY) void snapshot(s);
  return writing;
}

async function snapshot(s: Scenario, at = Date.now()): Promise<void> {
  versionAt = Date.now();
  /* 上次留過之後沒有再改 */
  if ((versions.at(-1) ?? 0) >= at) return;
  try {
    const next = await keepVersion(s, versions, at);
    if (useDesk.getState().id === s.id) versions = next;
  } catch {
    /* 空間不夠時少留一份，目前的內容照常存 */
  }
}

export function touch(): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), SAVE_MS);
  arm(true);
}

let loading = false;
useWork.subscribe((s, before) => {
  if (!loading && s.data !== before.data) touch();
});

export function setDoc(page: string, doc: Doc, fromOutside = false): void {
  useDesk.setState((s) => ({
    docs: { ...s.docs, [page]: doc },
    ...(fromOutside ? { stamp: { ...s.stamp, [page]: (s.stamp[page] ?? 0) + 1 } } : {}),
  }));
  touch();
}

export function setSent(id: string, on: boolean): void {
  useDesk.setState((s) => {
    const { [id]: _, ...rest } = s.sent;
    return { sent: on ? { ...rest, [id]: Date.now() } : rest };
  });
  touch();
}

export function clearSent(ids?: readonly string[]): void {
  useDesk.setState((s) => ({
    sent: ids ? Object.fromEntries(Object.entries(s.sent).filter(([k]) => !ids.includes(k))) : {},
  }));
  touch();
}

/* ---------- 換頁 ---------- */

const trail: { back: string[]; forward: string[] } = { back: [], forward: [] };

export function openPage(id: string, how: 'go' | 'back' | 'forward' = 'go'): void {
  const { page } = useDesk.getState();
  if (id === page || !workNow().pages.some((p) => p.id === id)) return;
  if (how === 'go') {
    trail.back.push(page);
    trail.forward = [];
  }
  useDesk.setState({ page: id });
  touch();
}

/** 回到剛才看的頁（跳過已經刪掉的） */
export function travel(dir: 'back' | 'forward'): void {
  const from = trail[dir];
  const to = trail[dir === 'back' ? 'forward' : 'back'];
  const { pages } = workNow();
  let id = from.pop();
  while (id && !pages.some((p) => p.id === id)) id = from.pop();
  if (!id) return;
  to.push(useDesk.getState().page);
  openPage(id, dir);
}

export function stepPage(dir: -1 | 1): void {
  const { pages } = workNow();
  const i = pages.findIndex((p) => p.id === useDesk.getState().page);
  const next = pages[i + dir];
  if (next) openPage(next.id);
}

/* ---------- 開啟 ---------- */

/** 換成這一份；原本那一份先存好 */
export async function show(s: Scenario, meta?: Pick<Meta, 'versions' | 'updated'>): Promise<void> {
  await flush();
  await queue;
  loading = true;
  versions = meta?.versions ?? [];
  versionAt = meta ? 0 : Date.now();
  trail.back = [];
  trail.forward = [];
  useWork.getState().replace(s.work);
  useWork.temporal.getState().clear();
  loading = false;
  useDesk.setState({
    id: s.id,
    docs: s.docs,
    stamp: {},
    sent: s.sent,
    page: s.page,
    savedAt: null,
    saveFailed: false,
    find: '',
  });
  rememberOpened(s.id);
  stopWatching();
  stopWatching = watchSaves(
    TOOL_ID,
    () => void flush(true),
    () => useDesk.getState().id ?? '',
  );
  /* 打開時的樣子留一份 */
  if (meta) void snapshot(s, meta.updated);
}

export async function openScenario(m: Meta): Promise<boolean> {
  const s = await readScenario(m.id);
  if (!s) return false;
  await show(s, m);
  return true;
}

/** 加一份新的並打開 */
export async function addScenario(s: Scenario): Promise<void> {
  await show(s);
  await flush(true);
}

export const createScenario = (title = '新的劇本'): Promise<void> =>
  addScenario(newScenario(title));

let started = false;
export async function start(): Promise<void> {
  if (started) return;
  started = true;
  window.addEventListener('pagehide', () => void flush());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
  let all: Meta[] = [];
  try {
    all = await listAll();
  } catch {
    /* 讀不到時照樣能寫，畫面上會說存不進去 */
  }
  const alive = all.filter((m) => !m.deleted);
  const last = lastOpened();
  const order = [...alive.filter((m) => m.id === last), ...alive.filter((m) => m.id !== last)];
  for (const m of order) {
    if (await openScenario(m).catch(() => false)) {
      void tidy().catch(() => {});
      return;
    }
  }
  await addScenario(sampleScenario());
}
