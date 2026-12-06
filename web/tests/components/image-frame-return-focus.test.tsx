// @vitest-environment jsdom
/**
 * ImageFrameDialog 關閉後的焦點（2026-12 共用層小修）：回到打開它的按鈕（Esc、取消、套用都一樣）；
 * 打開它的元素不在了（例如選單項目）時用 returnFocus 指定。
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ImageFrameDialog, UiProvider } from '@/ui';

const image = () => {
  const c = document.createElement('canvas');
  c.width = 200;
  c.height = 100;
  return c;
};

function Opener({
  returnTo,
  onApply,
  removeOpener,
}: {
  returnTo?: boolean;
  onApply?: () => void;
  removeOpener?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [img] = useState(image);
  const [target, setTarget] = useState<HTMLButtonElement | null>(null);
  return (
    <UiProvider>
      <button type="button" ref={setTarget}>
        其他按鈕
      </button>
      {removeOpener && open ? null : (
        <button type="button" onClick={() => setOpen(true)}>
          調整位置
        </button>
      )}
      <ImageFrameDialog
        open={open}
        onOpenChange={setOpen}
        image={img}
        aspect={1}
        onApply={onApply}
        returnFocus={returnTo ? target : undefined}
      />
    </UiProvider>
  );
}

describe('ImageFrameDialog 的 returnFocus', () => {
  it('Esc 關閉：焦點回到打開它的按鈕', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    const btn = screen.getByRole('button', { name: '調整位置' });
    await user.click(btn);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(btn);
  });

  it('「套用」與「取消」關閉：焦點回到打開它的按鈕', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<Opener onApply={onApply} />);
    const btn = screen.getByRole('button', { name: '調整位置' });
    await user.click(btn);
    await user.click(await screen.findByRole('button', { name: '套用' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(btn);
    await user.click(btn);
    await user.click(await screen.findByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(btn);
  });

  it('returnFocus：指定的元素（打開它的元素已經不在時）', async () => {
    const user = userEvent.setup();
    render(<Opener returnTo removeOpener />);
    await user.click(screen.getByRole('button', { name: '調整位置' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '其他按鈕' }));
  });
});
