/**
 * 元件需要的 Provider（提示、通知、確認對話框，2026-12-13 起還有頁首「匯出」捷徑的登記表）。
 * ToolShell 已經包好；單獨使用元件時才需要自己包。
 */
import { Tooltip } from 'radix-ui';
import type { ReactNode } from 'react';
import { ChoiceProvider, ConfirmProvider } from './Dialog';
import { ExportShortcutProvider } from './exportShortcut';
import { ToastProvider } from './Toast';

export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delayDuration={400} skipDelayDuration={200}>
      <ToastProvider>
        <ConfirmProvider>
          <ChoiceProvider>
            <ExportShortcutProvider>{children}</ExportShortcutProvider>
          </ChoiceProvider>
        </ConfirmProvider>
      </ToastProvider>
    </Tooltip.Provider>
  );
}
