// @vitest-environment jsdom
/**
 * VTT 棋子產生器：鍵盤連按（方向鍵、縮放鍵、旋轉鍵）看按鍵的時間併成一步復原（2026-12-09）；
 * 滾輪的連續縮放、旋轉看滾輪事件的時間（2026-12-10）。
 * 以前停 0.6 秒（旋轉、滾輪 0.4 秒）才記（計時器）：重畫慢時輸入處理得晚，計時器先跑就一下變成一步。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addTokens,
  docNow,
  historyStep,
  keyRotate,
  nudgeView,
  resetAll,
  stepZoom,
  useDoc,
  wheelRotate,
  wheelZoom,
} from '@/tools/token-maker/store';

const IMG = { id: 'aimg', name: 'a.png', width: 400, height: 400 };
const steps = () => useDoc.temporal.getState().pastStates.length;
const view = () => docNow().tokens[0].view;

beforeEach(() => {
  resetAll();
  useDoc.temporal.getState().clear();
  addTokens([{ image: IMG }]);
  /* 重畫慢：每一下之間計時器都先跑完（改版前＝一下一步） */
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => vi.useRealTimers());

describe('鍵盤連按看按鍵的時間', () => {
  it('按住方向鍵 12 下（每 33 ms 一下、每一下處理 0.7 秒）：一步；0.6 秒的邊界', () => {
    const v0 = view();
    const before = steps();
    for (let i = 0; i < 12; i++) {
      nudgeView(0.01, 0, 1000 + i * 33);
      vi.advanceTimersByTime(700);
    }
    expect(view().x).toBeCloseTo(v0.x + 0.12);
    expect(steps()).toBe(before + 1);
    nudgeView(0, 0.01, 1363 + 600);
    expect(steps()).toBe(before + 1);
    nudgeView(0, 0.01, 1963 + 601);
    expect(steps()).toBe(before + 2);
    historyStep('undo');
    historyStep('undo');
    expect(view()).toEqual(v0);
  });

  it('方向鍵、縮放鍵、旋轉鍵接著按併在一起（同以前）；旋轉鍵的間隔 0.4 秒；中間有滾輪另算一步', () => {
    const v0 = view();
    const before = steps();
    nudgeView(0.01, 0, 1000);
    stepZoom(0.02, 1100);
    keyRotate(1, 1200);
    vi.advanceTimersByTime(700);
    expect(steps()).toBe(before + 1);
    keyRotate(1, 1601);
    expect(steps()).toBe(before + 2);
    wheelZoom(1.1, 0, 0);
    vi.advanceTimersByTime(700);
    nudgeView(0.01, 0, 1650);
    expect(steps()).toBe(before + 4);
    for (let i = 0; i < 4; i++) historyStep('undo');
    expect(view()).toEqual(v0);
  });
});

describe('滾輪的連續縮放、旋轉看滾輪事件的時間（2026-12-10）', () => {
  it('連續 12 下（每 33 ms 一下、每一下處理 0.7 秒）：一步；縮放與 Shift＋滾輪旋轉接著滾也是同一串；0.4 秒的邊界', () => {
    const v0 = view();
    const before = steps();
    for (let i = 0; i < 12; i++) {
      if (i % 2) wheelRotate(5, 1000 + i * 33);
      else wheelZoom(1.05, 0, 0, 1000 + i * 33);
      vi.advanceTimersByTime(700);
    }
    expect(view().zoom).toBeCloseTo(1.05 ** 6);
    expect(view().rotate).toBe(30);
    expect(steps()).toBe(before + 1);
    wheelZoom(1.05, 0, 0, 1363 + 400);
    expect(steps()).toBe(before + 1);
    wheelZoom(1.05, 0, 0, 1763 + 401);
    expect(steps()).toBe(before + 2);
    historyStep('undo');
    historyStep('undo');
    expect(view()).toEqual(v0);
  });

  it('和鍵盤的連按分開算；中間有別的變更、復原另算一步；at 沒給時一下一步；縮放到下限沒有變化的那一下不開始一串', () => {
    const v0 = view();
    const before = steps();
    nudgeView(0.01, 0, 1000);
    wheelZoom(1.1, 0, 0, 1033);
    nudgeView(0.01, 0, 1066);
    expect(steps()).toBe(before + 3);
    /* 還沒停就按復原：退的是這一下的那一串，之後的滾動另算一串 */
    wheelZoom(1.1, 0, 0, 1100);
    historyStep('undo');
    wheelZoom(1.1, 0, 0, 1133);
    expect(steps()).toBe(before + 4);
    /* at 沒給（程式）：一下一步 */
    wheelZoom(1.1, 0, 0);
    wheelRotate(5);
    expect(steps()).toBe(before + 6);
    for (let i = 0; i < 6; i++) historyStep('undo');
    expect(view()).toEqual(v0);
    /* 縮放的下限（10%）：再縮小沒有變化，不開始一串；接著放大是自己一步 */
    for (let i = 0; i < 40; i++) wheelZoom(0.5, 0, 0);
    const low = steps();
    const z = view().zoom;
    wheelZoom(0.5, 0, 0, 5000);
    expect(view().zoom).toBe(z);
    expect(steps()).toBe(low);
    wheelZoom(1.1, 0, 0, 5033);
    expect(steps()).toBe(low + 1);
    historyStep('undo');
    expect(view().zoom).toBe(z);
  });
});
