// @vitest-environment jsdom
/**
 * LayoutCanvas 的貼紙工具列（stickerToolbar）夾在舞台裡面（2026-12-09）：
 * - 貼紙不在邊緣時，transform 和改版前逐字相同（外接框下方置中，`translateX(-50%)` 的寫法）；
 * - 貼紙在左、右邊緣時工具列左右推回舞台裡（比舞台寬時對齊左邊）；上下超出時推回來；
 * - 開不開 stickerEdges 兩條路徑都夾。
 * jsdom 沒有版面：用 offsetWidth／offsetHeight 假裝工具列是 120 × 42 px。
 */
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Placement } from '@/core/scene';
import { LayoutCanvas } from '@/ui/LayoutCanvas';

const BAR_W = 120;
const BAR_H = 42;

let restore: (() => void) | null = null;
beforeEach(() => {
  const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  const h = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const isBar = (el: HTMLElement) => el.getAttribute('data-testid') === 'sticker-toolbar';
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return isBar(this) ? BAR_W : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return isBar(this) ? BAR_H : 0;
    },
  });
  restore = () => {
    if (w) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
    if (h) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', h);
  };
});
afterEach(() => {
  restore?.();
  restore = null;
});

function toolbar(placement: Placement, edges = false, size = { width: 400, height: 300 }) {
  const { container, unmount } = render(
    <LayoutCanvas
      width={size.width}
      height={size.height}
      stickers={[{ id: 's1', label: '貼紙', placement }]}
      selectedSticker="s1"
      stickerEdges={edges}
      stickerToolbar={() => <span>工具</span>}
    />,
  );
  const bar = container.querySelector('[data-testid="sticker-toolbar"]') as HTMLElement;
  const t = bar.style.transform;
  unmount();
  return t;
}

/** 改版前的寫法：外接框下方 10 px（放不下時上方 54 px、不小於 0），以中心置中 */
const legacy = (cx: number, top: number) =>
  `translate(${cx}px, ${top}px) scale(1) translateX(-50%)`;

describe('LayoutCanvas：工具列夾在舞台裡面', () => {
  it('不在邊緣：transform 和改版前逐字相同（開不開 stickerEdges）', () => {
    const p = { cx: 200, cy: 120, width: 80, height: 60, rotation: 0 };
    /* 外接框的底 150 → 下方 160 */
    expect(toolbar(p)).toBe(legacy(200, 160));
    /* 四邊的控點：控點的底 157 → 167 */
    expect(toolbar(p, true)).toBe(legacy(200, 167));
    /* 放不下下方時放上方（改版前的規則）：外接框的頂 220 − 54；四邊的控點時是旋轉控點的頂 170 − 54 */
    const low = { cx: 200, cy: 250, width: 80, height: 60, rotation: 0 };
    expect(toolbar(low)).toBe(legacy(200, 166));
    expect(toolbar(low, true)).toBe(legacy(200, 116));
  });

  it('左邊緣：推到 x = 0；右邊緣：推到舞台寬 − 工具列寬', () => {
    const left = { cx: 20, cy: 120, width: 40, height: 40, rotation: 0 };
    expect(toolbar(left)).toBe('translate(0px, 150px) scale(1)');
    expect(toolbar(left, true)).toBe('translate(0px, 157px) scale(1)');
    const right = { cx: 390, cy: 120, width: 40, height: 40, rotation: 0 };
    expect(toolbar(right)).toBe(`translate(${400 - BAR_W}px, 150px) scale(1)`);
    expect(toolbar(right, true)).toBe(`translate(${400 - BAR_W}px, 157px) scale(1)`);
    /* 剛好碰到邊（左緣 0）時不算超出：照舊置中 */
    const touching = { cx: BAR_W / 2, cy: 120, width: 40, height: 40, rotation: 0 };
    expect(toolbar(touching)).toBe(legacy(BAR_W / 2, 150));
  });

  it('上下：大部分在舞台外的貼紙（stickerClamp 允許）時工具列推回舞台裡', () => {
    /* 中心在舞台下方外面：改版前放在外接框上方 54 px（仍在舞台外） */
    const below = { cx: 200, cy: 330, width: 40, height: 20, rotation: 0 };
    expect(toolbar(below)).toBe(legacy(200, 300 - BAR_H));
    /* 沒開 stickerEdges：上下都放不下時照舊放在上方 0（改版前就是這樣） */
    const tallPlain = { cx: 200, cy: 150, width: 60, height: 290, rotation: 0 };
    expect(toolbar(tallPlain)).toBe(legacy(200, 0));
    /* 上面超出：不會小於 0 */
    const above = { cx: 200, cy: -40, width: 40, height: 20, rotation: 0 };
    expect(toolbar(above, true)).toMatch(/^translate\(200px, 0px\)/);
  });

  it('stickerEdges 上下都放不下（高的小物）：推到舞台底、改放在控點範圍的旁邊，不蓋住控點', () => {
    /* 改版前放在下方 312、超出舞台；推到舞台底（258）會蓋住下邊的控點 → 控點範圍（x 163～237）的右邊 10 px */
    const tall = { cx: 200, cy: 150, width: 60, height: 290, rotation: 0 };
    expect(toolbar(tall, true)).toBe(`translate(247px, ${300 - BAR_H}px) scale(1)`);
    /* 右邊放不下：左邊（控點範圍 x 263～337，左邊 263 − 10 − 120 = 133） */
    const right = { cx: 300, cy: 150, width: 60, height: 290, rotation: 0 };
    expect(toolbar(right, true)).toBe(`translate(133px, ${300 - BAR_H}px) scale(1)`);
    /* 兩邊都放不下（小物幾乎和舞台一樣寬）：上下不推，照改版前放在下方（不蓋住控點） */
    const wide = { cx: 200, cy: 150, width: 360, height: 290, rotation: 0 };
    expect(toolbar(wide, true)).toBe(legacy(200, 312));
  });

  it('工具列比舞台寬：對齊左邊', () => {
    const p = { cx: 50, cy: 40, width: 20, height: 20, rotation: 0 };
    expect(toolbar(p, false, { width: 100, height: 300 })).toBe('translate(0px, 60px) scale(1)');
  });
});
