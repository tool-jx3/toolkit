// @vitest-environment jsdom
/**
 * InteractiveHtmlDialog、ShareLinkDialog 的 returnFocus（2026-12-09：InteractiveHtmlDialog 也有）：
 * 沒有 trigger、由按鈕打開的受控對話框，傳那顆按鈕時關閉後焦點回到它；不傳時照舊（Radix 不還焦點，落在 body）。
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { UiProvider } from '@/ui';
import {
  InteractiveHtmlDialog,
  type InteractiveHtmlStrings,
  ShareLinkDialog,
  type ShareLinkStrings,
} from '@/ui/InteractiveHtmlDialog';

const html: InteractiveHtmlStrings = {
  title: '互動 HTML',
  lead: '說明',
  note: '備註',
  generating: '產生中…',
  failed: '失敗：',
  code: '程式碼',
  copy: '複製程式碼',
  copied: '已複製',
  size: (b) => `約 ${b}`,
  download: '下載 HTML',
  open: '開新視窗',
  popupBlocked: '被擋下',
  popupBlockedHint: '請允許',
};

const share: ShareLinkStrings = {
  title: '分享連結',
  lead: '說明',
  note: '備註',
  generating: '產生中…',
  tooLong: '太長了',
  link: '連結',
  copy: '複製連結',
  copied: '已複製',
  count: (n, max) => `內容 ${n} 字（上限 ${max} 字）`,
  open: '開啟連結',
};

const build = () => Promise.resolve({ snippet: '<div></div>', standalone: '<!doctype html>' });

function Opener({ kind, pass }: { kind: 'html' | 'share'; pass: boolean }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const returnFocus = pass ? btn.current : undefined;
  return (
    <UiProvider>
      <button type="button" ref={btn} onClick={() => setOpen(true)}>
        打開
      </button>
      {kind === 'html' ? (
        <InteractiveHtmlDialog
          open={open}
          onOpenChange={setOpen}
          strings={html}
          build={build}
          fileName="x.html"
          returnFocus={returnFocus}
        />
      ) : (
        <ShareLinkDialog
          open={open}
          onOpenChange={setOpen}
          strings={share}
          url="https://example.com/#c=abc"
          tooLong={false}
          maxLength={8000}
          returnFocus={returnFocus}
        />
      )}
    </UiProvider>
  );
}

async function closeWithEscape(kind: 'html' | 'share', pass: boolean) {
  const user = userEvent.setup();
  render(<Opener kind={kind} pass={pass} />);
  const btn = screen.getByRole('button', { name: '打開' });
  await user.click(btn);
  expect(await screen.findByRole('dialog')).toBeTruthy();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  return btn;
}

describe('互動 HTML／分享連結對話框的 returnFocus', () => {
  it('InteractiveHtmlDialog：傳了按鈕時關閉後焦點回到它', async () => {
    const btn = await closeWithEscape('html', true);
    expect(document.activeElement).toBe(btn);
  });

  it('InteractiveHtmlDialog：不傳時照舊（落在 body）', async () => {
    await closeWithEscape('html', false);
    expect(document.activeElement).toBe(document.body);
  });

  it('ShareLinkDialog：傳了按鈕時關閉後焦點回到它', async () => {
    const btn = await closeWithEscape('share', true);
    expect(document.activeElement).toBe(btn);
  });
});
