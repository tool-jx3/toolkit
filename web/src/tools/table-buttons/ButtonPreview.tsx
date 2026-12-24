/**
 * 「按鈕圖」分頁的預覽欄（規格 F20、F32）：這張表的按鈕（匯出的畫質，預覽背景可換），下面是全部的按鈕（點一下換表）。
 */
import { useMemo } from 'react';
import { cn, Stage } from '@/ui';
import { SamplePicture } from '@/ui/SampleCover';
import { ButtonCanvas } from './ButtonCanvas';
import { useBaseImages } from './images';
import { buttonPixelSize } from './render';
import samplePicture from './sample.webp';
import { selectTable, useCurrentTable, useDoc } from './store';
import { S } from './strings';
import { commandName } from './table';

export function ButtonPreview() {
  const t = useCurrentTable();
  const tables = useDoc((s) => s.data.tables);
  const quality = useDoc((s) => s.data.output.quality);
  const { bitmaps } = useBaseImages(tables);
  const size = useMemo(
    () => (t ? buttonPixelSize(t.style, quality) : { width: 1, height: 1 }),
    [t, quality],
  );
  if (!t)
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border border-dashed p-6 text-center text-muted text-sm">
        <SamplePicture src={samplePicture} alt="做好的隨機表按鈕" className="max-h-80" />
        <p className="m-0">{S.list.empty}</p>
      </div>
    );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage
        /* 素色：按鈕疊在 CCFOLIA 的盤面上，預設的深灰底是盤面的樣子，這一批先不改（介面質感 D62） */
        surface="plain"
        width={size.width}
        height={size.height}
        backgrounds={['color', 'checker', 'dark', 'light', 'image']}
        defaultBackground={{ kind: 'color', color: '#2a2f3a' }}
      >
        <ButtonCanvas
          table={t}
          cellPx={quality}
          bitmaps={bitmaps}
          aria-label={S.style.previewAria(commandName(t.name))}
          data-testid="button-preview"
        />
      </Stage>
      {tables.length > 1 && (
        <ul className="flex flex-wrap gap-2" aria-label={S.style.stripAria}>
          {tables.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => selectTable(x.id)}
                aria-label={S.style.stripPick(commandName(x.name))}
                aria-current={x.id === t.id ? 'true' : undefined}
                className={cn(
                  'focus-ring rounded-md border bg-surface-2 p-1',
                  x.id === t.id ? 'border-accent' : 'border-border',
                )}
              >
                <ButtonCanvas table={x} cellPx={12} bitmaps={bitmaps} className="h-12 w-auto" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
