// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkProjectVersion,
  createToolStore,
  getSaveTime,
  PROJECT_NEWER_MESSAGE,
  ProjectFileError,
  ProjectNewerError,
  parseProject,
  parseProjectBytes,
  serializeProject,
  serializeProjectZip,
} from '@/core/storage';

describe('createToolStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 1, 12, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('自動存到 localStorage，重新建立時讀回來', () => {
    const a = createToolStore('t1', { fps: 30, name: '艾琳' });
    a.getState().update((d) => {
      d.fps = 12;
    });
    expect(JSON.parse(localStorage.getItem('trpg-toolkit:t1')!).state.data.fps).toBe(12);
    expect(getSaveTime('t1')).toBe(Date.now());
    const b = createToolStore('t1', { fps: 30, name: '艾琳', extra: true });
    expect(b.getState().data).toEqual({ fps: 12, name: '艾琳', extra: true });
  });

  it('修改函式順便傳回值：值不算數、修改照樣生效；傳回一份新的物件時整份換掉', () => {
    const s = createToolStore('t-return', { list: [1, 2], n: 0 });
    s.getState().update((d) => d.list.push(3));
    expect(s.getState().data).toEqual({ list: [1, 2, 3], n: 0 });
    s.getState().update((d) => d.list.reverse());
    expect(s.getState().data).toEqual({ list: [3, 2, 1], n: 0 });
    s.getState().update((d) => d.list.length);
    expect(s.getState().data).toEqual({ list: [3, 2, 1], n: 0 });
    s.getState().update((d) => Object.assign(d, { n: 5 }));
    expect(s.getState().data).toEqual({ list: [3, 2, 1], n: 5 });
    s.getState().update(() => ({ list: [], n: 9 }));
    expect(s.getState().data).toEqual({ list: [], n: 9 });
  });

  it('復原、重做之後馬上再改：算新的一步，復原得回來', () => {
    const s = createToolStore('t-undo-edit', { v: 0 });
    const t = () => s.temporal.getState();
    s.getState().patch({ v: 1 });
    vi.advanceTimersByTime(100);
    t().undo();
    vi.advanceTimersByTime(100);
    s.getState().patch({ v: 2 });
    expect(t().futureStates).toHaveLength(0);
    t().undo();
    expect(s.getState().data.v).toBe(0);
    t().redo();
    expect(s.getState().data.v).toBe(2);
    vi.advanceTimersByTime(100);
    s.getState().patch({ v: 3 });
    t().undo();
    expect(s.getState().data.v).toBe(2);
  });

  it('復原／重做；連續快速變更合併成一步', () => {
    const s = createToolStore('t2', { v: 0 });
    s.getState().patch({ v: 1 });
    vi.advanceTimersByTime(100);
    s.getState().patch({ v: 2 });
    vi.advanceTimersByTime(100);
    s.getState().patch({ v: 3 });
    vi.advanceTimersByTime(1000);
    s.getState().patch({ v: 10 });
    expect(s.temporal.getState().pastStates.length).toBe(2);
    s.temporal.getState().undo();
    expect(s.getState().data.v).toBe(3);
    s.temporal.getState().undo();
    expect(s.getState().data.v).toBe(0);
    s.temporal.getState().redo();
    expect(s.getState().data.v).toBe(3);
    /* 復原的結果也會存檔 */
    expect(JSON.parse(localStorage.getItem('trpg-toolkit:t2')!).state.data.v).toBe(3);
  });

  it('沒有變化的 update 不記錄歷史；reset 回到初始值', () => {
    const s = createToolStore('t3', { v: 1 });
    s.getState().update(() => {});
    expect(s.temporal.getState().pastStates.length).toBe(0);
    s.getState().patch({ v: 5 });
    s.getState().reset();
    expect(s.getState().data.v).toBe(1);
  });

  it('版本升級時呼叫 migrate', () => {
    localStorage.setItem(
      'trpg-toolkit:t4',
      JSON.stringify({ state: { data: { size: 3 } }, version: 1 }),
    );
    const s = createToolStore(
      't4',
      { width: 1 },
      { version: 2, migrate: (old) => ({ width: (old as { size: number }).size * 10 }) },
    );
    expect(s.getState().data.width).toBe(30);
  });
});

describe('專案檔', () => {
  it('存成 JSON 再讀回來', () => {
    const text = serializeProject('demo', 2, { a: 1 }, new Date('2026-10-01T00:00:00Z'));
    const p = parseProject<{ a: number }>(text, 'demo');
    expect(p).toMatchObject({
      tool: 'demo',
      version: 2,
      savedAt: '2026-10-01T00:00:00.000Z',
      data: { a: 1 },
    });
  });

  it('格式錯誤或其他工具的檔案給清楚的訊息', () => {
    expect(() => parseProject('不是 JSON', 'demo')).toThrow(ProjectFileError);
    expect(() => parseProject('{"x":1}', 'demo')).toThrow(/不是 TRPG Toolkit/);
    expect(() => parseProject(serializeProject('other', 1, {}), 'demo')).toThrow(
      /其他工具（other）/,
    );
  });
  it('maxVersion：版本比它新的檔案丟出 ProjectNewerError（共用的說明）；同版、舊版照讀；不給時不檢查（2026-12）', () => {
    const v3 = serializeProject('demo', 3, { a: 1 });
    let err: unknown;
    try {
      parseProject(v3, 'demo', { maxVersion: 2 });
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(ProjectNewerError);
    expect(err).toBeInstanceOf(ProjectFileError);
    expect((err as ProjectNewerError).message).toBe(PROJECT_NEWER_MESSAGE);
    expect(PROJECT_NEWER_MESSAGE).toBe(
      '這是較新版本的網站存的專案檔，請重新整理頁面或用最新版開啟。',
    );
    expect(err).toMatchObject({ version: 3, maxVersion: 2 });
    expect(parseProject(v3, 'demo', { maxVersion: 3 }).version).toBe(3);
    expect(parseProject(serializeProject('demo', 1, {}), 'demo', { maxVersion: 3 }).version).toBe(
      1,
    );
    /* 不給、null：照舊不檢查 */
    expect(parseProject(v3, 'demo').version).toBe(3);
    expect(parseProject(v3, 'demo', { maxVersion: null }).version).toBe(3);
    /* 工具自己的說明 */
    expect(() => parseProject(v3, 'demo', { maxVersion: 1, newerMessage: '新的！' })).toThrow(
      '新的！',
    );
    /* 版本寫壞（不是數字）當成 1，照讀 */
    const bad = JSON.stringify({
      format: 'trpg-toolkit-project',
      tool: 'demo',
      version: 'x',
      data: {},
    });
    expect(parseProject(bad, 'demo', { maxVersion: 1 }).version).toBe(1);
    /* 別的工具的檔案仍是原本的錯誤（不是較新版本） */
    expect(() => parseProject(serializeProject('other', 9, {}), 'demo', { maxVersion: 1 })).toThrow(
      /其他工具（other）/,
    );
    /* 較新版本先擋（資料缺了也一樣說明較新版本） */
    const noData = JSON.stringify({ format: 'trpg-toolkit-project', tool: 'demo', version: 5 });
    expect(() => parseProject(noData, 'demo', { maxVersion: 4 })).toThrow(ProjectNewerError);
  });

  it('parseProjectBytes 的 maxVersion：JSON 與 ZIP 一樣', () => {
    const json = new TextEncoder().encode(serializeProject('demo', 4, { a: 1 }));
    const zip = serializeProjectZip('demo', 4, { a: 1 }, [{ name: 'x.txt', data: 'hi' }]);
    for (const bytes of [json, zip]) {
      expect(() => parseProjectBytes(bytes, 'demo', { maxVersion: 3 })).toThrow(ProjectNewerError);
      expect(parseProjectBytes(bytes, 'demo', { maxVersion: 4 }).data).toEqual({ a: 1 });
      expect(parseProjectBytes(bytes, 'demo').version).toBe(4);
    }
  });

  it('checkProjectVersion', () => {
    expect(() => checkProjectVersion(2, 2)).not.toThrow();
    expect(() => checkProjectVersion(3, null)).not.toThrow();
    expect(() => checkProjectVersion(3, undefined)).not.toThrow();
    expect(() => checkProjectVersion(3, 2)).toThrow(PROJECT_NEWER_MESSAGE);
    expect(() => checkProjectVersion(3, 2, '自己的說明')).toThrow('自己的說明');
  });
});
