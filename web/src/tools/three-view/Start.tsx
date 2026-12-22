/** 開頁的範本畫面（第一次造訪、全部重來之後）。 */
import { useCallback } from 'react';
import { LoopThumb, type TemplateItem, TemplateStart } from '@/ui';
import { glyphById } from './glyphs';
import { type Doc, usedFaces } from './model';
import { SAMPLES } from './samples';
import { GROUND } from './shade';
import { forDevice, openDoc, startScreen } from './store';
import { S } from './strings';

/** 範本卡的縮圖：三個面的圖案並排，配範本的顏色 */
function SampleThumb({ doc }: { doc: Doc }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const faces = usedFaces(doc);
      const side = 78;
      const gap = 14;
      let x = (320 - faces.length * side - (faces.length - 1) * gap) / 2;
      for (const f of faces) {
        const face = doc.faces[f];
        ctx.save();
        ctx.translate(x, 51);
        ctx.fillStyle = doc.look.split ? doc.look.colors[f] : doc.look.colors.front;
        if (face.kind === 'glyph') {
          ctx.scale(side / 100, side / 100);
          ctx.fill(new Path2D(glyphById(face.glyph).d), 'evenodd');
        } else {
          ctx.font = `900 ${side * 0.95}px "Noto Sans TC", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(face.text, side / 2, side / 2 + 3, side);
        }
        ctx.restore();
        x += side + gap;
      }
    },
    [doc],
  );
  return (
    <span className="block size-full" style={{ background: GROUND.thumb }}>
      <LoopThumb width={320} height={180} draw={draw} playing={false} className="size-full" />
    </span>
  );
}

const ITEMS: TemplateItem<Doc>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: <SampleThumb doc={s.doc} />,
  data: s.doc,
}));

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = startScreen.use();
  return (
    <TemplateStart
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={ITEMS}
      gallery={{ 'aria-label': S.start.gallery }}
      onApply={(item) => {
        openDoc(forDevice(structuredClone(item.data)));
        startScreen.start();
      }}
      blank={{ label: S.start.blank, onSelect: startScreen.start }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: startScreen.resume } : null}
    />
  );
}
