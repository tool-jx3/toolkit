/** 停住的圖（規格 3.8）：每個角度排三列對照、繞一圈、切開設定圖、設定圖的高度線 */
import type { Picture, Shape } from '@/core/vector';
import { canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import { windowOf } from './engine';
import type { SheetDoc, SheetView } from './model';
import { DIFF, paintMixed, shotOf, snap } from './overlay';
import type { Plate, Sheet } from './plates';
import { HIGH, LOW, nameOfYaw } from './space';
import type { Work } from './useWork';

const INK = '#3a3a44';
const SOFT = '#7a7f8a';
const PAPER = '#ffffff';
const text = (
  x: number,
  y: number,
  t: string,
  size = 18,
  more: Partial<Extract<Shape, { type: 'text' }>> = {},
): Shape => ({ type: 'text', x, y, text: t, size, fill: INK, anchor: 'middle', ...more });

export const nameOfView = (v: SheetView): string => nameOfYaw(v.yaw);

/** 上：設定圖；中：模型；下：差在哪裡 */
export function anglesPicture(d: SheetDoc, w: Work): Picture {
  const { list, frame } = w.plates;
  const H = 420;
  const W = Math.round((H * 2 * frame.half) / (HIGH - LOW));
  const left = 96;
  const top = 44;
  const gap = 8;
  const win = windowOf(frame.half);
  const items: Shape[] = [];
  const rows = ['設定圖', '模型', '差在哪裡'];
  rows.forEach((r, i) => {
    items.push(text(left / 2, top + i * (H + gap) + H / 2, r, 18, { weight: 700 }));
  });
  list.forEach((p, i) => {
    const x = left + i * (W + gap);
    items.push(text(x + W / 2, 24, nameOfView(p.view), 18, { weight: 700 }));
    const model = snap(shotOf(d, win, W * 2, H * 2, { yaw: p.view.yaw }));
    const diff = canvasOf(W * 2, H * 2);
    paintMixed(penFor(diff), diff.width, diff.height, {
      model,
      plate: p,
      half: frame.half,
      win,
      overlay: 'diff',
      mix: 50,
      line: d.line,
    });
    [p.canvas, model, diff].forEach((c, r) => {
      const y = top + r * (H + gap);
      items.push(
        { type: 'rect', x, y, w: W, h: H, fill: '#f6f7f9', radius: 6 },
        { type: 'image', source: c, x, y, w: W, h: H },
      );
    });
    const s = w.scores.get(p.view.id);
    if (s)
      items.push(
        text(x + W / 2, top + 3 * (H + gap) + 16, `重疊 ${(s.overlap * 100).toFixed(1)}%`, 17, {
          weight: 700,
        }),
      );
  });
  const width = left + Math.max(1, list.length) * (W + gap);
  const y = top + 3 * (H + gap) + 48;
  items.push(
    { type: 'rect', x: left, y: y - 9, w: 18, h: 18, radius: 4, fill: DIFF.more },
    text(left + 26, y, '模型多出來', 16, { anchor: 'start', fill: SOFT }),
    { type: 'rect', x: left + 140, y: y - 9, w: 18, h: 18, radius: 4, fill: DIFF.less },
    text(left + 166, y, '模型少了', 16, { anchor: 'start', fill: SOFT }),
  );
  return { width, height: y + 24, background: PAPER, items };
}

const TURN: Record<SheetDoc['turn'], { n: number; cols: number; pitch: number }> = {
  eight: { n: 8, cols: 4, pitch: 0 },
  sixteen: { n: 16, cols: 8, pitch: 0 },
  below: { n: 8, cols: 4, pitch: -35 },
  above: { n: 8, cols: 4, pitch: 50 },
};
export const turnShots = (d: SheetDoc): { yaw: number; pitch: number; label: string }[] => {
  const { n, pitch } = TURN[d.turn];
  return Array.from({ length: n }, (_, i) => {
    const yaw = (i * 360) / n;
    return { yaw, pitch, label: `${Math.round(yaw)}°` };
  });
};
/** 繞一圈排成一張 */
export function turnPicture(
  d: SheetDoc,
  w: Work,
  pose: string,
  marks: Float32Array | null,
): Picture {
  const { half } = w.plates.frame;
  const { cols, pitch } = TURN[d.turn];
  const list = turnShots(d);
  const H = 400;
  /* 從上下看時會比較寬 */
  const k = pitch || pose ? 1.18 : 1;
  const base = windowOf(half);
  const mid = (LOW + HIGH) / 2;
  const win = {
    x0: base.x0 * k,
    x1: base.x1 * k,
    y0: mid + (LOW - mid) * k,
    y1: mid + (HIGH - mid) * k,
  };
  const W = Math.round((H * 2 * half) / (HIGH - LOW));
  const gap = 8;
  const items = list.flatMap((s, i): Shape[] => {
    const x = gap + (i % cols) * (W + gap);
    const y = gap + Math.floor(i / cols) * (H + 34);
    return [
      { type: 'rect', x, y, w: W, h: H, radius: 6, fill: '#f6f7f9' },
      {
        type: 'image',
        source: snap(shotOf(d, win, W * 2, H * 2, { yaw: s.yaw, pitch: s.pitch, pose, marks })),
        x,
        y,
        w: W,
        h: H,
      },
      text(x + W / 2, y + H + 16, s.label, 16, { fill: SOFT }),
    ];
  });
  return {
    width: gap + cols * (W + gap),
    height: gap + Math.ceil(list.length / cols) * (H + 34),
    background: PAPER,
    items,
  };
}

/** 對齊好的設定圖：同一條地面、每 10% 身高一條線 */
export function linesPicture(w: Work): Picture {
  const { list, frame } = w.plates;
  const H = 640;
  const W = Math.round((H * 2 * frame.half) / (HIGH - LOW));
  const left = 58;
  const top = 44;
  const width = left + Math.max(1, list.length) * W + 12;
  const yOf = (v: number) => top + ((HIGH - v) / (HIGH - LOW)) * H;
  const items: Shape[] = [];
  for (let i = 0; i <= 10; i++) {
    const y = yOf(i / 10);
    const main = i % 5 === 0;
    items.push(
      {
        type: 'path',
        d: `M${left} ${y}H${width - 8}`,
        stroke: main ? '#9aa1ad' : '#dfe3e8',
        width: main ? 1.5 : 1,
      },
      text(left - 8, y, `${i * 10}%`, 14, { anchor: 'end', fill: SOFT }),
    );
  }
  list.forEach((p, i) => {
    const x = left + i * W;
    const cx = x + W / 2;
    items.push(
      { type: 'path', d: `M${cx} ${top}V${top + H}`, stroke: '#c9d6ee', width: 1, dash: [6, 5] },
      { type: 'image', source: p.canvas, x, y: top, w: W, h: H },
      text(cx, 24, nameOfView(p.view), 18, { weight: 700 }),
    );
  });
  /* 矛盾的地方框出來 */
  for (const q of w.pairs) {
    if (!q.spot || q.match > 0.97) continue;
    for (const id of [q.a, q.b]) {
      const i = list.findIndex((p) => p.view.id === id);
      if (i < 0) continue;
      const y = yOf(q.spot.high);
      items.push({
        type: 'rect',
        x: left + i * W + 6,
        y: y - 3,
        w: W - 12,
        h: yOf(q.spot.low) - y + 6,
        radius: 6,
        stroke: '#e5484d',
        width: 2.5,
      });
    }
  }
  return { width, height: top + H + 12, background: PAPER, items };
}

/** 原圖與切開的範圍 */
export function cutPicture(s: Sheet, views: readonly SheetView[], image: string | null): Picture {
  const [w, h] = [s.canvas.width / s.k, s.canvas.height / s.k];
  const u = Math.max(w, h) / 1400;
  const items: Shape[] = [{ type: 'image', source: s.canvas, x: 0, y: 0, w, h }];
  views.forEach((v) => {
    if ((v.image?.id ?? null) !== image) return;
    const { rect: r } = v;
    items.push(
      { type: 'rect', ...r, stroke: '#3e8ef7', width: 2 * u, radius: 6 * u },
      {
        type: 'path',
        d: `M${v.cx} ${r.y}V${r.y + r.h}`,
        stroke: '#ff2e88',
        width: 1.6 * u,
        dash: [9 * u, 7 * u],
      },
      {
        type: 'path',
        d: `M${r.x} ${v.top}H${r.x + r.w}`,
        stroke: '#19a974',
        width: 1.6 * u,
        dash: [9 * u, 7 * u],
      },
      { type: 'path', d: `M${r.x} ${v.foot}H${r.x + r.w}`, stroke: '#19a974', width: 1.6 * u },
      {
        type: 'text',
        x: r.x + 8 * u,
        y: r.y + 18 * u,
        text: nameOfView(v),
        size: 22 * u,
        weight: 700,
        fill: '#1f5fbf',
        anchor: 'start',
        stroke: '#ffffff',
        width: 5 * u,
      },
    );
  });
  return { width: Math.round(w), height: Math.round(h), background: PAPER, items };
}
/** 現在這個角度 */
export function stillPicture(
  d: SheetDoc,
  w: Work,
  o: { yaw: number; pitch: number; pose: string; marks: Float32Array | null },
  plate: Plate | null,
): Picture {
  const { half } = w.plates.frame;
  const H = 1200;
  const W = Math.round((H * 2 * half) / (HIGH - LOW));
  const win = windowOf(half);
  const c = canvasOf(W, H);
  paintMixed(penFor(c), W, H, {
    model: snap(shotOf(d, win, W, H, o)),
    plate,
    half,
    win,
    overlay: d.overlay,
    mix: d.mix,
    line: d.line,
  });
  return { width: W, height: H, items: [{ type: 'image', source: c, x: 0, y: 0, w: W, h: H }] };
}
