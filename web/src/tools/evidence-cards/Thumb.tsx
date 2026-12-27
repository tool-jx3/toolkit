/** 卡片的縮圖：排隊一張一張畫，一次畫很多張時頁面不會停住 */
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { drawPicture } from '@/core/vector';
import { cn } from '@/ui';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { backFace, frontFace, type Photos } from './face';
import { type Design, lookOf, sizeOf } from './look';
import { type Card, cardText } from './model';

type Job = () => void;
const queue = new Set<Job>();
let asked = 0;
function run(): void {
  asked = 0;
  const end = performance.now() + 14;
  for (const job of queue) {
    queue.delete(job);
    job();
    if (performance.now() > end) break;
  }
  if (queue.size) asked = requestAnimationFrame(run);
}
function later(job: Job): () => void {
  queue.add(job);
  if (!asked) asked = requestAnimationFrame(run);
  return () => queue.delete(job);
}

export function CardThumb({
  card,
  back,
  photos,
  tick,
  side = 220,
  className,
}: {
  card: Card;
  back?: boolean;
  photos: Photos;
  tick: number /** 長邊幾 px */;
  side?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [w, h] = sizeOf(card.design);
  const k = side / Math.max(w, h);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick 變了）要重畫
  useEffect(
    () =>
      later(() => {
        const ctx = ref.current?.getContext('2d');
        const face = (back ? backFace(card, photos) : null) ?? frontFace(card, photos);
        if (ctx) drawPicture(ctx, face.picture, k);
      }),
    [card, back, photos, tick, k],
  );
  return (
    <canvas
      ref={ref}
      width={Math.round(w * k)}
      height={Math.round(h * k)}
      aria-hidden
      className={cn('block h-auto max-h-full max-w-full', className)}
    />
  );
}

export interface DesignChoice {
  value: string;
  label: string;
  design: Design;
}
/** 用同一張卡的內容，把好幾種外觀畫出來讓人選 */
export function DesignChoices({
  card,
  choices,
  value,
  onPick,
  photos,
  label,
  min = 104,
  testId,
  after,
}: {
  card: Card;
  choices: readonly DesignChoice[];
  value: string | null;
  onPick: (c: DesignChoice) => void;
  photos: Photos;
  label: string;
  min?: number;
  testId?: string;
  after?: (c: DesignChoice) => ReactNode;
}) {
  const made = useMemo(
    () => choices.map((c) => ({ ...c, card: { ...card, design: c.design } })),
    [card, choices],
  );
  const fonts = useMemo(() => {
    const all = new Map<string, readonly [string, number]>();
    for (const c of choices) {
      const l = lookOf(c.design);
      for (const f of [l.title, l.body]) all.set(`${f.family}-${f.weight}`, [f.family, f.weight]);
    }
    return [...all.values()];
  }, [choices]);
  const tick = usePictureFonts(fonts, cardText(card));
  return (
    <fieldset
      aria-label={label}
      data-testid={testId}
      className="m-0 grid min-w-0 gap-2 border-0 p-0"
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}
    >
      {made.map((c) => (
        <div key={c.value} className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            aria-pressed={c.value === value}
            onClick={() => onPick(c)}
            className="flex min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1 text-left text-fg hover:border-accent focus-visible:focus-ring aria-pressed:border-accent aria-pressed:ring-1 aria-pressed:ring-accent"
          >
            <span className="flex min-h-0 flex-1 items-center justify-center">
              <CardThumb card={c.card} photos={photos} tick={tick} />
            </span>
            <span className="truncate text-xs">{c.label}</span>
          </button>
          {after?.(c)}
        </div>
      ))}
    </fieldset>
  );
}
