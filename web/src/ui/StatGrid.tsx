/**
 * 摘要小格（2026-12-13 介面質感第四批）：一排小格，每格上面是標籤、下面是數字（等寬，值變了不會左右跳）、可以接單位。
 * 從 world-map 檢查欄的「國・地域／據點・素材」統計做成共用的，樣子和它一樣：淡底（`--surface-2`）、圓角、置中、
 * 標籤 12 px 灰字、數字 600。標記是 `<dl>`（標籤 `<dt>`、值 `<dd>`），螢幕閱讀器念成「標籤：值」。
 *
 * ```tsx
 * <StatGrid items={[{ label: '國・地域', value: 3, testId: 'region-count' }, { label: '總長', value: 8.2, unit: '秒' }]} />
 * ```
 */
import type { ReactNode } from 'react';
import { cn } from './cn';

export interface StatItem {
  label: ReactNode;
  value: ReactNode;
  /** 接在數字後面的單位（小字、灰色） */
  unit?: ReactNode;
  /** React 的 key（label 不是字串時給） */
  key?: string;
  /** 數字那一格的 data-testid */
  testId?: string;
}

/** 一排幾格（Tailwind 要寫完整的 class 才掃得到） */
const COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
} as const;

export interface StatGridProps {
  items: readonly StatItem[];
  /** 一排幾格（預設 2） */
  columns?: keyof typeof COLUMNS;
  'aria-label'?: string;
  className?: string;
  /** 整組（`<dl>`）的 data-testid（2026-12-14 第六批：room-zip 首頁的 `room-stats`） */
  testId?: string;
}

export function StatGrid({ items, columns = 2, className, testId, ...rest }: StatGridProps) {
  return (
    <dl
      aria-label={rest['aria-label']}
      className={cn('m-0 grid gap-1.5 text-center', COLUMNS[columns], className)}
      data-testid={testId}
    >
      {items.map((it, i) => (
        <div
          key={it.key ?? (typeof it.label === 'string' ? it.label : i)}
          className="min-w-0 rounded-md bg-surface-2 px-2 py-1"
        >
          <dt className="text-xs text-muted">{it.label}</dt>
          <dd className="m-0 font-semibold tabular-nums" data-testid={it.testId}>
            {it.value}
            {it.unit !== undefined ? (
              <span className="ml-0.5 text-xs font-normal text-muted">{it.unit}</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
