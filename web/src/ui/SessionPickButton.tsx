/**
 * 「帶入一團」按鈕（2026-12-25）：從跑團紀錄簿、團期行事曆挑一團，工具自己決定填哪些欄位。
 *
 *   <SessionPickButton fills="劇本名稱、時間" onPick={(s) => tool.edit((d) => fillFrom(d, s))} />
 *
 * `onPick` 之後可以復原，所以不用再問要不要蓋掉。
 */
import { CalendarDays } from 'lucide-react';
import { LazyPick } from './LazyPick';
import type { SessionPick } from './SessionPicker';

export function SessionPickButton({ disabled, ...pass }: SessionPick & { disabled?: boolean }) {
  return (
    <LazyPick
      label="帶入一團"
      icon={<CalendarDays />}
      disabled={disabled}
      load={() => import('./SessionPicker').then((m) => m.SessionPicker)}
      pass={pass}
    />
  );
}
