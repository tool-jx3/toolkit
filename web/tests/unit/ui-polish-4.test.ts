// @vitest-environment jsdom
/**
 * 介面質感第四批（2026-12-13）：
 * - 新元件用到的顏色組合的對比（步驟號碼三種狀態、區塊標題的 summary、StatGrid、開頁畫面的「上次的作業」）；
 * - 開頁畫面的狀態（`@/core/storage` 的 createStartScreen）：第一次造訪、有存檔、改了作業、清空之後、回到上次的作業、讀寫失敗。
 * 第一～三批的 token 對比在 tokens.test.ts。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contrastRatio } from '@/core/color';
import { createStartScreen, createToolStore } from '@/core/storage';
import tokensCss from '@/ui/tokens.css?raw';

function block(selector: string): Record<string, string> {
  const start = tokensCss.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = tokensCss.slice(start, tokensCss.indexOf('\n}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const dark = block(':root');
const light = { ...dark, ...block(":root[data-theme='light']") };

/** 半透明的色（rgb(r g b / a)）疊在不透明的底上（#rrggbb） */
function over(top: string, bottom: string): string {
  const m = top.match(/rgb\((\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\)/);
  if (!m) return top;
  const a = Number(m[4]);
  const b = [1, 3, 5].map((i) => Number.parseInt(bottom.slice(i, i + 2), 16));
  const mix = [1, 2, 3].map((i, k) => Math.round(Number(m[i]) * a + b[k] * (1 - a)));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

describe('第四批的顏色組合', () => {
  for (const [name, t] of [
    ['深色', dark],
    ['淺色', light],
  ] as const) {
    it(`${name}：步驟號碼（字 ≥ 4.5、細框 ≥ 3）、summary、StatGrid、上次的作業`, () => {
      /* 號碼圓沒有底：分頁上疊在 bg、surface；Stepper 的卡片是 surface（滑鼠移上去 surface-2），目前的步驟是淡主色疊在 surface */
      const t2: Record<string, string> = {
        ...t,
        'current-card': over(t['accent-soft'], t.surface),
      };
      expect(t2['current-card']).toMatch(/^#[0-9a-f]{6}$/);
      const text: [string, string][] = [
        /* 目前：主色字 */
        ['accent', 'bg'],
        ['accent', 'surface'],
        ['accent', 'current-card'],
        /* 完成：綠勾 */
        ['success', 'surface'],
        ['success', 'surface-2'],
        /* 還沒到：灰字 */
        ['text-muted', 'bg'],
        ['text-muted', 'surface'],
        /* Section 的 summary（區塊底 surface）、StatGrid（surface-2）、上次的作業（surface-2） */
        ['text-muted', 'surface-2'],
        ['text', 'surface-2'],
      ];
      for (const [fg, bg] of text)
        expect(contrastRatio(t2[fg], t2[bg]), `${fg} / ${bg}`).toBeGreaterThanOrEqual(4.5);
      /* 細框：還沒到的灰框在卡片（surface、滑鼠移上去 surface-2）與分頁（bg、surface）上 */
      const rings: [string, string][] = [
        ['accent', 'bg'],
        ['accent', 'surface'],
        ['accent', 'current-card'],
        ['success', 'surface'],
        ['success', 'surface-2'],
        ['border-strong', 'bg'],
        ['border-strong', 'surface'],
        ['border-strong', 'surface-2'],
      ];
      for (const [fg, bg] of rings)
        expect(contrastRatio(t2[fg], t2[bg]), `${fg} / ${bg}`).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('createStartScreen', () => {
  let n = 0;
  const fresh = () => {
    n += 1;
    const id = `start-test-${n}`;
    const store = createToolStore(id, { a: 1, list: [] as number[] });
    return { id, store, key: `trpg-toolkit:start:${id}` };
  };
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('第一次造訪（沒有自動儲存、沒有紀錄）時開著；第一次用到才讀，還沒寫任何東西', () => {
    const { store, key } = fresh();
    const s = createStartScreen(store);
    expect(s.storageKey).toBe(key);
    expect(s.get()).toEqual({ open: true, previous: null });
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('有自動儲存（改版前就在用、沒有紀錄）時不開', () => {
    const { id, store } = fresh();
    localStorage.setItem(`trpg-toolkit:${id}`, '{"state":{"data":{"a":2}},"version":1}');
    expect(createStartScreen(store).get().open).toBe(false);
  });

  it('作業的內容變了就關掉並記住；之後重新建立（重新整理）也不開', () => {
    const { store, key } = fresh();
    const s = createStartScreen(store);
    expect(s.get().open).toBe(true);
    store.getState().update((d) => {
      d.a = 5;
    });
    expect(s.get()).toEqual({ open: false, previous: null });
    expect(localStorage.getItem(key)).toBe('{"started":true}');
    expect(createStartScreen(store).get().open).toBe(false);
  });

  it('start()：關掉並記住（沒有改作業也一樣）', () => {
    const { store, key } = fresh();
    const s = createStartScreen(store);
    s.start();
    expect(s.get().open).toBe(false);
    expect(localStorage.getItem(key)).toBe('{"started":true}');
  });

  it('newWork：記下清空前的作業、清空不算開始、打開；重新整理也是開著、有上次的作業；resume 換回來並關掉', () => {
    const { store, key } = fresh();
    const s = createStartScreen(store);
    store.getState().update((d) => {
      d.a = 7;
      d.list.push(1);
    });
    expect(s.get().open).toBe(false);
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    s.newWork(() => store.getState().reset());
    expect(store.getState().data).toEqual({ a: 1, list: [] });
    expect(s.get()).toEqual({
      open: true,
      previous: { savedAt: 1_700_000_000_000, data: { a: 7, list: [1] } },
    });
    expect(JSON.parse(localStorage.getItem(key) as string)).toEqual({
      started: false,
      previous: { savedAt: 1_700_000_000_000, data: { a: 7, list: [1] } },
    });
    /* 重新整理 */
    const again = createStartScreen(store);
    expect(again.get().open).toBe(true);
    expect(again.get().previous?.data).toEqual({ a: 7, list: [1] });
    again.resume();
    expect(store.getState().data).toEqual({ a: 7, list: [1] });
    expect(again.get()).toEqual({ open: false, previous: null });
    expect(localStorage.getItem(key)).toBe('{"started":true}');
  });

  it('newWork：還沒開始又清空時留著原本的上次的作業；清空前後一樣時沒有上次的作業', () => {
    const { store } = fresh();
    const s = createStartScreen(store);
    s.start();
    /* 本來就是新的：沒有上次的作業 */
    s.newWork(() => store.getState().reset());
    expect(s.get()).toEqual({ open: true, previous: null });
    s.start();
    store.getState().update((d) => {
      d.a = 3;
    });
    s.newWork(() => store.getState().reset());
    expect(s.get().previous?.data).toEqual({ a: 3, list: [] });
    s.newWork(() => store.getState().reset());
    expect(s.get().previous?.data).toEqual({ a: 3, list: [] });
  });

  it('紀錄壞掉時當成沒有；localStorage 寫不進去時照常運作（沒有上次的作業）', () => {
    const { store, key } = fresh();
    localStorage.setItem(key, 'not json');
    const s = createStartScreen(store);
    expect(s.get().open).toBe(true);
    s.start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    store.getState().replace({ a: 9, list: [] });
    s.newWork(() => store.getState().reset());
    expect(s.get()).toEqual({ open: true, previous: null });
  });

  it('use()：訂閱，狀態變了 React 會重畫（同一個物件、變了才換）', () => {
    const { store } = fresh();
    const s = createStartScreen(store);
    const a = s.get();
    expect(s.get()).toBe(a);
    s.start();
    expect(s.get()).not.toBe(a);
  });
});
