// @vitest-environment jsdom
/**
 * PanZoomViewport 在 StrictMode 底下（開發伺服器）第一次也要畫：掛上、卸載、再掛上時，
 * 卸載取消了等著的那一格，再掛上時要重新排一格（2026-12-22 做 point-map 時發現畫面空白）。
 */
import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PanZoomViewport } from '@/ui/PanZoomViewport';

const waiting = new Map<number, FrameRequestCallback>();
let last = 0;

beforeEach(() => {
  waiting.clear();
  last = 0;
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
    last += 1;
    waiting.set(last, run);
    return last;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => waiting.delete(id));
});
afterEach(() => vi.unstubAllGlobals());

const world = { x: 0, y: 0, width: 100, height: 50 };

it('StrictMode：第一次掛上之後有一格等著畫', () => {
  render(
    <StrictMode>
      <PanZoomViewport world={world} draw={() => {}} />
    </StrictMode>,
  );
  expect(waiting.size).toBeGreaterThan(0);
});

it('卸載之後沒有留下等著畫的格', () => {
  const { unmount } = render(<PanZoomViewport world={world} draw={() => {}} />);
  act(() => unmount());
  expect(waiting.size).toBe(0);
});
