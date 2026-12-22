// @vitest-environment jsdom
/** 三視錯視立體的手繪格子（DrawPad）：鍵盤畫、擦、左右對稱、換格子大小、黑白對調 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { DrawPad } from '@/tools/three-view/DrawPad';
import { type Drawing, emptyDrawing, readBits } from '@/tools/three-view/drawing';
import { UiProvider } from '@/ui';

let now: Drawing;

function Host() {
  const [d, setD] = useState<Drawing>(emptyDrawing(16));
  now = d;
  return (
    <UiProvider>
      <DrawPad value={d} onChange={setD} />
    </UiProvider>
  );
}

const cells = () => {
  const list: string[] = [];
  readBits(now).forEach((v, i) => {
    if (v) list.push(`${i % now.size},${Math.floor(i / now.size)}`);
  });
  return list;
};

describe('手繪的格子', () => {
  it('方向鍵移動、空白鍵畫；擦掉；念出目前的格子', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('radio', { name: '1' }));
    const pad = screen.getByTestId('draw-pad');
    pad.focus();
    await user.keyboard('{ArrowLeft} ');
    expect(cells()).toEqual(['7,8']);
    expect(screen.getByText('第 9 列第 8 格，有')).toBeInTheDocument();
    await user.keyboard('{ArrowUp}{ArrowUp} ');
    expect(cells()).toEqual(['7,6', '7,8']);
    await user.click(screen.getByRole('radio', { name: '擦掉' }));
    pad.focus();
    await user.keyboard(' ');
    expect(cells()).toEqual(['7,8']);
  });

  it('左右對稱、清空、黑白對調、換格子的大小', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('radio', { name: '1' }));
    await user.click(screen.getByRole('button', { name: '左右對稱' }));
    const pad = screen.getByTestId('draw-pad');
    pad.focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft} ');
    expect(cells()).toEqual(['6,8', '9,8']);
    await user.click(screen.getByRole('radio', { name: '32' }));
    expect(now.size).toBe(32);
    expect(cells()).toHaveLength(8);
    await user.click(screen.getByRole('button', { name: '黑白對調' }));
    expect(cells()).toHaveLength(32 * 32 - 8);
    await user.click(screen.getByRole('button', { name: '清空' }));
    expect(cells()).toEqual([]);
  });
});
