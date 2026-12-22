/** 範本與招牌種類的縮圖：用同一套畫法畫小張的，一張一張排隊畫，不擋住頁面。 */
import { useCallback, useEffect, useState } from 'react';
import { LoopThumb } from '@/ui';
import type { Canvas } from './draw/kit';
import type { Doc, Kind } from './model';
import { SAMPLES } from './samples';
import { Painter, paintSteps, planScene, type Scene } from './scene';
import { lettersOf, run, stillLevels } from './session';

const W = 320;
const H = 180;

const done = new Map<string, Canvas>();
const waiting = new Map<string, Promise<void>>();
let queue: Promise<void> = Promise.resolve();

/** 縮圖的代號：範本的 id，或「near:」＋id（靠近看上面一截，只留店名） */
const NEAR = 'near:';

async function draw(d: Doc, close: boolean): Promise<Canvas> {
  const { name, small } = await lettersOf(d);
  const plan = planScene(
    close ? { ...d, icon: 'none', sub: '', notes: '' } : { ...d, margin: 12 },
    name.letters,
    small.letters,
    W / H,
    close,
  );
  const never = () => false;
  const scene = await run(new Painter().steps(plan, W / plan.width), never);
  return (await run(paintSteps(scene as Scene, stillLevels), never)) as Canvas;
}

function request(id: string): Promise<void> {
  let p = waiting.get(id);
  if (!p) {
    const close = id.startsWith(NEAR);
    const d = SAMPLES.find((s) => s.id === (close ? id.slice(NEAR.length) : id))?.doc;
    /* 字型一起載，畫的時候一張一張來 */
    const fonts = d ? lettersOf(d).catch(() => null) : null;
    p = queue.then(async () => {
      await fonts;
      if (d) done.set(id, await draw(d, close));
      await new Promise((r) => setTimeout(r, 0));
    });
    queue = p.catch(() => undefined);
    waiting.set(id, p);
  }
  return p;
}

const NIGHT = '#17171f';

function paint(ctx: CanvasRenderingContext2D, c: Canvas | undefined): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  if (!c) return;
  /* 填滿格子，多的裁掉 */
  const f = Math.max(w / c.width, h / c.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, (w - c.width * f) / 2, (h - c.height * f) / 2, c.width * f, c.height * f);
}

export function SampleThumb({ id }: { id: string }) {
  const [ready, setReady] = useState(() => done.has(id));
  useEffect(() => {
    let live = true;
    request(id).then(
      () => live && setReady(true),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [id]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => paint(ctx, ready ? done.get(id) : undefined),
    [id, ready],
  );
  return (
    <span className="block size-full" data-thumb={ready ? 'ready' : 'waiting'}>
      <LoopThumb width={W} height={H} draw={draw} playing={false} className="size-full" />
    </span>
  );
}

/** 每種招牌用哪個範本當縮圖（側掛很長，靠近看才看得清楚） */
const KIND_SAMPLE: Record<Kind, string> = {
  enamel: 'books',
  lightbox: 'coffee',
  side: `${NEAR}photo`,
  neon: 'bar',
  wood: 'inn',
  noren: 'bath',
  lantern: 'izakaya',
  awning: 'diner',
};

/** 給 ThumbChoice 的畫法：縮圖好一張，draw 就換一個新的，畫面跟著更新；count＝好了幾張 */
export function useKindThumbs(): {
  draw: (ctx: CanvasRenderingContext2D, kind: Kind) => void;
  count: number;
} {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let live = true;
    for (const id of Object.values(KIND_SAMPLE))
      request(id).then(
        () => live && setCount((n) => n + 1),
        () => undefined,
      );
    return () => {
      live = false;
    };
  }, []);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, kind: Kind) =>
      paint(ctx, count ? done.get(KIND_SAMPLE[kind]) : undefined),
    [count],
  );
  return { draw, count };
}
