// @vitest-environment jsdom
/**
 * ToolShell 的「說明」對話框（2026-12 共用層小修）：關閉後焦點回到「說明」鈕（Esc、關閉鈕、底部的「關閉」都一樣）。
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ToolShell } from '@/ui';

describe('ToolShell 的說明對話框', () => {
  it('關閉後焦點回到「說明」鈕', async () => {
    const user = userEvent.setup();
    render(
      <ToolShell toolId="demo" title="示範" usage={<p>用法</p>} settings={null} preview={null} />,
    );
    const help = screen.getByRole('button', { name: '說明' });
    for (const close of ['esc', 'x', 'footer'] as const) {
      await user.click(help);
      const dialog = await screen.findByRole('dialog', { name: '示範：使用方式' });
      if (close === 'esc') await user.keyboard('{Escape}');
      else if (close === 'x')
        await user.click(dialog.querySelector('button[aria-label="關閉"]') as HTMLElement);
      else await user.click(screen.getAllByRole('button', { name: '關閉' }).at(-1) as HTMLElement);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(document.activeElement).toBe(help);
    }
  });

  it('「快捷鍵」對話框：關閉後焦點回到「快捷鍵」鈕；按 ? 打開時回到原本有焦點的元素（裁定 D7）', async () => {
    const user = userEvent.setup();
    render(
      <ToolShell
        toolId="demo"
        title="示範"
        shortcuts={[{ keys: 'g', label: '示範的快捷鍵', handler: () => {} }]}
        settings={<button type="button">設定裡的按鈕</button>}
        preview={null}
      />,
    );
    const keysBtn = screen.getByRole('button', { name: '快捷鍵（?）' });
    await user.click(keysBtn);
    expect(await screen.findByRole('dialog', { name: '快捷鍵' })).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(keysBtn);
    /* 按 ?：回到原本有焦點的按鈕 */
    const other = screen.getByRole('button', { name: '設定裡的按鈕' });
    other.focus();
    await user.keyboard('?');
    expect(await screen.findByRole('dialog', { name: '快捷鍵' })).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(other);
  });
});
