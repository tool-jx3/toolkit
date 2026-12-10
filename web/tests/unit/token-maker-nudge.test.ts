// @vitest-environment jsdom
/**
 * VTT 棋子產生器：鍵盤連按（方向鍵、縮放鍵、旋轉鍵）看按鍵的時間併成一步復原（2026-12-09）。
 * 以前停 0.6 秒（旋轉 0.4 秒）才記（計時器）：重畫慢時按鍵處理得晚，計時器先跑就一下變成一步。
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
