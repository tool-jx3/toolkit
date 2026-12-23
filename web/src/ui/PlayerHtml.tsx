/**
 * 「給玩家的 HTML」共用的按鈕與試玩（2026-12-23，拆彈謎題、收音機調頻、賓果卡）：互動程式是 `mount(root, config)`，
 * 試玩與匯出用同一份（見 `@/core/interactive` 的 mountedHtml）。
 */
import { Code2 } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { InteractiveHtml } from '@/core/interactive';
import { Button } from './Button';
import { InteractiveHtmlDialog, type InteractiveHtmlStrings } from './InteractiveHtmlDialog';

const STRINGS: Omit<InteractiveHtmlStrings, 'note'> = {
  title: '給玩家的 HTML',
  lead: '一個檔案就能用，不用連網。',
  generating: '正在產生…',
  failed: '產生失敗：',
  code: '程式碼',
  copy: '複製程式碼',
  copied: '已複製程式碼',
  size: (b) => `約 ${b}`,
  download: '下載 HTML',
  open: '開新視窗試用',
  popupBlocked: '瀏覽器擋住了新視窗',
  popupBlockedHint: '請允許這個網站開新視窗，或改用下載。',
};

export function PlayerHtmlButton({
  build,
  fileName,
  note,
  disabled,
  testId,
  label,
}: {
  /** 用 useCallback 記住 */
  build: () => Promise<InteractiveHtml>;
  fileName: string;
  note: string;
  disabled?: boolean;
  testId?: string;
  /** 按鈕與對話框的字（預設「玩家的 HTML」；2026-12-24 說話立繪「OBS 用的 HTML」） */
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={trigger}
        variant="primary"
        icon={<Code2 />}
        disabled={disabled}
        onClick={() => setOpen(true)}
        data-testid={testId}
      >
        {label ?? '玩家的 HTML'}
      </Button>
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={{ ...STRINGS, ...(label ? { title: label } : {}), note }}
        build={build}
        fileName={fileName}
        returnFocus={trigger.current}
        data-testid={testId ? `${testId}-dialog` : undefined}
      />
    </>
  );
}

/** 試玩：config 變了（或按「重來」）就重新掛上 */
export function MountedPlay<C>({
  id,
  css,
  mount,
  config,
  again = '重來',
  children,
  testId,
}: {
  /** 元件的 id（CSS 的範圍） */
  id: string;
  css: (selector: string) => string;
  mount: (root: HTMLElement, config: C) => { destroy(): void };
  /** 用 useMemo 記住 */
  config: C;
  again?: string;
  children?: ReactNode;
  testId?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重來
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let handle: { destroy(): void } | null = null;
    /* 打字時不要每個字都重來 */
    const t = setTimeout(() => {
      handle = mount(el, config);
    }, 200);
    return () => {
      clearTimeout(t);
      handle?.destroy();
      el.replaceChildren();
    };
  }, [mount, config, round]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <style>{css(`#${id}`)}</style>
      <div id={id} ref={root} data-testid={testId} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setRound((n) => n + 1)}>{again}</Button>
        {children}
      </div>
    </div>
  );
}
