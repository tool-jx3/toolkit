/**
 * 兩圖比較（規格 F107）：工具裡的預覽。A、B 兩張地圖疊在一起看——滑桿對照（左 A 右 B，分界線跟著滑桿或在圖上拖曳）、
 * 半透明疊合（調 B 的濃度）、並排；「標出路線」換成解答圖。用共用元件做控制；匯出的對照頁（playerHtml.ts）是同樣的三種看法。
 */
import { useEffect, useRef, useState } from 'react';
import { Dialog, Field, Segmented, Slider, Toggle } from '@/ui';
import { compareImages } from './exporting';
import { type Doc, SHEET_H, SHEET_W, SIDES, sideLetter } from './model';
import { S } from './strings';

type Mode = 'wipe' | 'fade' | 'side';

export function CompareDialog({
  open,
  onOpenChange,
  doc: d,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: Doc;
}) {
  const [urls, setUrls] = useState<{ sheets: [string, string]; keys: [string, string] } | null>(
    null,
  );
  const [mode, setMode] = useState<Mode>('wipe');
  const [value, setValue] = useState(50);
  const [route, setRoute] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef(-1);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    let made: string[] = [];
    setUrls(null);
    void compareImages(d).then((r) => {
      made = [...r.sheets, ...r.keys];
      if (alive) setUrls(r);
      else for (const u of made) URL.revokeObjectURL(u);
    });
    return () => {
      alive = false;
      for (const u of made) URL.revokeObjectURL(u);
    };
  }, [open, d]);

  const list = urls ? (route ? urls.keys : urls.sheets) : null;
  const at = (clientX: number) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r?.width) return;
    setValue(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * 100));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.compare.title}
      description={S.compare.lead}
      size="lg"
    >
      <div className="flex min-w-0 flex-col gap-3" data-testid="compare">
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          <Field label={S.compare.mode}>
            <Segmented<Mode>
              value={mode}
              onValueChange={setMode}
              options={[
                { value: 'wipe', label: S.compare.wipe },
                { value: 'fade', label: S.compare.fade },
                { value: 'side', label: S.compare.side },
              ]}
              fullWidth
            />
          </Field>
          <Field label={S.compare.route}>
            <Toggle checked={route} onCheckedChange={setRoute} />
          </Field>
        </div>
        {mode !== 'side' ? (
          <Field label={mode === 'wipe' ? S.compare.rangeWipe : S.compare.rangeFade}>
            <Slider value={value} min={0} max={100} unit="%" onChange={setValue} />
          </Field>
        ) : null}
        {!list ? (
          <p className="m-0 text-sm text-muted" role="status">
            {S.compare.loading}
          </p>
        ) : mode === 'side' ? (
          <div
            className="grid min-w-0 gap-3 sm:grid-cols-2"
            data-testid="compare-stage"
            data-mode="side"
          >
            {SIDES.map((s) => (
              <img
                key={s}
                src={list[s]}
                alt={S.after.alt(sideLetter(s), d.eras[s] || S.sheet.empty)}
                width={SHEET_W}
                height={SHEET_H}
                className="block h-auto w-full rounded-sm"
              />
            ))}
          </div>
        ) : (
          <div
            ref={stage}
            className="relative mx-auto w-full max-w-[min(100%,28rem)] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-sm"
            style={{ aspectRatio: `${SHEET_W}/${SHEET_H}` }}
            data-testid="compare-stage"
            data-mode={mode}
            onPointerDown={(e) => {
              if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
              drag.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              at(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.pointerId === drag.current) at(e.clientX);
            }}
            onPointerUp={() => {
              drag.current = -1;
            }}
            onPointerCancel={() => {
              drag.current = -1;
            }}
          >
            <img
              src={list[0]}
              alt={S.after.alt('A', d.eras[0] || S.sheet.empty)}
              className="pointer-events-none absolute inset-0 block size-full"
              draggable={false}
            />
            <img
              src={list[1]}
              alt={S.after.alt('B', d.eras[1] || S.sheet.empty)}
              className="pointer-events-none absolute inset-0 block size-full"
              style={
                mode === 'wipe' ? { clipPath: `inset(0 0 0 ${value}%)` } : { opacity: value / 100 }
              }
              draggable={false}
            />
            {mode === 'wipe' ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
                style={{ left: `${value}%` }}
              />
            ) : null}
          </div>
        )}
      </div>
    </Dialog>
  );
}
