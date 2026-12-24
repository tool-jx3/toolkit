/** 設定欄位共用的部分：有縮圖的選單、顏色。 */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { ColorField, Field, FieldRow, Toggle } from '@/ui';
import { GestureScope } from '@/ui/GestureScope';
import { ThumbChoice, type ThumbChoiceOption } from '@/ui/ThumbChoice';
import type { Tint } from './colors';
import { type CharaDoc, tool } from './model';
import { type Base, baseKey, THUMB_W, thumbHeight, type ViewId } from './thumbs';

/** 縮圖用的人（停下來才重畫） */
export function useBase(): Base {
  const key = useDeferredValue(tool.use((d) => baseKey(d.now)));
  return useMemo(() => JSON.parse(key) as Base, [key]);
}
/** 一種東西的縮圖選單 */
export function Picks<V extends string>({
  label,
  view,
  options,
  value,
  onPick,
  draw,
  min = 76,
}: {
  label: string;
  view: ViewId;
  options: readonly ThumbChoiceOption<V>[];
  value: V;
  onPick: (v: V) => void;
  draw: (ctx: CanvasRenderingContext2D, b: Base, v: V) => void;
  min?: number;
}) {
  const base = useBase();
  const paint = useCallback(
    (ctx: CanvasRenderingContext2D, v: V) => draw(ctx, base, v),
    [draw, base],
  );
  return (
    <ThumbChoice<V>
      aria-label={label}
      value={value}
      onValueChange={onPick}
      draw={paint}
      thumbWidth={THUMB_W}
      thumbHeight={thumbHeight(view)}
      minItemWidth={min}
      animate={false}
      options={options}
    />
  );
}
/** 有常用色的顏色欄 */
export function Hue({
  label,
  hint,
  tints,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  tints: readonly Tint[];
  value: string;
  onChange: (d: CharaDoc, hex: string) => void;
}) {
  const swatches = useMemo(() => tints.map((t) => t.hex), [tints]);
  return (
    <Field label={label} hint={hint}>
      <GestureScope gesture={tool.gesture}>
        <ColorField
          value={value}
          swatches={swatches}
          onChange={(hex) => tool.edit((d) => onChange(d, hex))}
        />
      </GestureScope>
    </Field>
  );
}
/** 可以關掉的顏色：''＝不要 */
export function OptionalHue({
  label,
  hue,
  tints,
  value,
  first,
  onChange,
}: {
  /** 開關的名稱 */
  label: string;
  hue: string;
  tints: readonly Tint[];
  value: string;
  /** 打開時的顏色 */
  first: string;
  onChange: (d: CharaDoc, hex: string) => void;
}) {
  return (
    <FieldRow columns={2}>
      <Field label={label} layout="inline">
        <Toggle
          checked={!!value}
          onCheckedChange={(on) => tool.edit((d) => onChange(d, on ? first : ''))}
        />
      </Field>
      {value ? <Hue label={hue} tints={tints} value={value} onChange={onChange} /> : null}
    </FieldRow>
  );
}
