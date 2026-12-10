/**
 * `<summary>` 上的空白鍵：自己開合（並標成已處理），推進一回合的空白鍵快捷鍵才不會搶走它
 * （共用的快捷鍵只把 button、a 等的空白鍵留給元素本身，`summary` 不在其中）。
 */
import type { KeyboardEvent } from 'react';

export const summaryKeys = {
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== ' ' || e.repeat) return;
    e.preventDefault();
    const details = e.currentTarget.parentElement;
    if (details instanceof HTMLDetailsElement) details.open = !details.open;
  },
  /* 原生的開合在放開空白鍵時發生：已經自己開合過了，不要再開合一次 */
  onKeyUp: (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === ' ') e.preventDefault();
  },
};
