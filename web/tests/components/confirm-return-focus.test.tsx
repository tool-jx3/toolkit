// @vitest-environment jsdom
/**
 * 共用確認對話框（useConfirm、useConfirmedReset）的選填 returnFocus（2026-12-09，status-bar 新增）：
 * 給了就關閉後焦點回到它（從選單項目問時傳選單鈕）；不給時照舊回到問的當下有焦點的元素。
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { UiProvider, useConfirm, useConfirmedReset } from '@/ui';

function Asker({ pass, viaReset }: { pass: boolean; viaReset?: boolean }) {
  const confirm = useConfirm();
  const confirmReset = useConfirmedReset();
  const other = useRef<HTMLButtonElement>(null);
  const onReset = vi.fn();
  const ask = () => {
    const extra = pass ? { returnFocus: other.current } : {};
    if (viaReset) void confirmReset(onReset, extra);
    else void confirm({ title: '確定？', ...extra });
  };
  return (
    <>
      <button type="button" ref={other}>
        選單鈕
      </button>
      <button type="button" onClick={ask}>
        問
      </button>
    </>
  );
}

async function askAndCancel(pass: boolean, viaReset = false) {
  const user = userEvent.setup();
  render(
    <UiProvider>
      <Asker pass={pass} viaReset={viaReset} />
    </UiProvider>,
  );
  await user.click(screen.getByRole('button', { name: '問' }));
  expect(await screen.findByRole('alertdialog')).toBeTruthy();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
}

describe('確認對話框的 returnFocus', () => {
  it('給了：關閉後焦點回到指定的元素', async () => {
    await askAndCancel(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '選單鈕' }));
  });

  it('不給：照舊回到問的當下有焦點的元素', async () => {
    await askAndCancel(false);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '問' }));
  });

  it('useConfirmedReset 的第二個參數也可以給', async () => {
    await askAndCancel(true, true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '選單鈕' }));
  });
});
