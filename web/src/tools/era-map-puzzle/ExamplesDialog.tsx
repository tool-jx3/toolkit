/**
 * 範例與新題目（規格 F08）：4 個本站自己寫的範例（第 4 個示範開鎖演出）與「空白題目」，縮圖是 A、B 兩張地圖並排（用同一段程式畫）。
 * 套用會取代目前的題目（可以復原）。
 */
import { useEffect, useMemo } from 'react';
import { makeCanvas } from '@/core/image';
import { Dialog, TemplateGallery, type TemplateItem, useToast } from '@/ui';
import { replaceDoc } from './actions';
import { ensureSheetFonts, useFontTick } from './fonts';
import { type Doc, SHEET_H, SHEET_W } from './model';
import { type Ctx, drawSheet } from './render';
import { blankDoc, SAMPLES } from './samples';
import { patchView } from './store';
import { S } from './strings';

const THUMB = 0.12;

function thumbOf(d: Doc): string | undefined {
  try {
    const w = Math.round(SHEET_W * THUMB);
    const h = Math.round(SHEET_H * THUMB);
    const canvas = makeCanvas(w * 2 + 8, h);
    if (!('toDataURL' in canvas)) return undefined;
    const ctx = canvas.getContext('2d') as Ctx;
    for (const s of [0, 1] as const) {
      ctx.save();
      ctx.translate(s * (w + 8), 0);
      ctx.scale(THUMB, THUMB);
      drawSheet(ctx, d, s, null);
      ctx.restore();
    }
    return canvas.toDataURL('image/png');
  } catch {
    return undefined;
  }
}

interface Choice {
  make: () => Doc;
  name: string;
}

export function ExamplesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const tick = useFontTick((s) => s.tick);
  /* 範例的字（縮圖用）：打開時載入 */
  useEffect(() => {
    if (open) for (const x of SAMPLES) void ensureSheetFonts(x.make());
  }, [open]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 是字型載好後重畫縮圖
  const cards = useMemo<TemplateItem<Choice>[]>(() => {
    if (!open) return [];
    return [
      ...SAMPLES.map((x) => ({
        id: x.id,
        name: x.title,
        description: `${S.plans[x.plan]}・${S.examples.tagClue(S.clue.names[x.clue], x.digits)}${x.effect === 'none' ? '' : `・${S.examples.tagEffect(S.effects.names[x.effect])}`}`,
        thumbnail: thumbOf(x.make()),
        data: { make: x.make, name: x.title },
      })),
      {
        id: 'blank',
        name: S.examples.blank,
        description: S.examples.blankDesc,
        data: { make: blankDoc, name: S.examples.blank },
      },
    ];
  }, [open, tick]);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.examples.title}
      description={S.examples.lead}
      size="lg"
    >
      <div data-testid="examples">
        <TemplateGallery<Choice>
          aria-label={S.examples.title}
          templates={cards}
          confirm={S.examples.confirm}
          onApply={(t) => {
            replaceDoc(t.data.make());
            patchView({ selected: -1 });
            onOpenChange(false);
            toast({ title: S.examples.applied(t.data.name), tone: 'success', replace: true });
          }}
        />
      </div>
    </Dialog>
  );
}
