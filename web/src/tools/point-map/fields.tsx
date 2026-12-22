/** 這個工具的欄位：文字欄（聚焦到離開算一步復原）、數字欄、開關列 */
import type { FocusEvent, Ref } from 'react';
import { Field, NumberInput, Segmented, Slider, TextArea, TextInput, Toggle } from '@/ui';
import type { Audience } from './edition';
import { INKS, type InkId } from './model';
import { gesture } from './store';
import { S } from './strings';

export function TextField({
  value,
  max,
  onChange,
  rows,
  inputRef,
  ...rest
}: {
  value: string;
  max: number;
  onChange: (v: string) => void;
  /** 給了就是多行 */
  rows?: number;
  inputRef?: Ref<HTMLInputElement>;
  id?: string;
  'aria-label'?: string;
  placeholder?: string;
  'data-testid'?: string;
}) {
  const common = {
    value,
    maxLength: max,
    onFocus: (_: FocusEvent<HTMLElement>) => gesture.begin(),
    onBlur: gesture.commit,
    ...rest,
  };
  return rows ? (
    <TextArea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <TextInput {...common} ref={inputRef} onChange={(e) => onChange(e.target.value)} />
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  unit,
  step,
  hint,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  unit?: string;
  step?: number;
}) {
  return (
    <Field label={label} hint={hint}>
      <NumberInput
        value={value}
        onChange={gesture.live(onChange)}
        onCommit={gesture.commit}
        min={min}
        max={max}
        step={step}
        precision={0}
        unit={unit}
      />
    </Field>
  );
}

/** 滑桿：拖曳到放開算一步 */
export function SliderField({
  label,
  hint,
  value,
  onChange,
  ...range
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <Slider
        value={value}
        onChange={gesture.live(onChange)}
        onCommit={gesture.commit}
        {...range}
      />
    </Field>
  );
}

/** 哪一版：GM 版、玩家版 */
export function AudienceField({
  value,
  onChange,
  testId,
}: {
  value: Audience;
  onChange: (v: Audience) => void;
  testId: string;
}) {
  return (
    <div data-testid={testId}>
      <Field label={S.print.which}>
        <Segmented
          value={value}
          onValueChange={onChange}
          options={[
            { value: 'gm', label: S.tools.gm },
            { value: 'player', label: S.tools.player },
          ]}
        />
      </Field>
    </div>
  );
}

/** 塗鴉、符號的顏色 */
export function InkField({ value, onChange }: { value: InkId; onChange: (v: InkId) => void }) {
  return (
    <Field label={S.mark.ink}>
      <Segmented
        value={value}
        onValueChange={onChange}
        options={INKS.map((v) => ({ value: v, label: S.inks[v] }))}
      />
    </Field>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Field label={label} hint={hint} layout="inline">
      <Toggle checked={checked} onCheckedChange={onChange} />
    </Field>
  );
}
