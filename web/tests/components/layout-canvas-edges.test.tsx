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
    const sp = onChange.mock.calls[1][1];
    expect(sp.width).toBe(100);
    expect(sp.height).toBeCloseTo(30, 9);
    expect(sp.cy).toBeCloseTo(185, 9);
    expect(sp.cx).toBe(200);
  });

  it('外側的控點：按下之後從按下的地方起算，拖 30 px 寬就多 30（驗證後修正：以前一按就跳約 12.6 px）', () => {
    const onChange = vi.fn();
    render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[sticker(140, 10)]}
        selectedSticker="s1"
        onStickerChange={onChange}
        stickerEdges
      />,
    );
    layout(document.querySelector('[data-testid="layout-canvas"]') as HTMLElement);
    const e = document.querySelector('[data-sticker-edge="e"]') as HTMLElement;
    expect(e.hasAttribute('data-outside')).toBe(true);
    /* 外側的控點在右邊外面 12.6 px（0.9 個 14 px 的控點）：在那裡按下 */
    const x0 = 270 + 12.6;
    fireEvent.pointerDown(e, { button: 0, pointerId: 1, clientX: x0, clientY: 200 });
    fireEvent.pointerMove(e, { pointerId: 1, clientX: x0 + 1, clientY: 200 });
    expect(onChange.mock.calls[1][1].width).toBeCloseTo(141, 5);
    fireEvent.pointerMove(e, { pointerId: 1, clientX: x0 + 30, clientY: 200 });
    expect(onChange.mock.calls[2][1].width).toBeCloseTo(170, 5);
    expect(onChange.mock.calls[2][1].cx - 85).toBeCloseTo(130, 5);
  });

  it('工具列放在所有控點的外面（細長的貼紙轉 90° 時，外側的邊控點在下方，工具列不蓋住它）', () => {
    const tall = {
      ...sticker(140, 10),
      placement: { cx: 200, cy: 150, width: 140, height: 10, rotation: 90 },
    };
    const { container } = render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[tall]}
        selectedSticker="s1"
        stickerEdges
        stickerToolbar={() => <span>工具</span>}
      />,
    );
    const bar = container.querySelector('[data-testid="sticker-toolbar"]') as HTMLElement;
    const top = Number(/translate\([^,]+,\s*([-\d.]+)px\)/.exec(bar.style.transform)?.[1]);
    /* 轉 90° 時右邊（外側的控點）在下方：外接框的底 220，控點的中心離邊 0.9 × 14、厚 0.7 × 14 → 到 237.5，工具列再往下 10 */
    expect(top).toBeCloseTo(247.5, 5);
    /* 沒開 stickerEdges 時照舊：外接框的底 ＋ 10 */
    const plain = render(
      <LayoutCanvas
        width={400}
        height={400}
        stickers={[{ ...tall, id: 's2' }]}
        selectedSticker="s2"
        stickerToolbar={() => <span>工具</span>}
      />,
    );
    const bar2 = plain.container.querySelector('[data-testid="sticker-toolbar"]') as HTMLElement;
    expect(Number(/translate\([^,]+,\s*([-\d.]+)px\)/.exec(bar2.style.transform)?.[1])).toBeCloseTo(
      230,
      5,
    );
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
