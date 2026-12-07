// @vitest-environment jsdom
/**
 * LayoutCanvas 的 stickerEdges（線索道具產生器 2026-12-07 加的，選填）：
 * - 不給時沒有四邊的控點（其他工具的行為不變）；
 * - 給了時四邊的中點各一個控點：左右的邊只改寬、上下的邊只改高、對邊不動；phase 同四角（start → move → end）；
 * - 邊太短時改放在外側，上邊（外側是旋轉控點）那時不放。
 */
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LayoutCanvas } from '@/ui/LayoutCanvas';

const sticker = (w: number, h: number) => ({
  id: 's1',
  label: '貼紙：星星',
  placement: { cx: 200, cy: 200, width: w, height: h, rotation: 0 },
});

/** jsdom 沒有版面：畫布 400 × 400 的內容剛好是 400 × 400 px */
function layout(root: HTMLElement) {
  root.getBoundingClientRect = () =>
    ({
      top: 0,
      left: 0,
      right: 400,
      bottom: 400,
      width: 400,
      height: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
}

describe('LayoutCanvas：stickerEdges', () => {
  it('不給時沒有四邊的控點（只有四角與旋轉）', () => {
    render(
      <LayoutCanvas width={400} height={400} stickers={[sticker(100, 60)]} selectedSticker="s1" />,
    );
    expect(document.querySelectorAll('[data-sticker-corner]')).toHaveLength(4);
    expect(document.querySelectorAll('[data-sticker-edge]')).toHaveLength(0);
  });

  it('右邊只改寬、下邊只改高，對邊不動；start → move → end', () => {
    const onChange = vi.fn();
    render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[sticker(100, 60)]}
        selectedSticker="s1"
        onStickerChange={onChange}
        stickerEdges
      />,
    );
    layout(document.querySelector('[data-testid="layout-canvas"]') as HTMLElement);
    expect(document.querySelectorAll('[data-sticker-edge]')).toHaveLength(4);
    const e = document.querySelector('[data-sticker-edge="e"]') as HTMLElement;
    fireEvent.pointerDown(e, { button: 0, pointerId: 1, clientX: 250, clientY: 200 });
    fireEvent.pointerMove(e, { pointerId: 1, clientX: 290, clientY: 240 });
    fireEvent.pointerUp(e, { pointerId: 1, clientX: 290, clientY: 240 });
    const phases = onChange.mock.calls.map((c) => c[2]);
    expect(phases).toEqual(['start', 'move', 'end']);
    const moved = onChange.mock.calls[1][1];
    /* 左邊（x＝150）不動：寬 140、中心 220；高與 y 不變 */
    expect(moved).toMatchObject({ width: 140, height: 60, cx: 220, cy: 200 });
    onChange.mockClear();
    const s = document.querySelector('[data-sticker-edge="s"]') as HTMLElement;
    fireEvent.pointerDown(s, { button: 0, pointerId: 2, clientX: 200, clientY: 230 });
    fireEvent.pointerMove(s, { pointerId: 2, clientX: 230, clientY: 200 });
    /* 上邊（y＝170）不動：高 30、中心 185；寬不變 */
    expect(onChange.mock.calls[1][1]).toMatchObject({ width: 100, height: 30, cx: 200, cy: 185 });
  });

  it('邊太短（細長的貼紙）時，左右的控點放在外側；上邊那時不放', () => {
    render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[sticker(140, 10)]}
        selectedSticker="s1"
        stickerEdges
      />,
    );
    const edges = [...document.querySelectorAll('[data-sticker-edge]')].map((el) => [
      el.getAttribute('data-sticker-edge'),
      el.hasAttribute('data-outside'),
    ]);
    expect(edges).toEqual([
      ['n', false],
      ['e', true],
      ['s', false],
      ['w', true],
    ]);
    const thin = render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[{ ...sticker(10, 10), id: 's2' }]}
        selectedSticker="s2"
        stickerEdges
      />,
    );
    const names = [...thin.container.querySelectorAll('[data-sticker-edge]')].map((el) =>
      el.getAttribute('data-sticker-edge'),
    );
    expect(names).toEqual(['e', 's', 'w']);
  });
});
