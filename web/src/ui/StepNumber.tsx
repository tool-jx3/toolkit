/**
 * 步驟號碼：細圓框裡的號碼（2026-12-13 介面質感第四批）。`Tabs` 的 `steps` 與 `Stepper` 共用同一組樣子：
 * - **目前**（current）：主色字、主色細框、粗體——第二批「小標」的層次，不是實心主色（實心只留給主要按鈕）；
 * - **完成**（done）：綠色的勾、綠色細框（不再是實心綠：目前的步驟不是實心時，實心的完成步驟會比目前的還搶眼）；
 * - **還沒到**（todo）：灰字（`--text-muted`）、輸入框邊框色（`--border-strong`）的細框。
 * 三種靠「顏色＋形狀（勾）」分得出來；字與勾的對比照 token 測試（`tests/unit/ui-polish-4.test.ts`）。
 * 號碼本身 `aria-hidden`：分頁、步驟的順序已經在清單的位置裡（螢幕閱讀器會念「第幾個，共幾個」）。
 */
import { Check } from 'lucide-react';
import { cn } from './cn';

export type StepState = 'current' | 'done' | 'todo';

/** 三種狀態的框與字（給工具自己畫的步驟號碼用） */
export const STEP_NUMBER_STATE: Record<StepState, string> = {
  current: 'border-accent font-bold text-accent',
  done: 'border-success text-success',
  todo: 'border-border-strong text-muted',
};

/** 圓框本身（不含狀態的顏色）：sm＝20 px（分頁）、md＝24 px（Stepper） */
export const STEP_NUMBER_CLASS = {
  sm: 'inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-xs leading-none tabular-nums [&_svg]:size-3',
  md: 'inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs leading-none tabular-nums [&_svg]:size-3.5',
} as const;

export interface StepNumberProps {
  /** 號碼（1 起算） */
  n: number;
  state: StepState;
  /** sm：20 px（分頁）；md：24 px（Stepper） */
  size?: 'sm' | 'md';
  className?: string;
}

export function StepNumber({ n, state, size = 'sm', className }: StepNumberProps) {
  return (
    <span
      aria-hidden
      data-step-state={state}
      className={cn(STEP_NUMBER_CLASS[size], STEP_NUMBER_STATE[state], className)}
    >
      {state === 'done' ? <Check strokeWidth={3} /> : n}
    </span>
  );
}
