/** 文字欄（從進入到離開算一步復原）。 */
import { TextArea, TextInput } from '@/ui';
import type { Doc } from './model';
import { gesture, tweak } from './store';

export function WordsField({
  value,
  max,
  rows,
  onChange,
  placeholder,
  label,
  testId,
}: {
  value: string;
  max: number;
  rows?: number;
  onChange: (d: Doc, v: string) => void;
  placeholder?: string;
  /** 不在 Field 裡時的名稱 */
  label?: string;
  testId?: string;
}) {
  const props = {
    value,
    maxLength: max,
    placeholder,
    'aria-label': label,
    'data-testid': testId,
    onFocus: gesture.begin,
    onBlur: gesture.commit,
    onChange: (e: { target: { value: string } }) => {
      const v = e.target.value;
      tweak((d) => onChange(d, v));
    },
  };
  return rows ? <TextArea {...props} rows={rows} /> : <TextInput {...props} />;
}
