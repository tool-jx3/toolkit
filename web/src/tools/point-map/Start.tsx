/** 開頁的範例畫面（第一次造訪、「新的地圖」之後）與範例的縮圖（規格 F70） */
import { useCallback } from 'react';
import { LoopThumb, type TemplateItem, TemplateStart } from '@/ui';
import { loadDoc } from './actions';
import { canvasMeasurer, drawPage, drawSheet } from './draw/page';
import { planPage } from './draw/plan';
import { editionOf } from './edition';
import { SAMPLES, type Sample } from './samples';
import { startScreen } from './store';
import { S } from './strings';

/** 縮圖：範例第一頁的玩家版，裁到有東西的地方（4:3） */
function SampleThumb({ sample }: { sample: Sample }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { width: W, height: H } = ctx.canvas;
      const full = editionOf(sample.doc(), 'player');
      const ed = { ...full, look: { ...full.look, heading: false, nameSize: 34 } };
      const page = ed.pages[0];
      const plan = planPage(ed, page, canvasMeasurer(ctx, ed.look));
      const b = plan.box ?? { x: 0, y: 0, w: page.w, h: page.h };
      const k = Math.min(W / (b.w + 60), H / (b.h + 60));
      drawSheet(ctx, ed.look, W, H, 1);
      ctx.translate((W - b.w * k) / 2 - b.x * k, (H - b.h * k) / 2 - b.y * k);
      ctx.scale(k, k);
      drawPage(ctx, ed.look, plan, { k, ground: false, images: new Map() });
    },
    [sample],
  );
  return (
    <LoopThumb
      width={640}
      height={480}
      draw={draw}
      playing={false}
      aria-hidden
      className="block h-auto w-full"
    />
  );
}

export const sampleItems = (): TemplateItem<Sample>[] =>
  SAMPLES.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    thumbnail: <SampleThumb sample={s} />,
    data: s,
  }));

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = startScreen.use();
  return (
    <TemplateStart
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={sampleItems()}
      gallery={{ filter: false, 'aria-label': S.start.gallery }}
      onApply={(t) => loadDoc(t.data.doc())}
      blank={{ label: S.start.blank, onSelect: startScreen.start }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: startScreen.resume } : null}
    />
  );
}
