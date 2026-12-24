/** 預覽下面的三張小圖：正面、斜前、側面一起看，按一張就把預覽轉過去。 */
import { useEffect, useRef } from 'react';
import { type AngleId, angleOf, nearAngle } from '@/core/doll/angles';
import { cn } from '@/ui';
import { frame } from './actions';
import { aspectOf, type PoseDoc } from './model';
import { useStage, useView } from './session';
import { ANGLE_LABEL } from './strings';

const SIDES = ['front', 'quarter', 'side'] as const satisfies readonly AngleId[];
/** 小圖的高度（像素） */
const TALL = 360;
/** 停下來多久才畫、多久後再用細的人體畫一次（毫秒） */
const REST = 90;
const FINE = 900;

export function Sides({ doc }: { doc: PoseDoc }) {
  const stage = useStage();
  const kind = useView((s) => s.data.kind);
  const flip = useView((s) => s.data.flip);
  const near = useView((s) => nearAngle(s.data.look));
  const box = useRef<HTMLDivElement>(null);
  const aspect = aspectOf(doc.aspect);
  useEffect(() => {
    if (!stage) return;
    const draw = (quick: boolean) => {
      const list = box.current?.querySelectorAll('canvas') ?? [];
      const width = Math.round(TALL * Math.min(aspect, 1.4));
      const height = Math.round(width / aspect);
      SIDES.forEach((id, i) => {
        const c = list[i];
        const a = angleOf(id, flip);
        if (!c || !a) return;
        const look = stage.fit(doc.figures, { ...a, fov: 28 }, aspect);
        const shot = stage.shoot({
          kind,
          doc,
          figures: doc.figures,
          look,
          width,
          height,
          quick,
        });
        c.width = width;
        c.height = height;
        c.getContext('2d')?.drawImage(shot, 0, 0);
      });
    };
    const first = window.setTimeout(() => draw(true), REST);
    const second = doc.flesh === 'human' ? window.setTimeout(() => draw(false), FINE) : 0;
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [stage, doc, kind, flip, aspect]);
  return (
    <div ref={box} className="grid grid-cols-3 gap-2" data-testid="three-sides">
      {SIDES.map((id) => (
        <button
          key={id}
          type="button"
          aria-label={`轉到${ANGLE_LABEL[id]}`}
          onClick={() => {
            const a = angleOf(id, flip);
            if (a) frame(a);
          }}
          className={cn(
            'flex min-w-0 flex-col items-center gap-1 rounded-sm border bg-surface p-1 text-xs text-fg hover:border-accent',
            near === id ? 'border-accent' : 'border-border',
          )}
        >
          <canvas className="block h-40 max-w-full bg-white object-contain" />
          {ANGLE_LABEL[id]}
        </button>
      ))}
    </div>
  );
}
