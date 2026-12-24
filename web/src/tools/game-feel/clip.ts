/** 示範變成動圖：同樣的時間畫出同樣的一格（照自動示範演一輪） */
import type { PictureClip } from '@/ui/PictureMotion';
import { makeKit } from './kit';
import type { Layout } from './model';
import { makeRunner } from './runner';
import type { Demo, Vals } from './types';

const HEAD = 34;
const GAP = 8;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function feelClip(d: Demo, values: Vals, layout: Layout, heads: boolean): PictureClip {
  const U = makeKit();
  const H = d.h ?? 180;
  const top = heads ? HEAD : 0;
  const lanes = d.lanes.length;
  const shown = lanes === 1 ? [0] : layout === 'on' ? [1] : [0, 1];
  const side = layout === 'side' && shown.length > 1;
  const width = side ? 640 * 2 + GAP : 640;
  const height = (top + H) * (side ? 1 : shown.length) + (side ? 0 : GAP * (shown.length - 1));
  /* 一步 1/120 秒；往前播就接著算，往回才從頭來 */
  let run: ReturnType<typeof makeRunner> | null = null;
  let at = 0;
  const seek = (t: number) => {
    const n = Math.round(Math.min(t, d.loop - 1 / 120) * 120);
    if (!run || n < at) {
      run = makeRunner(U, d, values, { lanes, loop: d.loop });
      at = 0;
    }
    /* 一次一步，累積的誤差才不會少走一步 */
    for (; at < n; at++) run.run(1 / 120);
    return run;
  };
  return {
    width,
    height,
    duration: d.loop,
    loop: false,
    frame: () => ({ width, height, items: [] }),
    render(raw: Ctx, t) {
      const c = raw as CanvasRenderingContext2D;
      const r = seek(t);
      U.box(c, 0, 0, width, height, 0, '#10131d');
      shown.forEach((lane, i) => {
        c.save();
        c.translate(side ? i * (640 + GAP) : 0, side ? 0 : i * (top + H + GAP));
        if (heads) {
          const [text, good] = r.say(lane);
          const on = lanes === 1 || lane === 1;
          U.text(
            c,
            lanes === 1 ? d.name : d.lanes[lane]!,
            12,
            23,
            on ? '#eef2fb' : '#aab3c8',
            17,
            'left',
            700,
          );
          const mark = good === undefined || good === null || !text ? '' : good ? '○ ' : '✕ ';
          const tone = !mark ? '#aab3c8' : good ? U.C.good : U.C.bad;
          U.text(c, `${mark}${text}`, 628, 23, tone, 15, 'right');
          c.translate(0, top);
        }
        r.draw(c, lane, 640, H);
        c.restore();
      });
    },
  };
}
