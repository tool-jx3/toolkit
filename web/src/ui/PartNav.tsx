/** 合併的工具（registry 的 `parts`）切換部分的那一列；ToolShell 自動放，工具不用自己放 */
import { openPart } from '@/core/parts';
import type { ToolEntry } from '@/registry';
import { cn } from './cn';

/** 頁首下面切換部分的那一列；工具沒有 `parts` 時不顯示 */
export function PartNav({ tool, current }: { tool: ToolEntry | undefined; current: string }) {
  if (!tool?.parts) return null;
  return (
    <nav
      aria-label={`${tool.name}的功能`}
      /* 多出來的這一列要矮：很多工具照視窗高排版，預覽、清單不要被擠到畫面外 */
      className="-mb-1 mx-auto w-full max-w-[1600px] px-3 pt-1.5 lg:-mb-2.5 lg:px-4"
    >
      <ul className="m-0 inline-flex max-w-full list-none flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-0.5">
        {tool.parts.map((p) => (
          <li key={p.id}>
            <a
              href={`#${p.id}`}
              aria-current={p.id === current ? 'page' : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                openPart(p.id);
              }}
              className={cn(
                'block rounded-md px-3 py-1 text-sm no-underline outline-none focus-visible:ring-2 focus-visible:ring-focus',
                p.id === current
                  ? 'bg-surface font-semibold text-accent shadow-1'
                  : 'text-muted hover:bg-surface-3 hover:text-fg',
              )}
            >
              {p.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
