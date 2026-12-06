/** 這個工具共用的小元件：文字欄、數字欄（放開才記一步復原）、IconRef 的縮圖 */
import { useEffect, useState } from 'react';
import { Field, NumberInput, TextArea, TextInput } from '@/ui';
import type { IconRef } from './model';
import { shapeDef } from './shapes';
import { assets, gesture, packAssets, useLibrary } from './store';

export function TextF({
  label,
  value,
  onChange,
  max,
  hint,
  rows,
  placeholder,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  hint?: React.ReactNode;
  rows?: number;
  placeholder?: string;
  'data-testid'?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {rows ? (
        <TextArea
          value={value}
          rows={rows}
          maxLength={max}
          placeholder={placeholder}
          data-testid={rest['data-testid']}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <TextInput
          value={value}
          maxLength={max}
          placeholder={placeholder}
          data-testid={rest['data-testid']}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

export function NumF({
  label,
  value,
  onChange,
  range,
  step = 1,
  precision,
  hint,
  labelSuffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  range: readonly [number, number];
  step?: number;
  /** 小數位數（不給時依 step）；倍率要能打兩位小數時給 2 */
  precision?: number;
  hint?: React.ReactNode;
  labelSuffix?: React.ReactNode;
}) {
  return (
    <Field label={label} hint={hint} labelSuffix={labelSuffix}>
      <NumberInput
        value={value}
        min={range[0]}
        max={range[1]}
        step={step}
        precision={precision}
        onChange={gesture.live(onChange)}
        onCommit={gesture.commit}
      />
    </Field>
  );
}

/** IconRef → 可以給 <img> 的網址（shape: 不用網址） */
export function useRefUrl(ref: IconRef): string | null {
  const pack = useLibrary((l) => l.data.pack);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setUrl(null);
    const done = (u: string | undefined) => alive && setUrl(u ?? null);
    if (ref.startsWith('asset:') || ref.startsWith('mine:'))
      void assets.url(ref.slice(ref.indexOf(':') + 1)).then(done, () => done(undefined));
    else if (ref.startsWith('pack:')) {
      const f = pack?.files[ref.slice(5)];
      if (f) void packAssets.url(f.id).then(done, () => done(undefined));
    }
    return () => {
      alive = false;
    };
  }, [ref, pack]);
  return url;
}

export function ShapeSvg({ id, color, size = 20 }: { id: string; color: string; size?: number }) {
  const def = shapeDef(id);
  if (!def) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path
        d={def.d}
        fill={color}
        fillRule={def.evenodd ? 'evenodd' : 'nonzero'}
        stroke="rgba(0,0,0,0.5)"
        strokeWidth={1.5}
        paintOrder="stroke"
      />
    </svg>
  );
}

/** IconRef 的小圖（沒有時顯示 fallback） */
export function RefIcon({
  value,
  color = '#e0d6c2',
  size = 20,
  fallback = null,
}: {
  value: IconRef;
  color?: string;
  size?: number;
  fallback?: React.ReactNode;
}) {
  const url = useRefUrl(value);
  if (value.startsWith('shape:')) return <ShapeSvg id={value.slice(6)} color={color} size={size} />;
  if (url)
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        className="shrink-0 object-contain"
        style={{ width: size, height: size }}
      />
    );
  return <>{fallback}</>;
}
