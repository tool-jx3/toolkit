/**
 * 小標：標題上面的一行小字（分類、步驟、對話框的麵包屑），12 px、600、字距 0.08 em、主色。
 * 繁中不轉大寫（`uppercase` 對中文沒有作用，英文字也照原樣）；對比照 token 測試（主色對面板、底色 ≥ 4.5:1）。
 * 2026-12-13 介面質感第二批新增：先做共用的樣式，這一批只用在元件展示頁（工具逐步採用；分頁的步驟號碼是第四批）。
 *
 * ```tsx
 * <Eyebrow>步驟 1／3</Eyebrow>
 * <h3 className={SECTION_TITLE_CLASS}>選擇範本</h3>
 * <span className={EYEBROW_CLASS}>…</span>   // 不用元件、只要樣式
 * ```
 */
import type { ReactNode } from 'react';
import { cn } from './cn';

/** 小標的樣式（給不能用元件的地方，例如對話框標題上面的麵包屑） */
export const EYEBROW_CLASS = 'm-0 text-xs font-semibold tracking-[0.08em] text-accent';

export interface EyebrowProps {
  children: ReactNode;
  /** 元素（預設 p；放在行內時用 span） */
  as?: 'p' | 'span' | 'div';
  className?: string;
  id?: string;
}

export function Eyebrow({ children, as: Tag = 'p', className, id }: EyebrowProps) {
  return (
    <Tag className={cn(EYEBROW_CLASS, className)} id={id}>
      {children}
    </Tag>
  );
}
