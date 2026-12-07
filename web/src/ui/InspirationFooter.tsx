/**
 * 頁尾：只放「靈感來源：<名稱>」連結（CLAUDE.md 第 5 條）。原創工具不給 inspiration 時不顯示；
 * 出處不明、沒有網址時只顯示名稱（不加連結）。
 * 2026-12-07（handout-maker 併進 KIIN 的功能時加的，選填）：可以給好幾個，用頓號分開；給一個時和以前完全相同。
 */
import { Fragment } from 'react';
import type { Inspiration } from '@/registry';
import { cn } from './cn';

function Source({ inspiration }: { inspiration: Inspiration }) {
  return inspiration.url ? (
    <a href={inspiration.url} target="_blank" rel="noopener noreferrer">
      {inspiration.name}
    </a>
  ) : (
    <span>{inspiration.name}</span>
  );
}

export function InspirationFooter({
  inspiration,
  className,
}: {
  inspiration?: Inspiration | readonly Inspiration[] | null;
  className?: string;
}) {
  if (!inspiration) return null;
  const list: readonly Inspiration[] = Array.isArray(inspiration)
    ? inspiration
    : [inspiration as Inspiration];
  if (!list.length) return null;
  return (
    <footer
      className={cn('border-t border-border px-4 py-3 text-center text-xs text-muted', className)}
    >
      靈感來源：
      {list.map((it, i) => (
        <Fragment key={`${it.name}|${it.url ?? ''}`}>
          {i ? '、' : null}
          <Source inspiration={it} />
        </Fragment>
      ))}
    </footer>
  );
}
