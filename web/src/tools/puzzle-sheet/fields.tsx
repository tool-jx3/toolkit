/** 設定欄共用的欄位：文字（聚焦到離開算一步復原）、大小與難度 */
import { Field, Slider, TextArea, TextInput } from '@/ui';
import { gesture } from './store';

export function TextField({
  value,
  max,
  onChange,
  rows,
  ...rest
}: {
  value: string;
  max: number;
  onChange: (v: string) => void;
  /** 給了就是多行 */
  rows?: number;
  placeholder?: string;
  invalid?: boolean;
  inputMode?: 'numeric' | 'text';
  autoComplete?: string;
  'data-testid'?: string;
}) {
  const common = {
    value,
    maxLength: max,
    onFocus: gesture.begin,
    onBlur: gesture.commit,
    ...rest,
  };
  return rows ? (
    <TextArea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <TextInput {...common} onChange={(e) => onChange(e.target.value)} />
  );
}

/** 滑桿：拖曳到放開算一步復原 */
export function SizeField({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      <Slider
        value={value}
        min={min}
        max={max}
        step={step}
        unit={unit}
        onChange={gesture.live(onChange)}
        onCommit={gesture.commit}
      />
    </Field>
  );
}
