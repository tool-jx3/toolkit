/** 一張圖表：底、標題、圖例、圖；時間怎麼走。規格：docs/refactor/specs/chart-maker.md */
import { estimateTextWidth, type Picture, type Shape } from '@/core/vector';
import { circle, rect } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import {
  areaChart,
  barChart,
  emptyPlot,
  lineChart,
  raceChart,
  rowBarChart,
  slopeChart,
} from './axisCharts';
import type { ChartDoc, Kind } from './model';
import { colorOf, LOOK, pickCol, type Scene, sceneSize, tag, valueAt } from './paint';
import {
  heatmapChart,
  pieChart,
  radarChart,
  radialChart,
  treemapChart,
  waffleChart,
} from './roundCharts';
import { clamp, easeInOut } from './rules';

/** 換成真正的數字要多久（秒） */
export const MORPH = 1.6;
const DRAW: Record<Kind, (s: Scene) => Shape[]> = {
  bar: barChart,
  hbar: rowBarChart,
  race: raceChart,
  line: lineChart,
  area: areaChart,
  combo: barChart,
  pie: pieChart,
  radar: radarChart,
  radial: radialChart,
  waffle: waffleChart,
  treemap: treemapChart,
  slope: slopeChart,
  heatmap: heatmapChart,
};
export const durationOf = (d: Pick<ChartDoc, 'intro' | 'hold' | 'twist'>): number =>
  d.intro + (d.twist.on ? d.twist.wait + MORPH : 0) + d.hold;

/** 畫不出來的時候要說什麼；畫得出來是空的 */
export function problem(d: ChartDoc): string {
  if (d.kind === 'radar' && d.rows.length < 3) return '雷達圖至少要三列';
  if (d.kind === 'slope' && d.cols.length < 2) return '前後對照要有兩欄';
  if (d.kind === 'race' && d.cols.length < 2) return '長條競賽要有兩欄以上，一欄是一個時間';
  const single = ['pie', 'radial', 'waffle', 'treemap'].includes(d.kind);
  const cols = single ? [pickCol(d)] : d.cols;
  const values = cols.flatMap((c) => [...c.values, ...(d.twist.on ? c.after : [])]);
  if (values.every((v) => v === null)) return '還沒有數字';
  if (['pie', 'waffle', 'treemap'].includes(d.kind) && !cols[0]!.values.some((v) => (v ?? 0) > 0))
    return '要有大於 0 的數字';
  return '';
}

function legend(s: Scene, y: number, center: boolean): { items: Shape[]; height: number } {
  const { d, u } = s;
  const cols = ['bar', 'hbar', 'line', 'area', 'combo', 'radar'].includes(d.kind);
  if (!d.legend || !cols || (d.cols.length < 2 && !d.cols[0]!.name.trim()))
    return { items: [], height: 0 };
  const row = 30 * u;
  const gap = 26 * u;
  const lines: { i: number; w: number }[][] = [[]];
  let used = 0;
  d.cols.forEach((c, i) => {
    const w = Math.min(s.box.w, estimateTextWidth(c.name, 18 * u) + 26 * u);
    if (used && used + w > s.box.w) {
      lines.push([]);
      used = 0;
    }
    lines.at(-1)!.push({ i, w });
    used += w + gap;
  });
  const items = lines.flatMap((l, k) => {
    const total = l.reduce((a, b) => a + b.w + gap, -gap);
    let x = center ? s.W / 2 - total / 2 : s.box.x;
    return l.flatMap(({ i, w }) => {
      const at = x;
      x += w + gap;
      const cy = y + row * (k + 0.5);
      const c = d.cols[i]!;
      const color = colorOf(s, i);
      const thin = d.kind === 'line' || (d.kind === 'combo' && c.line);
      return [
        ...(thin
          ? [
              rect(at, cy - 2 * u, 18 * u, 4 * u, { fill: color, radius: 2 * u }),
              circle(at + 9 * u, cy, 5 * u, { fill: color }),
            ]
          : [rect(at + 2 * u, cy - 7 * u, 14 * u, 14 * u, { fill: color, radius: 3 * u })]),
        tag(s, c.name, at + 26 * u, cy, 18, { fill: s.look.ink, max: w - 24 * u }),
      ];
    });
  });
  return { items, height: row * lines.length + 6 * u };
}

export function chartAt(d: ChartDoc, t: number): Picture {
  const { W, H, u } = sceneSize(d);
  const look = LOOK[d.look];
  const [side, top, bottom] = look.pad;
  const start = d.intro + d.twist.wait;
  const q = d.twist.on ? clamp((t - start) / MORPH, 0, 1) : 0;
  const s: Scene = {
    d,
    look,
    W,
    H,
    u,
    p: clamp(t / d.intro, 0, 1),
    q,
    m: easeInOut(q),
    h: clamp((t - d.intro) / 0.5, 0, 1),
    box: { x: side * u, y: 0, w: W - side * 2 * u, h: 0 },
  };
  const center = !!look.center;
  const inset = d.look === 'news' ? 22 * u : 0;
  const x = center ? W / 2 : side * u + inset;
  const anchor = center ? 'middle' : 'start';
  const max = W - side * 2 * u - inset;
  const items: Shape[] = d.clear ? [] : look.back(W, H, u);
  /* 標題：換數字的時候，舊的淡出、新的淡入 */
  const swap = (a: string, b: string, y: number, size: number, p: object) => {
    const next = d.twist.on && b.trim() ? b : a;
    if (next === a) return [tag(s, a, x, y, size, { anchor, max, ...p })];
    return [[a, clamp(1 - q * 2, 0, 1)] as const, [next, clamp(q * 2 - 1, 0, 1)] as const].flatMap(
      ([v, o]) => (o > 0 ? [tag(s, v, x, y, size, { anchor, max, ...p, opacity: o })] : []),
    );
  };
  let y = top * u;
  if (d.title.trim() || (d.twist.on && d.twist.title.trim())) {
    items.push(...swap(d.title, d.twist.title, y + 22 * u, 38, { weight: 800 }));
    y += 48 * u;
  }
  if (d.sub.trim() || (d.twist.on && d.twist.note.trim())) {
    items.push(...swap(d.sub, d.twist.note, y + 13 * u, 20, { fill: look.muted }));
    y += 32 * u;
  }
  const key = legend(s, y + 4 * u, center);
  items.push(...key.items);
  y += key.height + 16 * u;
  s.box = { ...s.box, y, h: H - bottom * u - y };
  if (d.source.trim())
    items.push(
      tag(
        s,
        d.source,
        center ? W / 2 : side * u,
        H - (d.look === 'news' ? 24 : d.look === 'slide' ? 20 : center ? 46 : 38) * u,
        15,
        {
          anchor,
          fill: look.muted,
          max: W - side * 2 * u,
        },
      ),
    );
  const wrong = problem(d);
  items.push(...(wrong ? emptyPlot(s, wrong) : DRAW[d.kind](s)));
  return { width: W, height: H, items };
}
export const chartClip = (d: ChartDoc): PictureClip => {
  const { W, H } = sceneSize(d);
  return { width: W, height: H, duration: durationOf(d), loop: false, frame: (t) => chartAt(d, t) };
};
/** 停住的圖：公開的數字、真正的數字 */
export const publicPicture = (d: ChartDoc): Picture =>
  chartAt({ ...d, twist: { ...d.twist, on: false } }, d.intro + 1);
export const truePicture = (d: ChartDoc): Picture => chartAt(d, durationOf(d));

/** 複製成試算表用的文字（Tab 分開） */
export function tableText(d: ChartDoc, m: 0 | 1): string {
  return [
    ['', ...d.cols.map((c) => c.name)],
    ...d.rows.map((r, i) => [r.name, ...d.cols.map((c) => valueAt(d, c, i, m) ?? '')]),
  ]
    .map((l) => l.join('\t'))
    .join('\n');
}
