/**
 * 綁好狀態的欄位（2026-12-22，和 `@/core/storage` 的 createDocTool 搭配）：給「讀哪個值、寫到哪裡」，
 * 標籤、復原（拖曳與打字放開才記一步）、讀寫都接好。
 *
 *   const F = createDocFields(tool);
 *   <F.Slide label="間距" get={(d) => d.gap} set={(d, v) => { d.gap = v; }} min={0} max={100} unit="px" />
 */
import type { ReactNode } from 'react';
import type { DocTool } from '@/core/storage';
import { ColorField } from './ColorField';
import { Field } from './Field';
import { GestureScope } from './GestureScope';
import { NumberInput } from './NumberInput';
import { Segmented, type SegmentedOption } from './Segmented';
import { Select, type SelectGroup, type SelectOption } from './Select';
import { Slider } from './Slider';
import { TextArea, TextInput } from './TextInput';
import { Toggle } from './Toggle';

interface Bind<D, V> {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  get: (d: D) => V;
  set: (d: D, v: V) => void;
  disabled?: boolean;
  testId?: string;
}
interface Range {
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

export function createDocFields<D extends object>(tool: DocTool<D>) {
  const { gesture } = tool;
  const live =
    <V,>(set: (d: D, v: V) => void) =>
    (v: V) =>
      tool.edit((d) => set(d, v));

  function Text({
    label,
    hint,
    error,
    get,
    set,
    disabled,
    testId,
    placeholder,
    maxLength,
    rows,
  }: Bind<D, string> & { placeholder?: string; maxLength?: number; rows?: number }) {
    const value = tool.use(get);
    const props = {
      value,
      placeholder,
      maxLength,
      disabled,
      'data-testid': testId,
      onFocus: gesture.begin,
      onBlur: gesture.commit,
    };
    return (
      <Field label={label} hint={hint} error={error}>
        {rows ? (
          <TextArea {...props} rows={rows} onChange={(e) => live(set)(e.target.value)} />
        ) : (
          <TextInput {...props} onChange={(e) => live(set)(e.target.value)} />
        )}
      </Field>
    );
  }

  function Slide({ label, hint, error, get, set, disabled, ...r }: Bind<D, number> & Range) {
    return (
      <Field label={label} hint={hint} error={error}>
        <Slider
          min={r.min}
          max={r.max}
          step={r.step}
          unit={r.unit}
          value={tool.use(get)}
          disabled={disabled}
          onChange={gesture.live(live(set))}
          onCommit={gesture.commit}
        />
      </Field>
    );
  }

  function Num({ label, hint, error, get, set, disabled, ...r }: Bind<D, number> & Range) {
    return (
      <Field label={label} hint={hint} error={error}>
        <NumberInput
          min={r.min}
          max={r.max}
          step={r.step}
          unit={r.unit}
          value={tool.use(get)}
          disabled={disabled}
          onChange={gesture.live(live(set))}
          onCommit={gesture.commit}
        />
      </Field>
    );
  }

  function Switch({ label, hint, get, set, disabled }: Bind<D, boolean>) {
    return (
      <Field label={label} hint={hint} layout="inline">
        <Toggle checked={tool.use(get)} onCheckedChange={live(set)} disabled={disabled} />
      </Field>
    );
  }

  function Color({ label, hint, get, set, disabled }: Bind<D, string>) {
    return (
      <Field label={label} hint={hint}>
        <GestureScope gesture={gesture}>
          <ColorField value={tool.use(get)} onChange={live(set)} disabled={disabled} />
        </GestureScope>
      </Field>
    );
  }

  function Pick<V extends string>({
    label,
    hint,
    get,
    set,
    disabled,
    options,
    testId,
  }: Bind<D, V> & { options: readonly (SelectOption<V> | SelectGroup<V>)[] }) {
    return (
      <Field label={label} hint={hint}>
        <Select<V>
          value={tool.use(get) as V}
          onValueChange={live(set)}
          options={options}
          disabled={disabled}
          data-testid={testId}
        />
      </Field>
    );
  }

  function Seg<V extends string>({
    label,
    hint,
    get,
    set,
    disabled,
    options,
    columns,
  }: Bind<D, V> & { options: readonly SegmentedOption<V>[]; columns?: number }) {
    return (
      <Field label={label} hint={hint}>
        <Segmented<V>
          value={tool.use(get) as V}
          onValueChange={live(set)}
          options={options}
          disabled={disabled}
          columns={columns}
          fullWidth={columns === undefined}
        />
      </Field>
    );
  }

  /** 直接對應到最上層的一個欄位：`<F.Text label="標題" {...F.on('title')} />` */
  const on = <K extends keyof D>(key: K) => ({
    get: (d: D): D[K] => d[key],
    set: (d: D, v: D[K]): void => {
      d[key] = v;
    },
  });

  return { Text, Slide, Num, Switch, Color, Pick, Seg, on };
}
