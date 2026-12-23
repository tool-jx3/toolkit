// @vitest-environment jsdom
/**
 * 同一個工具開兩個分頁（core/storage 的 tabs.ts 與 createToolStore，2026-12-23）：
 * 別的分頁存了不一樣的內容 → 這個分頁暫停自動儲存，不蓋掉那邊的；「改用這個分頁的內容」才寫回去。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  announceSave,
  belongsTo,
  createToolStore,
  dropUnsaved,
  getSaveError,
  hasUnsaved,
  isSavePaused,
  keepThisTab,
  retryFailedSaves,
  watchSaves,
} from '@/core/storage';

interface Doc {
  name: string;
}

let n = 0;
/** 每個測試用自己的工具 id（暫停狀態是整頁共用的） */
function make(otherTabs?: 'pause' | 'own') {
  const toolId = `tabs-test-${n++}`;
  const key = `trpg-toolkit:${toolId}`;
  const store = createToolStore<Doc>(toolId, { name: '' }, { otherTabs });
  const saved = () => JSON.parse(localStorage.getItem(key) ?? 'null')?.state.data.name;
  /** 別的分頁寫了這個內容：localStorage 已經是新的，這個分頁收到 storage 事件 */
  const other = (name: string) => {
    const text = JSON.stringify({ state: { data: { name } }, version: 1 });
    localStorage.setItem(key, text);
    window.dispatchEvent(
      new StorageEvent('storage', { key, newValue: text, storageArea: localStorage }),
    );
  };
  return { toolId, key, store, saved, other };
}
const edit = (t: ReturnType<typeof make>, name: string) => {
  t.store.getState().patch({ name });
  vi.advanceTimersByTime(2000);
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

describe('createToolStore：別的分頁改過', () => {
  it('暫停之後的修改不寫進去，那邊的內容留著；沒有再改就不算有沒存的內容', () => {
    const t = make();
    edit(t, '甲');
    expect(t.saved()).toBe('甲');
    t.other('乙');
    expect(isSavePaused(t.toolId)).toBe(true);
    expect(hasUnsaved(t.toolId)).toBe(false);
    edit(t, '甲二');
    expect(t.saved()).toBe('乙');
    expect(hasUnsaved(t.toolId)).toBe(true);
  });

  it('改用這個分頁的內容：馬上寫回去，之後照常自動儲存', () => {
    const t = make();
    edit(t, '甲');
    t.other('乙');
    edit(t, '甲二');
    keepThisTab(t.toolId);
    vi.advanceTimersByTime(2000);
    expect(isSavePaused(t.toolId)).toBe(false);
    expect(t.saved()).toBe('甲二');
    edit(t, '甲三');
    expect(t.saved()).toBe('甲三');
  });

  it('載入最新的內容：離開時不再問', () => {
    const t = make();
    edit(t, '甲');
    t.other('乙');
    edit(t, '甲二');
    dropUnsaved(t.toolId);
    expect(hasUnsaved(t.toolId)).toBe(false);
  });

  it('那邊存的和這裡一樣（只是開了第二個分頁）：不暫停', () => {
    const t = make();
    edit(t, '甲');
    t.other('甲');
    expect(isSavePaused(t.toolId)).toBe(false);
  });

  it('自己會跟著別的分頁更新的工具（otherTabs: own）不暫停', () => {
    const t = make('own');
    edit(t, '甲');
    t.other('乙');
    expect(isSavePaused(t.toolId)).toBe(false);
  });
});

describe('deferMs：延後寫入', () => {
  const text = (id: string) => localStorage.getItem(`trpg-toolkit:${id}`) ?? '';

  it('連續變更只寫最後一次；flushSave、離開頁面時立刻寫', () => {
    const id = 'defer-a';
    const s = createToolStore<Doc>(id, { name: '' }, { deferMs: 400 });
    const set = vi.spyOn(Storage.prototype, 'setItem');
    s.getState().patch({ name: '一' });
    s.getState().patch({ name: '二' });
    expect(set).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(set).toHaveBeenCalledOnce();
    expect(text(id)).toContain('二');
    s.getState().patch({ name: '三' });
    s.flushSave();
    expect(text(id)).toContain('三');
    s.getState().patch({ name: '四' });
    window.dispatchEvent(new Event('pagehide'));
    expect(text(id)).toContain('四');
    set.mockRestore();
  });

  it('一直有變更時至少每 2 秒寫一次', () => {
    const id = 'defer-b';
    const s = createToolStore<Doc>(id, { name: '' }, { deferMs: 400 });
    for (let i = 0; i <= 10; i++) {
      s.getState().patch({ name: `第 ${i} 次` });
      vi.advanceTimersByTime(200);
    }
    expect(text(id)).toContain('第 10 次');
  });

  it('寫的時候失敗才算失敗；清出空間後 retryFailedSaves 寫進去', () => {
    const id = 'defer-c';
    const s = createToolStore<Doc>(id, { name: '' }, { deferMs: 400 });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    s.getState().patch({ name: '甲' });
    expect(getSaveError(id)).toBeNull();
    vi.advanceTimersByTime(400);
    expect(getSaveError(id)).not.toBeNull();
    /* 失敗後又改：真的寫進去之前，提醒不會先消失 */
    s.getState().patch({ name: '乙' });
    expect(getSaveError(id)).not.toBeNull();
    set.mockRestore();
    retryFailedSaves(id);
    expect(getSaveError(id)).toBeNull();
    expect(text(id)).toContain('乙');
  });

  it('等著寫的時候別的分頁改過：不寫', () => {
    const id = 'defer-d';
    const s = createToolStore<Doc>(id, { name: '' }, { deferMs: 400 });
    s.getState().patch({ name: '這裡' });
    const key = `trpg-toolkit:${id}`;
    const there = JSON.stringify({ state: { data: { name: '那裡' } }, version: 1 });
    localStorage.setItem(key, there);
    window.dispatchEvent(
      new StorageEvent('storage', { key, newValue: there, storageArea: localStorage }),
    );
    vi.advanceTimersByTime(1000);
    expect(text(id)).toBe(there);
    expect(hasUnsaved(id)).toBe(true);
  });
});

describe('IndexedDB 的工具：watchSaves／announceSave', () => {
  class FakeChannel {
    static all: FakeChannel[] = [];
    onmessage: ((e: MessageEvent) => void) | null = null;
    constructor(readonly name: string) {
      FakeChannel.all.push(this);
    }
    postMessage = vi.fn();
    close() {}
  }
  const last = () => FakeChannel.all.at(-1) as FakeChannel;
  const receive = (doc: string) => last().onmessage?.(new MessageEvent('message', { data: doc }));

  beforeEach(() => vi.stubGlobal('BroadcastChannel', FakeChannel));
  afterEach(() => vi.unstubAllGlobals());

  it('同一份作品在別的分頁存過才暫停；停止後取消暫停', () => {
    const keep = vi.fn();
    const stop = watchSaves('idb-a', keep, () => 'map-1');
    receive('map-2');
    expect(isSavePaused('idb-a')).toBe(false);
    receive('map-1');
    expect(isSavePaused('idb-a')).toBe(true);
    keepThisTab('idb-a');
    expect(keep).toHaveBeenCalledOnce();
    receive('map-1');
    stop();
    expect(isSavePaused('idb-a')).toBe(false);
  });

  it('存完告訴別的分頁是哪一份', () => {
    const stop = watchSaves(
      'idb-b',
      () => {},
      () => 'x',
    );
    announceSave('idb-b', 'x');
    expect(last().postMessage).toHaveBeenCalledWith('x');
    stop();
  });
});

it('belongsTo：工具本身與它的其他幾份自動儲存', () => {
  expect(belongsTo('pair-maker', 'pair-maker')).toBe(true);
  expect(belongsTo('pair-maker:draft', 'pair-maker')).toBe(true);
  expect(belongsTo('pair-maker-2', 'pair-maker')).toBe(false);
});
