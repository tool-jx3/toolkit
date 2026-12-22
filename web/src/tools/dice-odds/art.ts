/** 機率圖。圖表的畫法：一條用柱、兩條以上用線；顏色跟著格子走，拿掉一條時其他的不變色 */
import { type LevelOdds, successOdds } from '@/core/coc';
import type { Picture, Shape } from '@/core/vector';
import { circle, fitSize, line, path, rect, text } from '@/core/vector/kit';
import type { OddsDoc } from './model';
import { atLeast, atMost, type Dist, percent, type Stats } from './odds';
import { LEVEL_LABEL } from './strings';

/** 白底上驗證過的四色（色弱也分得開），順序固定 */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const INK = '#191919';
const SOFT = '#666666';
const GRID = '#e7e7e7';
export interface Series {
  slot: number;
  name: string;
  expr: string;
  dist: Dist;
  stats: Stats;
}
export const PLOT = { x: 86, y: 150, w: 1080, h: 420 };
export const SIZE = { w: 1200, h: 760 };
export interface Scale {
  min: number;
  max: number;
  /** 最高的刻度（0～1） */
  top: number;
  /** 一格多寬（單一算式的柱子） */
  slot: number;
}
export const valueAt = (s: Series, x: number, view: OddsDoc['view']): number =>
  view === 'each'
    ? (s.dist.get(x) ?? 0)
    : view === 'least'
      ? atLeast(s.dist, x)
      : atMost(s.dist, x);
export function scaleOf(list: readonly Series[], view: OddsDoc['view']): Scale {
  const min = Math.min(...list.map((s) => s.stats.shown[0]));
  const max = Math.max(...list.map((s) => s.stats.shown[1]));
  let top = 1;
  if (view === 'each') {
    const peak = Math.max(...list.flatMap((s) => [...s.dist.values()]));
    const step =
      [0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2].find((v) => v * 5 >= peak) ?? 0.25;
    top = step * Math.ceil(peak / step - 1e-9);
  }
  return { min, max, top, slot: PLOT.w / (max - min + 1) };
}
export const xOf = (k: Scale, v: number): number => PLOT.x + (v - k.min + 0.5) * k.slot;
const yOf = (k: Scale, p: number): number => PLOT.y + PLOT.h * (1 - p / k.top);
const VIEW_TITLE = {
  each: '骰出每個結果的機率',
  least: '骰出至少這麼多的機率',
  most: '骰出最多這麼多的機率',
};

export function oddsPicture(
  list: readonly Series[],
  view: OddsDoc['view'],
  target: number,
): Picture {
  const items: Shape[] = [rect(0, 0, SIZE.w, SIZE.h, { fill: '#ffffff' })];
  items.push(text(VIEW_TITLE[view], 40, 50, 30, { fill: INK, weight: 700 }));
  if (!list.length) return { width: SIZE.w, height: SIZE.h, items };
  const k = scaleOf(list, view);
  /* 圖例：兩條以上才要 */
  let lx = 40;
  if (list.length > 1)
    for (const s of list) {
      const label = s.name;
      items.push(
        line(lx, 100, lx + 26, 100, { stroke: SERIES[s.slot]!, width: 3 }),
        circle(lx + 13, 100, 5, { fill: SERIES[s.slot]! }),
        text(label, lx + 36, 100, 20, { fill: INK }),
      );
      lx += 66 + [...label].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 20 : 11.5), 0);
    }
  else
    items.push(
      text(`${list[0]!.name}　平均 ${list[0]!.stats.mean.toFixed(2)}`, 40, 100, 20, { fill: SOFT }),
    );
  /* 格線與刻度 */
  const ticks =
    view === 'each'
      ? Math.min(
          5,
          Math.max(
            2,
            Math.round(
              k.top /
                ([0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2].find(
                  (v) => v * 5 >= k.top - 1e-9,
                ) ?? 0.25),
            ),
          ),
        )
      : 4;
  for (let i = 0; i <= ticks; i++) {
    const p = (k.top * i) / ticks;
    const y = yOf(k, p);
    items.push(
      line(PLOT.x, y, PLOT.x + PLOT.w, y, { stroke: i ? GRID : '#c2c2c2', width: 1 }),
      text(`${+(p * 100).toFixed(2)}%`, PLOT.x - 12, y, 18, { anchor: 'end', fill: SOFT }),
    );
  }
  const n = k.max - k.min + 1;
  const every =
    [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((v) => n / v <= 22) ??
    Math.ceil(n / 20);
  for (let v = Math.ceil(k.min / every) * every; v <= k.max; v += every)
    items.push(
      text(String(v), xOf(k, v), PLOT.y + PLOT.h + 24, 18, { anchor: 'middle', fill: SOFT }),
    );
  /* 目標：虛線放在柱子後面，不擋資料 */
  if (target >= k.min && target <= k.max) {
    const x = xOf(k, target) - (view === 'most' ? -0.5 : 0.5) * k.slot;
    const right = x > PLOT.x + PLOT.w * 0.75;
    items.push(
      line(x, PLOT.y - 16, x, PLOT.y + PLOT.h, { stroke: SOFT, width: 1.5, dash: [6, 5] }),
      text(`目標 ${target}`, x + (right ? -8 : 8), PLOT.y - 14, 18, {
        anchor: right ? 'end' : 'start',
        fill: INK,
        weight: 700,
      }),
    );
  }
  if (list.length === 1) {
    const s = list[0]!;
    const w = Math.max(1, Math.min(24, k.slot - 2));
    let on = '';
    for (let v = k.min; v <= k.max; v++) {
      const p = valueAt(s, v, view);
      if (p <= 0) continue;
      const [x, y, b] = [xOf(k, v) - w / 2, yOf(k, p), PLOT.y + PLOT.h];
      const r = Math.min(4, w / 2, b - y);
      on += `M${x} ${b}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${b}Z`;
    }
    items.push(path(on, { fill: SERIES[s.slot]! }));
  } else {
    for (const s of list) {
      const pts: [number, number][] = [];
      const [a, b] = view === 'each' ? s.stats.shown : [k.min, k.max];
      for (let v = a; v <= b; v++) pts.push([xOf(k, v), yOf(k, valueAt(s, v, view))]);
      const color = SERIES[s.slot]!;
      items.push(
        path(pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), {
          stroke: color,
          width: 2,
          join: 'round',
        }),
      );
      if (k.slot >= 14)
        for (const [x, y] of pts)
          items.push(circle(x, y, 6, { fill: '#ffffff' }), circle(x, y, 4, { fill: color }));
    }
  }
  /* 底下：每個算式的摘要 */
  const cw = (SIZE.w - 80) / list.length;
  list.forEach((s, i) => {
    const x = 40 + i * cw;
    items.push(
      rect(x, 638, 4, 92, { fill: SERIES[s.slot]!, radius: 2 }),
      text(s.name, x + 16, 652, fitSize(s.name, 20, cw - 40), { fill: INK, weight: 700 }),
      text(
        `平均 ${s.stats.mean.toFixed(2)}・中位 ${s.stats.q[1]}`,
        x + 16,
        684,
        fitSize('平均 00.00・中位 000', 18, cw - 40),
        { fill: SOFT },
      ),
      text(
        `${view === 'most' ? `${target} 以下` : `${target} 以上`} ${percent(view === 'most' ? atMost(s.dist, target) : atLeast(s.dist, target))}`,
        x + 16,
        715,
        21,
        { fill: INK, weight: 700 },
      ),
    );
  });
  return { width: SIZE.w, height: SIZE.h, items };
}

/* ---------- CoC：成功程度的分段橫條（同一個色相由深到淺，失敗是灰的） ---------- */
export const LEVEL_ORDER = ['critical', 'extreme', 'hard', 'regular', 'failure', 'fumble'] as const;
export const LEVEL_COLOR: Record<(typeof LEVEL_ORDER)[number], string> = {
  critical: '#0b3f7d',
  extreme: '#1f66bb',
  hard: '#4d94e3',
  regular: '#9cc6f5',
  failure: '#d9d9d9',
  fumble: '#8c8c8c',
};
export const BONUS_LABEL: Record<number, string> = {
  [-2]: '懲罰骰 2 顆',
  [-1]: '懲罰骰 1 顆',
  0: '一般',
  1: '獎勵骰 1 顆',
  2: '獎勵骰 2 顆',
};
export function cocPicture(
  skill: number,
  rows: readonly { bonus: number; levels: LevelOdds }[],
  now: number,
): Picture {
  const W = 1200;
  const H = 150 + rows.length * 82 + 60;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#ffffff' }),
    text(`技能值 ${skill} 的檢定`, 40, 50, 30, { fill: INK, weight: 700 }),
  ];
  let lx = 40;
  for (const l of LEVEL_ORDER) {
    items.push(
      rect(lx, 90, 20, 20, { fill: LEVEL_COLOR[l], radius: 4 }),
      text(LEVEL_LABEL[l], lx + 28, 101, 19, { fill: INK }),
    );
    lx += 52 + LEVEL_LABEL[l].length * 20;
  }
  const [x0, w] = [190, 860];
  rows.forEach(({ bonus, levels }, i) => {
    const y = 146 + i * 82;
    items.push(
      text(BONUS_LABEL[bonus] ?? '', x0 - 16, y + 22, 20, {
        anchor: 'end',
        fill: INK,
        weight: bonus === now ? 700 : 400,
      }),
    );
    let x = x0;
    for (const l of LEVEL_ORDER) {
      const v = levels[l] * w;
      if (v > 2.5)
        items.push(rect(x, y, v - 2, 44, { fill: LEVEL_COLOR[l], radius: Math.min(3, v / 4) }));
      if (v > 66)
        items.push(
          text(percent(levels[l]), x + v / 2 - 1, y + 23, 18, {
            anchor: 'middle',
            fill: l === 'regular' || l === 'failure' ? INK : '#ffffff',
          }),
        );
      x += v;
    }
    items.push(
      text(percent(successOdds(levels)), x0 + w + 14, y + 16, 24, { fill: INK, weight: 700 }),
      text('成功', x0 + w + 14, y + 40, 16, { fill: SOFT }),
    );
  });
  return { width: W, height: H, items };
}
