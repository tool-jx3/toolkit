/**
 * 等寬的小徽章：尺寸、座標、倍率這類要對齊的數字（例：「1280 × 720 px」「x 12, y 40」）。
 * 數字用等寬字（font-mono＋tabular-nums），值變了不會左右跳；淡底、細框、灰字（對比照 token 測試，≥ 4.5:1）。
 * 2026-12-13 介面質感第一批新增：先做共用的樣式，工具逐步採用（這一批沒有工具改用）。
 *
 * ```tsx
 * <SizeBadge width={1280} height={720} unit="px" />   // 1280 × 720 px
 * <SizeBadge>×2.5</SizeBadge>                         // 任意內容
 * <span className={SIZE_BADGE_CLASS}>…</span>         // 不用元件、只要樣式
 * ```
 */
import type { ReactNode } from 'react';
import { cn } from './cn';

/** 徽章的樣式（給不能用元件的地方，例如工具自己畫的標籤） */
export const SIZE_BADGE_CLASS =
  'inline-flex shrink-0 items-center whitespace-nowrap rounded-sm border border-border bg-surface-2 px-1.5 font-mono text-xs leading-5 text-muted tabular-nums';

export interface SizeBadgeProps {
  /** 寬：和 height 一起給時顯示「寬 × 高」 */
  width?: number;
  /** 高 */
  height?: number;
  /** 單位（接在後面，例如 px、mm、格） */
  unit?: string;
  /** 自訂內容（給了就不看 width／height） */
  children?: ReactNode;
  className?: string;
  /** 滑鼠提示 */
  title?: string;
  'data-testid'?: string;
}

export function SizeBadge({
  width,
  height,
  unit,
  children,
  className,
  title,
  ...rest
}: SizeBadgeProps) {
  const text =
    children ??
    (width !== undefined && height !== undefined
      ? `${width} × ${height}${unit ? ` ${unit}` : ''}`
      : null);
  return (
    <span
      className={cn(SIZE_BADGE_CLASS, className)}
      title={title}
      data-testid={rest['data-testid']}
    >
      {text}
    </span>
  );
}
