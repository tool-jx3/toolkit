/** 兩張圖：一週的訓練表（A4 直的，可以印）、一個動作的進步圖。純資料，Node 也能用。 */
import { estimateTextWidth, type Picture, type Shape } from '@/core/vector';
import { type Bitmap, circle, fitSize, line, path, rect, text } from '@/core/vector/kit';
import { type Clip, clipOf } from '../catalog';
import { bySeconds, dayName, type Entry, lastOf, type PlanDoc, type Point } from './model';
import { doseOf, doseText, type Item, REST } from './program';
import { GOAL_LABEL, KIT_LABEL, S } from './strings';
import { startFor, toUnit, type Unit, weightText } from './weights';

export const A4 = { width: 210, height: 297 };
const W = 1240;
const H = 1754;
const INK = '#1f2430';
const SOFT = '#5c6475';
const RULE = '#d5d9e2';
const TILE = '#eef1f6';
const BLUE = '#2a78d6';

export type Thumbs = ReadonlyMap<string, Bitmap>;

/** 份量：自己改過的優先 */
export const itemDose = (x: Item, c: Clip, d: Pick<PlanDoc, 'goal'>): string =>
  x.own.trim() || doseText(c, d.goal);
export const entryText = (e: Entry, unit: Unit): string => {
  const c = clipOf(e.clip)!;
  if (bySeconds(c)) return `${e.kg ? `${weightText(e.kg, unit)}，` : ''}${e.n} 秒`;
  return e.kg ? `${weightText(e.kg, unit)} × ${e.n}` : `${e.n} 下`;
};
/** 表上灰色的小字：上次做多少，沒做過就寫從多重開始 */
export function noteOf(x: Item, c: Clip, d: PlanDoc): string {
  const last = lastOf(d.log, x.clip);
  if (last) return `上次 ${entryText(last, d.unit)}`;
  const start = d.hints ? startFor(c, d.me, d.unit) : null;
  return start ? `從 ${start} ${d.unit} 開始試` : '';
}

/* ---------- 一週的表 ---------- */

/** 圖放進格子裡，不裁切 */
function contain(img: Bitmap, x: number, y: number, w: number, h: number): Shape {
  const k = Math.min(w / img.width, h / img.height);
  const [iw, ih] = [img.width * k, img.height * k];
  return {
    type: 'image',
    source: img.source,
    x: x + (w - iw) / 2,
    y: y + (h - ih) / 2,
    w: iw,
    h: ih,
  };
}
function row(
  x: Item,
  d: PlanDoc,
  thumbs: Thumbs,
  [left, top, w, h]: readonly [number, number, number, number],
): Shape[] {
  const c = clipOf(x.clip);
  if (!c) return [];
  const pad = Math.min(8, h * 0.08);
  const th = h - pad * 2;
  const tw = d.pictures ? Math.min(th * 1.45, w * 0.24) : 0;
  const { sets } = doseOf(c, d.goal);
  /* 做完一組打一個勾；整段做的（跑步…）一格 */
  const boxes = Math.min(5, sets);
  const box = Math.min(28, h * 0.32);
  const right = left + w - boxes * (box + 7) + 7;
  const from = left + tw + (tw ? 16 : 0);
  const room = right - from - 14;
  const big = Math.min(28, h * 0.32);
  const small = Math.min(19, h * 0.24);
  const note = noteOf(x, c, d);
  const dose = `${itemDose(x, c, d)}${note ? `　${note}` : ''}`;
  const img = thumbs.get(c.id);
  return [
    ...(tw ? [rect(left, top + pad, tw, th, { fill: TILE, radius: 8 })] : []),
    ...(tw && img ? [contain(img, left, top + pad, tw, th)] : []),
    text(c.name, from, top + h / 2 - big * 0.18, fitSize(c.name, big, room, 11), {
      fill: INK,
      weight: 700,
    }),
    text(dose, from, top + h / 2 + small * 1.12, fitSize(dose, small, room, 10), { fill: SOFT }),
    ...Array.from({ length: boxes }, (_, i) =>
      rect(right + i * (box + 7), top + (h - box) / 2, box, box, {
        stroke: '#8a92a3',
        width: 2,
        radius: 4,
      }),
    ),
    line(left, top + h, left + w, top + h, { stroke: RULE, width: 1 }),
  ];
}
export function weekPicture(d: PlanDoc, thumbs: Thumbs = new Map()): Picture {
  const items: Shape[] = [];
  const M = 60;
  const title = d.title.trim() || '一週的訓練表';
  items.push(
    text(title, M, 96, fitSize(title, 46, 720, 24), { fill: INK, weight: 800 }),
    text(`一週 ${d.days} 天・${KIT_LABEL[d.kit]}・${GOAL_LABEL[d.goal]}`, W - M, 94, 24, {
      fill: SOFT,
      anchor: 'end',
    }),
  );
  const wide = d.plan.length <= 3;
  const cols = wide ? 1 : 2;
  const rows = Math.ceil(d.plan.length / cols);
  const gap = 28;
  const top = 136;
  const bottom = H - 150;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const ch = (bottom - top - gap * (rows - 1)) / rows;
  d.plan.forEach((day, i) => {
    const x = M + (i % cols) * (cw + gap);
    const y = top + Math.floor(i / cols) * (ch + gap);
    const head = 54;
    items.push(
      rect(x, y, cw, ch, { stroke: RULE, width: 2, radius: 14 }),
      path(
        `M${x} ${y + head}V${y + 14}Q${x} ${y} ${x + 14} ${y}H${x + cw - 14}Q${x + cw} ${y} ${x + cw} ${y + 14}V${y + head}Z`,
        { fill: INK },
      ),
      text(dayName(day, i), x + 20, y + 36, 25, { fill: '#ffffff', weight: 700 }),
      text('日期', x + cw - 190, y + 35, 18, { fill: '#c9cedb' }),
      line(x + cw - 145, y + 38, x + cw - 20, y + 38, { stroke: '#c9cedb', width: 1.5 }),
    );
    /* 一天一整列的時候，動作排成左右兩排 */
    const inner = wide ? 2 : 1;
    const colW = (cw - 40 - (inner - 1) * 36) / inner;
    const perCol = Math.max(wide ? 3 : 6, Math.ceil(day.items.length / inner));
    const rh = Math.min(126, (ch - head - 16) / perCol);
    day.items.forEach((item, k) => {
      const col = Math.floor(k / perCol);
      items.push(
        ...row(item, d, thumbs, [
          x + 20 + col * (colW + 36),
          y + head + 6 + (k % perCol) * rh,
          colW,
          rh,
        ]),
      );
    });
    if (!day.items.length)
      items.push(text('這一天沒有排動作', x + 20, y + head + 44, 20, { fill: SOFT }));
  });
  const foot = [
    '先暖身 5 分鐘；兩次練同一個地方，中間隔一天以上。能做到最多的下數、姿勢還穩，下次再加一點重量。',
    REST[d.goal],
    S.care,
  ];
  items.push(
    ...foot.map((t, i) =>
      text(t, M, H - 104 + i * 30, fitSize(t, 20, W - M * 2, 12), { fill: SOFT }),
    ),
  );
  return { width: W, height: H, background: '#ffffff', items };
}

/* ---------- 進步圖 ---------- */

const PW = 1200;
const PH = 720;
/** 好讀的刻度：1、2、5 的倍數，三到六條 */
export function ticksOf(lo: number, hi: number): number[] {
  const span = Math.max(hi - lo, 1);
  const raw = span / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * power).find((s) => s >= raw)!;
  const from = Math.max(0, Math.floor(lo / step) * step);
  const out: number[] = [];
  for (let v = from; ; v += step) {
    out.push(Math.round(v * 100) / 100);
    if (v >= hi && out.length > 1) break;
  }
  return out;
}
const DAY = 86_400_000;
const timeOf = (date: string) => Date.parse(`${date}T00:00:00Z`);
const short = (date: string) =>
  date.slice(5).replace('-0', '-').replace(/^0/, '').replace('-', '/');

export function progressPicture(c: Clip, points: readonly Point[], unit: Unit): Picture {
  const weighted = !bySeconds(c) && points.some((p) => p.entry.kg > 0);
  const what = weighted
    ? `大約最多能舉多重（只做一下，${unit}）`
    : bySeconds(c)
      ? '一組最久幾秒'
      : '一組最多幾下';
  const items: Shape[] = [
    text(c.name, 60, 84, fitSize(c.name, 42, 1080, 20), { fill: INK, weight: 800 }),
    ...(points.length ? [text(`${what}，每天取最好的一組`, 60, 126, 24, { fill: SOFT })] : []),
  ];
  const out = { width: PW, height: PH, background: '#ffffff', items };
  if (!points.length) {
    items.push(
      text('還沒有這個動作的紀錄', PW / 2, 400, 32, { fill: INK, weight: 700, anchor: 'middle' }),
      text('記下第一組，這裡就會開始畫圖。', PW / 2, 448, 24, { fill: SOFT, anchor: 'middle' }),
    );
    return out;
  }
  const values = points.map((p) => (weighted ? toUnit(p.score, unit) : p.score));
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  const space = Math.max((hi - lo) * 0.15, hi * 0.05, 1);
  const ticks = ticksOf(Math.max(0, lo - space), hi + space);
  const box = { l: 130, r: PW - 90, t: 180, b: PH - 90 };
  const [bottom, top] = [ticks[0]!, ticks.at(-1)!];
  const y = (v: number) => box.b - ((v - bottom) / (top - bottom)) * (box.b - box.t);
  const first = timeOf(points[0]!.date);
  const span = Math.max(timeOf(points.at(-1)!.date) - first, DAY);
  const x = (date: string) =>
    points.length === 1
      ? (box.l + box.r) / 2
      : box.l + 30 + ((timeOf(date) - first) / span) * (box.r - box.l - 60);
  for (const v of ticks)
    items.push(
      line(box.l, y(v), box.r, y(v), { stroke: v === bottom ? '#9aa2b1' : '#e6e9ef', width: 1.5 }),
      text(String(v), box.l - 16, y(v) + 8, 22, { fill: SOFT, anchor: 'end' }),
    );
  /* 日期：太擠的就跳過，頭尾一定有 */
  let used = -1e9;
  const end = x(points.at(-1)!.date);
  points.forEach((p, i) => {
    const at = x(p.date);
    const last = i === points.length - 1;
    if (!last && (at - used < 90 || end - at < 90)) return;
    used = at;
    items.push(text(short(p.date), at, box.b + 36, 22, { fill: SOFT, anchor: 'middle' }));
  });
  const spots = points.map((p, i) => [x(p.date), y(values[i]!)] as const);
  if (spots.length > 1)
    items.push(
      path(`M${spots.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}`, {
        stroke: BLUE,
        width: 4,
        join: 'round',
        cap: 'round',
      }),
    );
  if (spots.length <= 60)
    for (const [a, b] of spots)
      items.push(circle(a, b, 8, { fill: BLUE, stroke: '#ffffff', width: 3 }));
  /* 只標最好的與最近的一次 */
  const best = values.indexOf(hi);
  const name = (v: number) => (weighted ? `${v} ${unit}` : `${v} ${bySeconds(c) ? '秒' : '下'}`);
  const tag = (i: number, t: string) => {
    const [a, b] = spots[i]!;
    const half = estimateTextWidth(t, 24) / 2;
    items.push(
      text(t, Math.min(Math.max(a, box.l + half), PW - 30 - half), b - 24, 24, {
        fill: INK,
        weight: 700,
        anchor: 'middle',
      }),
    );
  };
  tag(best, `最好 ${name(hi)}`);
  const last = spots.length - 1;
  if (last !== best && Math.abs(spots[last]![0] - spots[best]![0]) > 220)
    tag(last, `最近 ${name(values[last]!)}`);
  return out;
}

/* ---------- 文字 ---------- */

export function planText(d: PlanDoc): string {
  const days = d.plan.map((day, i) =>
    [
      `【${dayName(day, i)}】`,
      ...day.items.map((x) => {
        const c = clipOf(x.clip)!;
        const note = noteOf(x, c, d);
        return `・${c.name}　${itemDose(x, c, d)}${note ? `（${note}）` : ''}`;
      }),
    ].join('\n'),
  );
  return [
    `${d.title.trim() || '一週的訓練表'}（一週 ${d.days} 天・${KIT_LABEL[d.kit]}・${GOAL_LABEL[d.goal]}）`,
    ...days,
    REST[d.goal],
  ].join('\n\n');
}
