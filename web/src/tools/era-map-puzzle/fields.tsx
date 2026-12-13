/**
 * 文字欄（聚焦到離開算一步復原）。
 */
import type { FocusEvent } from 'react';
import { TextArea, TextInput } from '@/ui';
import { gesture } from './store';

export function TextField({
  value,
  max,
  onChange,
  onFocus,
  rows,
  ...rest
}: {
  value: string;
  max: number;
  onChange: (v: string) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  /** 給了就是多行 */
  rows?: number;
  id?: string;
  'aria-label'?: string;
  placeholder?: string;
  invalid?: boolean;
  inputMode?: 'numeric' | 'text';
  autoComplete?: string;
  'data-testid'?: string;
}) {
  const common = {
    value,
    maxLength: max,
    onFocus: (e: FocusEvent<HTMLElement>) => {
      gesture.begin();
      onFocus?.(e);
    },
    onBlur: gesture.commit,
    ...rest,
  };
  return rows ? (
    <TextArea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <TextInput {...common} onChange={(e) => onChange(e.target.value)} />
  );
}
