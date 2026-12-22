/** 選符號：縮圖就是畫在地圖上的樣子（共用的 ThumbChoice） */
import { useCallback } from 'react';
import { Field, ThumbChoice, useTheme } from '@/ui';
import { SYMBOL_PARTS } from './draw/symbols';
import { SYMBOLS, type SymbolId } from './model';
import { S } from './strings';

/** 縮圖：跟著介面的字色畫（和目前的風格無關，看得清楚就好） */
export function drawThumb(ctx: CanvasRenderingContext2D, id: SymbolId): void {
  const { width: w, height: h } = ctx.canvas;
  const css = getComputedStyle(ctx.canvas);
  const ink = css.color || '#888888';
  const u = Math.min(w, h) * 0.36;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const part of SYMBOL_PARTS[id]) {
    ctx.beginPath();
    part.pts.forEach((p, i) => {
      if (i) ctx.lineTo(p.x * u, p.y * u);
      else ctx.moveTo(p.x * u, p.y * u);
    });
    if (part.closed) ctx.closePath();
    ctx.globalCompositeOperation = part.blank ? 'destination-out' : 'source-over';
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = u * 0.11 * (part.w ?? 1);
    if (part.closed && (part.solid || part.blank)) ctx.fill();
    if (!part.blank || !part.closed) ctx.stroke();
  }
  ctx.restore();
}

export function SymbolField({
  value,
  onChange,
}: {
  value: SymbolId;
  onChange: (v: SymbolId) => void;
}) {
  const [theme] = useTheme();
  /* 換深淺色時字色跟著變，要重畫 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: theme 只用來觸發重畫
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: SymbolId) => drawThumb(ctx, id),
    [theme],
  );
  return (
    <Field label={S.mark.pick}>
      <ThumbChoice
        value={value}
        onValueChange={onChange}
        options={SYMBOLS.map((v) => ({ value: v, label: S.symbols[v] }))}
        draw={draw}
        thumbWidth={96}
        thumbHeight={96}
        minItemWidth={62}
        frames={1}
      />
    </Field>
  );
}
