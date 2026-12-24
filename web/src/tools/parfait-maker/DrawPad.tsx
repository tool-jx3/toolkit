/** 畫巧克力的板子：一筆一筆畫，座標 0～100。 */
import { Eraser, Undo2 } from 'lucide-react';
import { type PointerEvent, useRef, useState } from 'react';
import { Button } from '@/ui';
import { MAX_POINTS } from './model';

const pathOf = (s: readonly number[]): string => {
  if (s.length <= 2) return `M${s[0]} ${s[1]}l0.01 0`;
  let d = '';
  for (let i = 0; i < s.length; i += 2) d += `${i ? 'L' : 'M'}${s[i]} ${s[i + 1]}`;
  return d;
};
export function DrawPad({
  strokes,
  color,
  onChange,
}: {
  strokes: readonly number[][];
  color: string;
  onChange: (s: number[][]) => void;
}) {
  const [now, setNow] = useState<number[] | null>(null);
  const live = useRef<number[]>([]);
  const used = strokes.reduce((a, s) => a + s.length / 2, 0);
  const at = (e: PointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (v: number) => Math.round(Math.min(98, Math.max(2, v * 100)) * 10) / 10;
    return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)];
  };
  const end = () => {
    if (!now) return;
    onChange([...strokes.map((s) => [...s]), live.current]);
    setNow(null);
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label="在這裡畫巧克力"
        data-testid="parfait-pad"
        className="aspect-square w-full max-w-72 touch-none rounded-md border border-border bg-white"
        onPointerDown={(e) => {
          if (e.button !== 0 || used >= MAX_POINTS || strokes.length >= 60) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          live.current = at(e);
          setNow(live.current);
        }}
        onPointerMove={(e) => {
          if (!now) return;
          const p = at(e);
          const s = live.current;
          const far = Math.hypot(p[0] - (s.at(-2) as number), p[1] - (s.at(-1) as number));
          if (far < 1.6 || used + s.length / 2 >= MAX_POINTS) return;
          live.current = [...s, ...p];
          setNow(live.current);
        }}
        onPointerUp={end}
        onPointerCancel={() => setNow(null)}
      >
        <path d="M0 98.5H100" stroke="#d9d2c8" strokeWidth="1" strokeDasharray="2 2" fill="none" />
        {[...strokes, ...(now ? [now] : [])].map((s, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: 筆畫只會加在最後面
            key={i}
            d={pathOf(s)}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<Undo2 />}
          disabled={!strokes.length}
          onClick={() => onChange(strokes.slice(0, -1).map((s) => [...s]))}
        >
          拿掉上一筆
        </Button>
        <Button size="sm" icon={<Eraser />} disabled={!strokes.length} onClick={() => onChange([])}>
          全部擦掉
        </Button>
      </div>
      <p className="m-0 text-xs text-muted">下緣會插進奶油裡。線碰在一起，拿起來才不會斷。</p>
    </div>
  );
}
