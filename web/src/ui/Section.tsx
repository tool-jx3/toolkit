/**
 * 可收合的區塊（Radix Collapsible）。設定面板的第二層。
 * persistKey 有給時，展開狀態會記在 localStorage。
 * 標題 14 px、700（`SECTION_TITLE_CLASS`；2026-12-13 介面質感第二批，以前 13 px、600），和欄位標籤（13 px、500）分得出來。
 *
 * 目前的值（`summary`，選填；2026-12-13 介面質感第四批）：**收起來時**標題列右邊顯示一小段目前的值（例：「1280 × 720 px」
 * 「3 個角色」「關閉」），不必展開就知道狀態。展開時不顯示（值就在下面的控制項裡，標題列留給標題與按鈕）。
 * - 標題優先：寬度不夠時先截斷 summary（「…」），標題照舊（只有標題本身放不下時才截斷，和以前一樣）；不換行、標題列不變高。
 * - 全文：summary 是字串或數字時當滑鼠提示（`title`），也可以用 `summaryText` 指定；螢幕閱讀器從按鈕的描述
 *   （`aria-describedby`）念全文——按鈕的名稱照舊是標題（值改變時名稱不跟著變，語音操作、測試用標題就找得到）。
 * - 數字用等寬字（`tabular-nums`）；要徽章的樣子時放 `<SizeBadge>`。
 * 不給時標記與 class 和以前一樣。
 */
import { ChevronRight } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import { type ReactNode, useId, useState } from 'react';
import { cn, SECTION_TITLE_CLASS } from './cn';

export interface SectionProps {
  title: ReactNode;
  children: ReactNode;
  /** 標題右側的按鈕等（不會觸發收合） */
  actions?: ReactNode;
  /** 標題下方的一行說明 */
  description?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 記住展開狀態用的鍵名（同一工具內唯一） */
  persistKey?: string;
  /** 不能收合（一直展開） */
  fixed?: boolean;
  /**
   * 收起來時標題列右邊顯示的目前的值（例：「1280 × 720 px」「3 個角色」「關閉」）。展開時不顯示；
   * 空字串、null、false 也不顯示。字串或數字時也是滑鼠提示的全文。
   */
  summary?: ReactNode;
  /** summary 的全文（滑鼠提示；summary 不是字串、數字時用，例如放了 SizeBadge） */
  summaryText?: string;
  className?: string;
}

function readPersisted(key: string | undefined, fallback: boolean): boolean {
  if (!key) return fallback;
  try {
    const v = localStorage.getItem(`trpg-toolkit:section:${key}`);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
}

export function Section({
  title,
  children,
  actions,
  description,
  defaultOpen = true,
  open,
  onOpenChange,
  persistKey,
  fixed,
  summary,
  summaryText,
  className,
}: SectionProps) {
  const [inner, setInner] = useState(() => readPersisted(persistKey, defaultOpen));
  const isOpen = fixed ? true : (open ?? inner);
  const summaryId = useId();
  const showSummary =
    !isOpen && summary !== undefined && summary !== null && summary !== false && summary !== '';
  const setOpen = (v: boolean) => {
    if (fixed) return;
    setInner(v);
    if (persistKey) {
      try {
        localStorage.setItem(`trpg-toolkit:section:${persistKey}`, v ? '1' : '0');
      } catch {
        /* 無法存就算了 */
      }
    }
    onOpenChange?.(v);
  };
  return (
    <Collapsible.Root
      open={isOpen}
      onOpenChange={setOpen}
      className={cn('rounded-lg border border-border bg-surface', className)}
    >
      <div className="flex items-center gap-2 px-3 py-2">
        {fixed ? (
          <h3 className={cn('m-0 flex-1', SECTION_TITLE_CLASS)}>{title}</h3>
        ) : (
          <Collapsible.Trigger
            className={cn(
              'group -mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-1 py-0.5 text-left hover:text-accent',
              SECTION_TITLE_CLASS,
            )}
            aria-describedby={showSummary ? summaryId : undefined}
          >
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted transition-transform group-data-[state=open]:rotate-90"
            />
            <span className="truncate">{title}</span>
            {showSummary ? (
              /*
               * 標題優先：summary 的寬度從 0 起算、只拿剩下的空間（flex: 1 1 0），放不下時截斷；標題（flex: 0 1 auto）只有自己
               * 放不下時才縮。aria-hidden：全文給按鈕的描述（aria-describedby 指到這裡，隱藏的也會念），名稱照舊是標題
               */
              <span
                id={summaryId}
                aria-hidden
                title={
                  summaryText ??
                  (typeof summary === 'string' || typeof summary === 'number'
                    ? String(summary)
                    : undefined)
                }
                data-section-summary=""
                className="min-w-0 flex-1 truncate text-right text-xs font-normal text-muted tabular-nums"
              >
                {summary}
              </span>
            ) : null}
          </Collapsible.Trigger>
        )}
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
      <Collapsible.Content className="flex flex-col gap-3 px-3 pb-3 data-[state=closed]:hidden">
        {description ? <p className="m-0 -mt-1 text-xs text-muted">{description}</p> : null}
        {children}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
