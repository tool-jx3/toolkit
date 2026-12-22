/**
 * 地圖揭露台的修正輪：
 * - 觸控第一指先等一下（touchHold.ts）：兩指縮放時什麼都不塗；
 * - 目前的地圖永遠明確寫著是哪一張（store.ts 的 settleMap）：加入、排序、刪除、復原；
 * - 黑畫面的狀態讀進來時的整理、匯出給玩家的檔名。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { moveMap, openMap, removeMap } from '@/tools/reveal-map/actions';
import { stamp } from '@/tools/reveal-map/exporting';
import { newMap } from '@/tools/reveal-map/model';
import {
  cleanLive,
  currentMap,
  docNow,
  edit,
  liveNow,
  patchLive,
  useDoc,
  viewNow,
} from '@/tools/reveal-map/store';
import { S } from '@/tools/reveal-map/strings';
import { HOLD_MS, holdTouch } from '@/tools/reveal-map/touchHold';
import type { ViewportPointer } from '@/ui/PanZoomViewport';

const at = (x: number, y: number, pointerType = 'touch') =>
  ({ x, y, wx: x, wy: y, pointerType }) as ViewportPointer;

describe('觸控的第一指先等一下', () => {
  let log: string[];
  const start = () => {
    log.push('start');
    return {
      onMove: (p: ViewportPointer) => log.push(`move ${p.x}`),
      onEnd: (_p: ViewportPointer, moved: boolean) => log.push(`end ${moved}`),
      onCancel: (reason?: string) => log.push(`cancel ${reason}`),
    };
  };
  beforeEach(() => {
    log = [];
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn, 16));
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('滑鼠與筆馬上開始', () => {
    holdTouch(at(1, 1, 'mouse'), start);
    holdTouch(at(1, 1, 'pen'), start);
    expect(log).toEqual(['start', 'start']);
  });

  it('時間到之前第二指落下：什麼都沒發生，就算手指已經移動了；之後也不會補上', () => {
    for (const gap of [0, 40, 120, HOLD_MS]) {
      const d = holdTouch(at(0, 0), start);
      d.onMove?.(at(90, 0));
      vi.advanceTimersByTime(gap);
      d.onCancel?.('pinch');
      vi.advanceTimersByTime(1000);
      expect(log, `${gap} ms`).toEqual([]);
    }
  });

  it('過了時間還是一指：從按下的那一點開始、補上走過的路，之後照常；再有第二指就照真的塗了取消', () => {
    const wait: number[] = [];
    const d = holdTouch(at(0, 0), start, { onWait: (p) => wait.push(p.x) });
    d.onMove?.(at(5, 0));
    d.onMove?.(at(9, 0));
    expect(log).toEqual([]);
    expect(wait).toEqual([5, 9]);
    vi.advanceTimersByTime(HOLD_MS + 16);
    expect(log).toEqual(['start', 'move 5', 'move 9']);
    d.onMove?.(at(20, 0));
    d.onCancel?.('pinch');
    expect(log).toEqual(['start', 'move 5', 'move 9', 'move 20', 'cancel pinch']);
  });

  it('很快放開（點一下、很快的一筆）：放開時一次補上，時間到不會再來一次', () => {
    const d = holdTouch(at(0, 0), start);
    d.onMove?.(at(7, 0));
    d.onEnd?.(at(7, 0), true);
    vi.advanceTimersByTime(1000);
    expect(log).toEqual(['start', 'move 7', 'end true']);
  });

  it('等的時候換了地圖：不開始', () => {
    let ok = true;
    const d = holdTouch(at(0, 0), start, { ready: () => ok });
    ok = false;
    vi.advanceTimersByTime(1000);
    d.onMove?.(at(3, 0));
    d.onEnd?.(at(3, 0), true);
    expect(log).toEqual([]);
  });
});

describe('目前的地圖永遠寫著是哪一張', () => {
  const map = (id: string) => newMap({ id: `img${id}`, name: '', width: 100, height: 80 }, id, id);
  const add = (...ids: string[]) =>
    edit((d) => {
      d.maps.push(...ids.map(map));
    });
  const order = () => docNow().maps.map((m) => m.id);
  const undo = () => useDoc.temporal.getState().undo();
  beforeEach(() => {
    edit((d) => {
      d.maps = [];
    });
    useDoc.temporal.getState().clear();
  });

  it('第一次加入就寫入；拖曳排序不會換掉目前的地圖', () => {
    expect(viewNow().map).toBe('');
    add('A', 'B', 'C');
    expect(viewNow().map).toBe('A');
    moveMap(2, 0);
    moveMap(0, 1);
    expect(order()).toEqual(['A', 'C', 'B']);
    moveMap(0, 2);
    expect(order()).toEqual(['C', 'B', 'A']);
    expect(currentMap()?.id).toBe('A');
  });

  it('刪掉目前的：換到後面那張，最後一張換到前面；全部刪完是空的，復原後回到看過的', () => {
    add('A', 'B', 'C');
    openMap('B');
    removeMap('B');
    expect(viewNow().map).toBe('C');
    removeMap('C');
    expect(viewNow().map).toBe('A');
    removeMap('A');
    expect(viewNow().map).toBe('');
    expect(currentMap()).toBeUndefined();
    undo();
    expect(viewNow().map).toBe('A');
  });

  it('復原「加入地圖」：回到上一張看的，不是清單的第一張', () => {
    add('A', 'B');
    openMap('B');
    add('N');
    openMap('N');
    undo();
    expect(order()).toEqual(['A', 'B']);
    expect(viewNow().map).toBe('B');
  });

  it('別的分頁刪了目前的地圖（整份換掉）：補上還在的', () => {
    add('A', 'B');
    openMap('B');
    useDoc.getState().replace({ ...docNow(), maps: [map('Z')] });
    expect(viewNow().map).toBe('Z');
  });
});

describe('黑畫面的狀態、檔名', () => {
  it('看不懂的當成沒有黑、沒有開', () => {
    const none = { black: false, blackOnSwitch: false, shown: '' };
    for (const bad of [null, 3, 'x', {}, { black: 'yes', blackOnSwitch: 1, shown: 9 }])
      expect(cleanLive(bad)).toEqual(none);
    expect(cleanLive({ black: true, blackOnSwitch: true, shown: 'm1', x: 1 })).toEqual({
      black: true,
      blackOnSwitch: true,
      shown: 'm1',
    });
  });

  it('不列入復原', () => {
    const steps = useDoc.temporal.getState().pastStates.length;
    patchLive({ black: true });
    expect(liveNow().black).toBe(true);
    expect(useDoc.temporal.getState().pastStates.length).toBe(steps);
    patchLive({ black: false });
  });

  it('給玩家的 PNG 只寫日期時間；遮罩照舊寫地圖的名字', () => {
    const t = stamp(new Date(2026, 11, 2, 9, 5, 3));
    expect(t).toBe('20261202_090503');
    expect(S.exports.viewFile(t)).toBe('揭露地圖_20261202_090503');
    expect(S.exports.maskFile('密室')).toBe('揭露遮罩_密室');
  });
});
