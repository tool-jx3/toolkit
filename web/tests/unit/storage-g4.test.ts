// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyTemplate,
  createPreviewStore,
  createToolStore,
  getSaveError,
  historyGesture,
  resetToolStore,
  safeStorage,
} from '@/core/storage';

describe('手勢：滑桿放開才記一步復原', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 1, 12, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('coalesceMs: 0＝每個變更各一步：同一個毫秒裡的兩個變更也不合併（電腦快時原本會併成一步）', () => {
    const s = createToolStore('g0', { a: 0, b: 0 }, { coalesceMs: 0 });
    s.getState().patch({ a: 1 });
    s.getState().patch({ b: 1 });
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    s.temporal.getState().undo();
    expect(s.getState().data).toEqual({ a: 1, b: 0 });
    s.temporal.getState().undo();
    expect(s.getState().data).toEqual({ a: 0, b: 0 });
  });

  it('拖曳中的多次變更（間隔再久）都算一步；放開後的下一個變更是新的一步', async () => {
    const s = createToolStore('g1', { size: 10, on: false }, { coalesceMs: 0 });
    const g = historyGesture(s);
    const drag = g.live((v: number) => s.getState().patch({ size: v }));
    drag(11);
    vi.advanceTimersByTime(1000);
    drag(12);
    vi.advanceTimersByTime(1000);
    drag(20);
    expect(s.temporal.getState().pastStates).toHaveLength(0);
    g.commit();
    await Promise.resolve();
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    s.getState().patch({ on: true });
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    s.temporal.getState().undo();
    expect(s.getState().data).toEqual({ size: 20, on: false });
    s.temporal.getState().undo();
    expect(s.getState().data).toEqual({ size: 10, on: false });
  });

  it('鍵盤操作滑桿是「先 commit 再 change」：每按一次仍是一步', async () => {
    const s = createToolStore('g4', { size: 10 }, { coalesceMs: 0 });
    const g = historyGesture(s);
    const change = g.live((v: number) => s.getState().patch({ size: v }));
    for (const v of [11, 12, 13]) {
      g.commit();
      change(v);
      await Promise.resolve();
    }
    expect(s.temporal.getState().pastStates).toHaveLength(3);
  });

  it('沒有變更的手勢不記錄；begin 重複呼叫沒有作用', () => {
    const s = createToolStore('g2', { v: 1 });
    s.beginGesture();
    s.beginGesture();
    expect(s.inGesture()).toBe(true);
    s.endGesture();
    expect(s.inGesture()).toBe(false);
    expect(s.temporal.getState().pastStates).toHaveLength(0);
    /* 改了又改回原值（同一個物件）也不記 */
    s.beginGesture();
    s.endGesture();
    expect(s.temporal.getState().pastStates).toHaveLength(0);
  });

  it('手勢中改了又改回原樣（內容相同、不同的物件）：不記一步（lock-screen 對等驗證 F61）', async () => {
    const s = createToolStore('g5', { text: 'abc', list: [{ a: 1 }], n: 1 }, { coalesceMs: 0 });
    s.getState().patch({ n: 2 });
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    const g = historyGesture(s);
    /* 在文字欄打字，再用瀏覽器原生的復原改回原樣後離開 */
    g.begin();
    s.getState().update((d) => {
      d.text = 'abcd';
      d.list[0].a = 2;
    });
    s.getState().update((d) => {
      d.text = 'abc';
      d.list[0].a = 1;
    });
    g.commit();
    await Promise.resolve();
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    /* 第一次復原就回到 n: 1（不會有一步沒有變化的復原） */
    s.temporal.getState().undo();
    expect(s.getState().data).toEqual({ text: 'abc', list: [{ a: 1 }], n: 1 });
    /* 真的有改的手勢照常記一步 */
    s.temporal.getState().redo();
    g.begin();
    s.getState().update((d) => {
      d.text = 'xyz';
    });
    g.commit();
    await Promise.resolve();
    expect(s.temporal.getState().pastStates).toHaveLength(2);
  });

  it('resetToolStore 回到初始值並清空復原紀錄', () => {
    const s = createToolStore('g3', { v: 1 }, { coalesceMs: 0 });
    s.getState().patch({ v: 2 });
    s.getState().patch({ v: 3 });
    resetToolStore(s);
    expect(s.getState().data).toEqual({ v: 1 });
    expect(s.temporal.getState().pastStates).toHaveLength(0);
  });
});

describe('預覽狀態（不列入復原）', () => {
  beforeEach(() => localStorage.clear());

  it('自動存檔在另一個鍵、復原設定時不受影響', () => {
    const settings = createToolStore('p1', { color: '#fff' }, { coalesceMs: 0 });
    const preview = createPreviewStore('p1', { background: 'checker', hp: 10 });
    settings.getState().patch({ color: '#000' });
    preview.getState().patch({ hp: 3 });
    settings.temporal.getState().undo();
    expect(settings.getState().data.color).toBe('#fff');
    expect(preview.getState().data.hp).toBe(3);
    expect(JSON.parse(localStorage.getItem('trpg-toolkit:p1:preview')!).state.data).toEqual({
      background: 'checker',
      hp: 3,
    });
    /* 重新建立時讀回（新欄位補預設值） */
    const again = createPreviewStore('p1', { background: 'checker', hp: 10, before: false });
    expect(again.getState().data).toEqual({ background: 'checker', hp: 3, before: false });
    again.getState().update((d) => {
      d.before = true;
    });
    expect(again.getState().data.before).toBe(true);
    again.getState().reset();
    expect(again.getState().data).toEqual({ background: 'checker', hp: 10, before: false });
    expect(createPreviewStore('p2', { a: 1 }, { persist: false }).storageKey).toBe(
      'trpg-toolkit:p2:preview',
    );
  });
});

describe('localStorage 讀寫失敗時不丟例外（chat-window F96）', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('寫入被擋（setItem 丟錯）：預覽 store 照常更新、不丟例外，並通知 onPersistError', () => {
    const blocked = new DOMException('blocked', 'QuotaExceededError');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw blocked;
    });
    const errors: unknown[] = [];
    const preview = createPreviewStore(
      'blocked1',
      { tab: 'main', hp: 10 },
      { onPersistError: (e) => errors.push(e) },
    );
    expect(() => preview.getState().patch({ hp: 3 })).not.toThrow();
    expect(() =>
      preview.getState().update((d) => {
        d.tab = 'secret';
      }),
    ).not.toThrow();
    expect(() => preview.getState().reset()).not.toThrow();
    expect(preview.getState().data).toEqual({ tab: 'main', hp: 10 });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toBe(blocked);
    /* 不給 onPersistError 也一樣不丟 */
    const quiet = createPreviewStore('blocked2', { a: 1 });
    expect(() => quiet.getState().patch({ a: 2 })).not.toThrow();
    expect(quiet.getState().data.a).toBe(2);
    /* 設定 store 也照常（既有行為） */
    const settings = createToolStore('blocked3', { v: 1 }, { coalesceMs: 0 });
    expect(() => settings.getState().patch({ v: 2 })).not.toThrow();
    expect(settings.getState().data.v).toBe(2);
  });

  it('getSaveError：寫入失敗時回傳錯誤（非 React 版的 useSaveError），之後寫入成功就清掉', () => {
    const blocked = new DOMException('quota', 'QuotaExceededError');
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw blocked;
    });
    const s = createToolStore('saveerr1', { v: 1 }, { coalesceMs: 0 });
    expect(getSaveError('saveerr1')).toBeNull();
    s.getState().patch({ v: 2 });
    expect(getSaveError('saveerr1')).toBe(blocked);
    expect(getSaveError('另一個工具')).toBeNull();
    spy.mockRestore();
    s.getState().patch({ v: 3 });
    expect(getSaveError('saveerr1')).toBeNull();
  });

  it('讀取被擋（getItem 丟錯）：用初始值開始，之後照常寫入', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const preview = createPreviewStore('blocked4', { bg: 'checker' });
    const settings = createToolStore('blocked4', { size: 5 });
    expect(preview.getState().data).toEqual({ bg: 'checker' });
    expect(settings.getState().data).toEqual({ size: 5 });
    get.mockRestore();
    preview.getState().patch({ bg: 'dark' });
    expect(JSON.parse(localStorage.getItem('trpg-toolkit:blocked4:preview')!).state.data).toEqual({
      bg: 'dark',
    });
  });

  it('safeStorage：自訂儲存位置丟錯時也攔下（removeItem 一樣）', () => {
    const bad = {
      getItem: () => {
        throw new Error('get');
      },
      setItem: () => {
        throw new Error('set');
      },
      removeItem: () => {
        throw new Error('remove');
      },
    };
    const errors: unknown[] = [];
    const s = safeStorage(bad, (e) => errors.push(e));
    expect(s.getItem('x')).toBeNull();
    expect(() => s.setItem('x', '1')).not.toThrow();
    expect(() => s.removeItem('x')).not.toThrow();
    expect(errors).toHaveLength(1);
    const p = createPreviewStore('blocked5', { n: 0 }, { storage: bad });
    expect(() => p.getState().patch({ n: 1 })).not.toThrow();
    expect(p.getState().data.n).toBe(1);
  });
});

describe('套用範本：換掉一部分、保留一部分', () => {
  const current = {
    barCount: 3,
    shape: 'round',
    text: { size: 17, color: '#fff' },
    bars: [
      { name: '理智', critical: false, color1: '#f00', symbol: 'heart' },
      { name: '', critical: true, color1: '#0f0', symbol: 'star' },
    ],
    characters: [{ id: 'a', name: '艾琳' }],
    roomUrl: 'https://ccfolia.com/rooms/abcd',
  };

  it('範本的欄位換掉、keep 的路徑（含 * 萬用字元）保留', () => {
    const next = applyTemplate(
      current,
      {
        barCount: 8,
        shape: 'capsule',
        text: { size: 20 },
        bars: [
          { name: 'X', critical: true, color1: '#111', symbol: 'none' },
          { name: 'Y', critical: false, color1: '#222', symbol: 'none' },
        ],
        characters: [],
      },
      { keep: ['barCount', 'bars.*.name', 'bars.*.critical', 'characters', 'roomUrl'] },
    );
    expect(next.barCount).toBe(3);
    expect(next.shape).toBe('capsule');
    expect(next.text).toEqual({ size: 20, color: '#fff' });
    expect(next.bars).toEqual([
      { name: '理智', critical: false, color1: '#111', symbol: 'none' },
      { name: '', critical: true, color1: '#222', symbol: 'none' },
    ]);
    expect(next.characters).toEqual([{ id: 'a', name: '艾琳' }]);
    expect(next.roomUrl).toBe(current.roomUrl);
    /* 不改動傳入的值 */
    expect(current.shape).toBe('round');
    expect(next.characters).not.toBe(current.characters);
  });

  it('範本陣列比較短時，keep 路徑上缺的項目整項保留', () => {
    const next = applyTemplate(
      current,
      { bars: [{ name: 'X', critical: true, color1: '#111', symbol: 'none' }] },
      { keep: ['bars.*.name'] },
    );
    expect(next.bars).toHaveLength(2);
    expect(next.bars[0]).toEqual({ name: '理智', critical: true, color1: '#111', symbol: 'none' });
    expect(next.bars[1]).toEqual(current.bars[1]);
  });
});

describe('清空復原紀錄後的第一個變更', () => {
  it('取代內容並清空復原紀錄後馬上改：記成一步（不併進清掉的那一步）', () => {
    const s = createToolStore('clear-coalesce', { v: 1 }, { persist: false });
    /* 開頁整理、開專案檔：取代內容再清空復原紀錄 */
    s.getState().replace({ v: 2 });
    s.temporal.getState().clear();
    /* 0.4 秒內接著改 */
    s.getState().update((d) => {
      d.v = 3;
    });
    expect(s.temporal.getState().pastStates.length).toBe(1);
    s.temporal.getState().undo();
    expect(s.getState().data.v).toBe(2);
  });
});

describe('連續的輸入看輸入的時間：repeatStep（2026-12-09）', () => {
  /* 處理的時間（Date.now）一下差 0.7 秒（重畫慢）；按鍵的時間（timeStamp）每 33 ms 一下 */
  let now = 0;
  beforeEach(() => {
    now = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => now);
  });
  const store = (coalesceMs?: number) =>
    createToolStore('repeat', { x: 0, y: 0, name: '' }, { persist: false, coalesceMs });
  const press = (
    s: ReturnType<typeof store>,
    dx: number,
    at: number,
    ms?: number,
    key?: string,
  ) => {
    now += 700;
    s.repeatStep(
      () =>
        s.getState().update((d) => {
          d.x = Math.max(0, d.x + dx);
        }),
      { at, ms, key },
    );
  };
  const undoAll = (s: ReturnType<typeof store>) => {
    let n = 0;
    while (s.temporal.getState().pastStates.length) {
      s.temporal.getState().undo();
      n++;
    }
    return n;
  };

  it('按住 12 下：每一下處理得慢也照按鍵的時間併成一步；coalesceMs 400（處理的時間）與 0 的 store 都一樣', () => {
    for (const cm of [400, 0]) {
      const s = store(cm);
      for (let i = 0; i < 12; i++) press(s, 1, 1000 + i * 33, 400);
      expect(s.getState().data.x).toBe(12);
      expect(undoAll(s)).toBe(1);
      expect(s.getState().data.x).toBe(0);
    }
    /* 改版前的寫法（只靠 coalesceMs 看處理的時間）：12 下 12 步 */
    const old = store(400);
    for (let i = 0; i < 12; i++) {
      now += 700;
      old.getState().update((d) => {
        d.x += 1;
      });
    }
    expect(undoAll(old)).toBe(12);
  });

  it('間隔的邊界：相隔 ms 以內併、超過另一步；ms 不給時用 store 的 coalesceMs', () => {
    const s = store(400);
    press(s, 1, 1000);
    press(s, 1, 1400);
    press(s, 1, 1801);
    expect(undoAll(s)).toBe(2);
    const t = store(0);
    press(t, 1, 1000, 500);
    press(t, 1, 1500, 500);
    press(t, 1, 2001, 500);
    expect(undoAll(t)).toBe(2);
  });

  it('兩串之間停頓是兩步；中間有別的變更（含復原、重做）不併，也不併進前後的變更', () => {
    const s = store(400);
    for (let i = 0; i < 3; i++) press(s, 1, 1000 + i * 33);
    for (let i = 0; i < 4; i++) press(s, 1, 1066 + 550 + i * 33);
    expect(s.getState().data.x).toBe(7);
    s.temporal.getState().undo();
    expect(s.getState().data.x).toBe(3);
    s.temporal.getState().redo();
    /* 中間有別的變更：之後 0.4 秒內的按鍵另算一步；別的變更也不會併進按鍵那一步（處理的時間在 0.4 秒內也一樣） */
    press(s, 1, 5000);
    now += 10;
    s.getState().patch({ name: 'a' });
    now += 10;
    press(s, 1, 5033);
    expect(s.getState().data).toMatchObject({ x: 9, name: 'a' });
    s.temporal.getState().undo();
    expect(s.getState().data).toMatchObject({ x: 8, name: 'a' });
    s.temporal.getState().undo();
    expect(s.getState().data).toMatchObject({ x: 8, name: '' });
    s.temporal.getState().undo();
    expect(s.getState().data.x).toBe(7);
    /* 復原、重做之後再按：新的一串（重做回到同一份內容也不接著併） */
    s.temporal.getState().redo();
    press(s, 1, 5066);
    s.temporal.getState().undo();
    expect(s.getState().data.x).toBe(8);
    s.temporal.getState().redo();
    press(s, 1, 5099);
    s.temporal.getState().undo();
    expect(s.getState().data.x).toBe(9);
  });

  it('沒有變化的那一下不開始一串；key 不同、endRepeat 之後另算一串；手勢中併進手勢', () => {
    const s = store(400);
    s.getState().patch({ name: 'b' });
    /* 夾在 0 沒有移動：不記一步、不開始一串（下一下不會併進 name 那一步） */
    press(s, -1, 1000);
    press(s, 1, 1033);
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    press(s, 1, 1066, undefined, 'other');
    expect(s.temporal.getState().pastStates).toHaveLength(3);
    s.endRepeat();
    press(s, 1, 1099, undefined, 'other');
    expect(s.temporal.getState().pastStates).toHaveLength(4);
    s.beginGesture();
    press(s, 1, 1132);
    press(s, 1, 1165);
    s.getState().patch({ y: 5 });
    s.endGesture();
    expect(s.temporal.getState().pastStates).toHaveLength(5);
    s.temporal.getState().undo();
    expect(s.getState().data).toMatchObject({ x: 3, y: 0 });
  });

  it('at 沒給（滑鼠、按鈕、程式）：直接做，照 coalesceMs 看處理的時間（和沒用 repeatStep 一樣）', () => {
    const s = store(400);
    s.repeatStep(() => s.getState().patch({ x: 1 }), {});
    now += 100;
    s.repeatStep(() => s.getState().patch({ x: 2 }), {});
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    now += 500;
    s.repeatStep(() => s.getState().patch({ x: 3 }), {});
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    /* 按鍵那一串接著沒有 at 的變更：不併進那一串 */
    press(s, 1, 9000);
    s.repeatStep(() => s.getState().patch({ y: 1 }), {});
    press(s, 1, 9033);
    expect(s.temporal.getState().pastStates).toHaveLength(5);
  });

  it('內容一樣、只換了參照的那一下（夾值後的新物件）也不開始一串：下一下自己記一步（2026-12-10）', () => {
    const s = store(400);
    s.getState().patch({ name: 'c' });
    /* patch 一定換參照；內容沒變：不記、不開始一串 */
    s.repeatStep(() => s.getState().patch({ x: 0 }), { at: 1000 });
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    /* 下一下有變化：自己一步（以前被當成接著那一串、暫停記錄，這一下沒有自己的復原） */
    s.repeatStep(() => s.getState().patch({ x: 1 }), { at: 1033 });
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    s.temporal.getState().undo();
    expect(s.getState().data).toMatchObject({ x: 0, name: 'c' });
  });

  it('好幾下合在一起套用（from＝第一下、at＝最後一下）：第一下和上一下比，記下最後一下（2026-12-10）', () => {
    const s = store(400);
    const batch = (from: number, at: number) =>
      s.repeatStep(
        () =>
          s.getState().update((d) => {
            d.x += 1;
          }),
        { from, at },
      );
    /* 主執行緒卡住：第二批的好幾下跨了 0.6 秒，第一下和上一下只隔 33 ms：同一串 */
    batch(1000, 1000);
    batch(1033, 1633);
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    /* 下一批和上一批的最後一下（1633）比：0.4 秒以內同一串、超過另一步 */
    batch(2033, 2100);
    expect(s.temporal.getState().pastStates).toHaveLength(1);
    batch(2501, 2501);
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    /* from 比 at 晚（不合理）時用 at */
    batch(9999, 2900);
    expect(s.temporal.getState().pastStates).toHaveLength(2);
    expect(s.getState().data.x).toBe(5);
  });

  it('呼叫端已經暫停記錄（untracked）時：照樣不記、結束後不會被打開', () => {
    const s = store(0);
    press(s, 1, 1000, 400);
    const t = s.temporal.getState();
    t.pause();
    press(s, 1, 1033, 400);
    expect(s.temporal.getState().isTracking).toBe(false);
    s.temporal.getState().resume();
    expect(undoAll(s)).toBe(1);
    expect(s.getState().data.x).toBe(0);
  });
});
