/** 有刻度的圖表：直條、橫條、折線、面積、直條＋折線、長條競賽、前後對照 */
import { estimateTextWidth, num, type Shape } from '@/core/vector';
import { circle, line, type Pt, path, rect } from '@/core/vector/kit';
import type { ChartDoc, Col } from './model';
import {
  barPath,
  callout,
  clip,
  colorOf,
  fade,
  fadeText,
  filled,
  glowing,
  marker,
  onColor,
  type Scene,
  show,
  tag,
  valueAt,
} from './paint';
import {
  type Box,
  clamp,
  curveTo,
  curveY,
  easeOut,
  grown,
  lerp,
  lineFloor,
  niceScale,
  ranks,
  revealRanges,
  type Scale,
  segments,
  smoothRanks,
  spread,
} from './rules';

interface Axis {
  min: number;
  max: number;
  /** 換數字的時候，舊的刻度淡出、新的淡入 */
  ticks: { v: number; opacity: number }[];
}
const isLine = (d: ChartDoc, c: Col): boolean =>
  d.kind === 'line' || (d.kind === 'combo' && c.line);
const stacked = (d: ChartDoc): boolean =>
  d.stack !== 'group' && ['bar', 'hbar', 'area'].includes(d.kind);

function scaleOf(d: ChartDoc, cols: readonly Col[], m: 0 | 1, count: number): Scale {
  if (d.stack === 'percent' && stacked(d)) return niceScale(0, 100, 4);
  if (!d.auto && d.max > d.min) return niceScale(d.min, d.max, count, true);
  const flat = cols.every((c) => isLine(d, c));
  const values: number[] = [];
  d.rows.forEach((_, r) => {
    const row = cols.map((c) => valueAt(d, c, r, m)).filter((v): v is number => v !== null);
    if (stacked(d)) values.push(row.reduce((a, b) => a + Math.max(0, b), 0));
    else values.push(...row);
  });
  if (d.limit.on) values.push(d.limit.value);
  if (!values.length) return niceScale(0, 1, count);
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  return niceScale(flat ? lineFloor(lo, hi) : Math.min(0, lo), Math.max(hi, flat ? hi : 0), count);
}
function axisOf(s: Scene, cols: readonly Col[], count = 5): Axis {
  const a = scaleOf(s.d, cols, 0, count);
  const b = s.d.twist.on && s.m > 0 ? scaleOf(s.d, cols, 1, count) : a;
  const same = a.min === b.min && a.max === b.max;
  return {
    min: lerp(a.min, b.min, s.m),
    max: lerp(a.max, b.max, s.m),
    ticks: [
      ...a.ticks.map((v) => ({ v, opacity: same ? 1 : clamp(1 - s.q * 2, 0, 1) })),
      ...(same ? [] : b.ticks.map((v) => ({ v, opacity: clamp(s.q * 2 - 1, 0, 1) }))),
    ].filter((t) => t.opacity > 0),
  };
}
const tickText = (d: ChartDoc, v: number): string => {
  if (stacked(d) && d.stack === 'percent') return `${v}%`;
  const digits = Math.max(
    d.digits,
    Number.isInteger(v) ? 0 : Math.min(3, String(v).split('.')[1]?.length ?? 0),
  );
  return show({ ...d, digits }, v);
};

/** 底下（或左邊）的名稱：先縮小，再斜著寫，還放不下就隔幾個寫一個 */
function names(
  s: Scene,
  list: readonly { t: string; x: number; y: number; r: number }[],
  room: number,
): Shape[] {
  const { u } = s;
  const wide = Math.max(1, ...list.map((n) => estimateTextWidth(n.t, 17 * u)));
  const small = Math.max(12.5, Math.min(17, (17 * (room - 6 * u)) / wide));
  const tilt = wide * (small / 17) > room;
  const every = tilt ? Math.max(1, Math.ceil((22 * u) / room)) : 1;
  return list
    .filter((_, i) => i % every === 0)
    .map((n) =>
      tag(
        s,
        tilt ? clip(n.t, 15 * u, 110 * u) : n.t,
        n.x,
        n.y + (tilt ? 4 * u : 0),
        tilt ? 15 : small,
        {
          anchor: tilt ? 'end' : 'middle',
          rotate: tilt ? -38 : undefined,
          fill: s.look.muted,
          opacity: fadeText(s, n.r),
        },
      ),
    );
}
const tiltedRoom = (s: Scene, room: number): number => {
  const wide = Math.max(1, ...s.d.rows.map((r) => estimateTextWidth(r.name, 17 * s.u)));
  return (wide * 12.5) / 17 > room - 6 * s.u
    ? Math.min(78, 18 + (wide / s.u) * 0.55) * s.u
    : 34 * s.u;
};

interface Plot {
  box: Box;
  axis: Axis;
  /** 數字 → 座標 */
  at: (v: number) => number;
  /** 右邊的刻度 */
  right: { axis: Axis; at: (v: number) => number } | null;
  shapes: Shape[];
}
/** 直的圖表的格線、刻度與名稱 */
function upright(s: Scene): Plot {
  const { d, u, look } = s;
  const twin =
    d.kind === 'combo' && d.rightAxis && d.cols.some((c) => c.line) && d.cols.some((c) => !c.line);
  const axis = axisOf(s, twin ? d.cols.filter((c) => !c.line) : d.cols);
  const second = twin
    ? axisOf(
        s,
        d.cols.filter((c) => c.line),
      )
    : null;
  const widthOf = (a: Axis) =>
    Math.max(...a.ticks.map((t) => estimateTextWidth(tickText(d, t.v), 16 * u)), 0) + 14 * u;
  const left = widthOf(axis);
  const rightRoom = second ? widthOf(second) : 6 * u;
  const w = s.box.w - left - rightRoom;
  const bottom = tiltedRoom(s, w / d.rows.length);
  const box = { x: s.box.x + left, y: s.box.y + 14 * u, w, h: s.box.h - bottom - 14 * u };
  const to = (a: Axis) => (v: number) => box.y + box.h * (1 - (v - a.min) / (a.max - a.min || 1));
  const at = to(axis);
  const shapes: Shape[] = [];
  const inside = (y: number) => y >= box.y - 1 && y <= box.y + box.h + 1;
  for (const t of axis.ticks) {
    const y = at(t.v);
    if (!inside(y)) continue;
    if (d.grid !== 'none')
      shapes.push(
        line(box.x, y, box.x + box.w, y, {
          stroke: look.grid,
          width: 1.4 * u,
          dash: d.grid === 'dots' ? [0.1, 9 * u] : undefined,
          cap: d.grid === 'dots' ? 'round' : undefined,
          opacity: t.opacity,
          ...(d.grid === 'dots' ? { width: 3 * u } : {}),
        }),
      );
    shapes.push(
      tag(s, tickText(d, t.v), box.x - 12 * u, y, 16, {
        anchor: 'end',
        fill: look.muted,
        opacity: t.opacity,
      }),
    );
  }
  if (second)
    for (const t of second.ticks)
      shapes.push(
        tag(s, tickText(d, t.v), box.x + box.w + 12 * u, to(second)(t.v), 16, {
          fill: look.muted,
          opacity: t.opacity,
        }),
      );
  const zero = clamp(at(0), box.y, box.y + box.h);
  shapes.push(
    line(box.x, zero, box.x + box.w, zero, { stroke: look.muted, width: 2 * u, opacity: 0.8 }),
  );
  shapes.push(
    ...names(
      s,
      d.rows.map((r, i) => ({
        t: r.name,
        x: box.x + ((i + 0.5) * w) / d.rows.length,
        y: box.y + box.h + 20 * u,
        r: i,
      })),
      w / d.rows.length,
    ),
  );
  return { box, axis, at, right: second ? { axis: second, at: to(second) } : null, shapes };
}
function limitLine(s: Scene, box: Box, at: (v: number) => number, side: boolean): Shape[] {
  const { limit } = s.d;
  if (!limit.on) return [];
  const { u, look } = s;
  const k = at(limit.value);
  const [a, b] = side ? [box.x, box.x + box.w] : [box.y, box.y + box.h];
  if (k < a - 1 || k > b + 1) return [];
  const grow = easeOut(s.p * 1.6);
  const p = { stroke: look.alert, width: 2.6 * u, dash: [11 * u, 7 * u] };
  /* 小牌子：壓在長條上也讀得到 */
  const w = estimateTextWidth(limit.text, 15 * u) + 14 * u;
  /* 放在離線比較遠的那一頭，不擋到長條上的數字 */
  const away = (r: number) => Math.abs((valueAt(s.d, s.d.cols[0], r, s.m) ?? 0) - limit.value);
  const last = away(s.d.rows.length - 1) >= away(0);
  const [x, y] = side
    ? [k + 7 * u, box.y - 3 * u]
    : [
        last ? box.x + box.w - w : box.x + 4 * u,
        k - 29 * u < box.y - 30 * u ? k + 5 * u : k - 29 * u,
      ];
  const sign: Shape[] = limit.text.trim()
    ? [
        {
          type: 'group',
          opacity: grow,
          items: [
            rect(x, y, w, 24 * u, {
              fill: look.base,
              stroke: look.alert,
              width: 1.6 * u,
              radius: 5 * u,
            }),
            tag(s, limit.text, x + w / 2, y + 12 * u, 15, {
              anchor: 'middle',
              weight: 700,
              fill: look.alert,
            }),
          ],
        },
      ]
    : [];
  return [
    side ? line(k, box.y, k, box.y + box.h * grow, p) : line(box.x, k, box.x + box.w * grow, k, p),
    ...sign,
  ];
}

/* ---------- 長條 ---------- */
function barsOf(
  s: Scene,
  box: Box,
  at: (v: number) => number,
  side: boolean,
  cols: readonly Col[],
  /** 疊在上面的折線在這一列的高度 */
  lineYs: (r: number) => number[] = () => [],
): Shape[] {
  const { d, u, look } = s;
  const n = d.rows.length;
  const slot = (side ? box.h : box.w) / n;
  const pile = stacked(d);
  const lanes = pile ? 1 : Math.max(1, cols.length);
  const thick = Math.min((slot * 0.74) / lanes, 110 * u);
  const total = (r: number, m: number) =>
    cols.reduce((a, c) => a + Math.max(0, valueAt(d, c, r, m) ?? 0), 0);
  const place = (m: 0 | 1) =>
    d.sort
      ? ranks(d.rows.map((_, r) => (pile ? total(r, m) : (valueAt(d, cols[0], r, m) ?? 0))))
      : d.rows.map((_, r) => r);
  const [from, to] = [place(0), place(1)];
  const zero = clamp(at(0), side ? box.x : box.y, side ? box.x + box.w : box.y + box.h);
  const out: Shape[] = [];
  const over: Shape[] = [];
  d.rows.forEach((row, r) => {
    const seat = lerp(from[r]!, to[r]!, s.m);
    const g = grown(Math.round(from[r]!), n, s.p, d.order);
    const start = (side ? box.y : box.x) + (seat + 0.5) * slot - (thick * lanes) / 2;
    const sum = total(r, s.m);
    let base = 0;
    let far = zero;
    const items: Shape[] = [];
    const notes: Shape[] = [];
    cols.forEach((c, k) => {
      const raw = valueAt(d, c, r, s.m);
      if (raw === null) return;
      const v = pile ? Math.max(0, raw) * (d.stack === 'percent' ? 100 / (sum || 1) : 1) : raw;
      const a = pile ? lerp(zero, at(base), g) : zero;
      const b = pile ? lerp(zero, at(base + v), g) : lerp(zero, at(v), g);
      base += v;
      far = side ? Math.max(far, b) : Math.min(far, b);
      const lane = start + (pile ? 0 : k * thick) + (lanes > 1 ? thick * 0.05 : 0);
      const t = lanes > 1 ? thick * 0.9 : thick;
      const rect: Box = side
        ? { x: Math.min(a, b), y: lane, w: Math.abs(b - a), h: t }
        : { x: lane, y: Math.min(a, b), w: t, h: Math.abs(b - a) };
      const forward = side ? b >= a : b <= a;
      const i = d.cols.indexOf(c);
      const color = colorOf(s, i);
      const shape = barPath(
        rect,
        pile && k < cols.length - 1 ? 0 : d.round * u,
        side ? (forward ? 'right' : 'left') : forward ? 'up' : 'down',
      );
      if (rect.w > 0.2 && rect.h > 0.2) {
        items.push(...glowing(shape, color, 3 * u, d.glow && !pile));
        items.push(...filled(s, shape, rect, color, d.fill, { i, side }));
      }
      if (!d.labels || g < 0.15) return;
      const t2 = show(d, raw * (pile ? 1 : g));
      const size = clamp((17 * thick) / (estimateTextWidth(t2, 17 * u) || 1), 0, 17);
      if (pile) {
        const long = side ? rect.w : rect.h;
        const need = side ? estimateTextWidth(t2, 15 * u) + 8 * u : 20 * u;
        if (long > need && (side || size > 10))
          notes.push(
            tag(s, t2, rect.x + rect.w / 2, rect.y + rect.h / 2, Math.min(15, side ? 15 : size), {
              anchor: 'middle',
              weight: 700,
              fill: d.fill === 'solid' || d.fill === 'gradient' ? onColor(color) : look.ink,
              halo: d.fill !== 'solid' && d.fill !== 'gradient',
              opacity: g,
            }),
          );
      } else if (side && thick > 11 * u)
        notes.push(
          tag(
            s,
            t2,
            b + (forward ? 9 : -9) * u,
            rect.y + rect.h / 2,
            Math.min(18, (thick / u) * 0.72),
            {
              anchor: forward ? 'start' : 'end',
              weight: 700,
              halo: true,
            },
          ),
        );
      else if (!side && size > 9.5) {
        /* 有折線的時候先寫在長條裡面靠底，再來是長條上面、折線上面，挑第一個不會和折線撞在一起的 */
        const above = b + (forward ? -13 : 13) * u;
        const foot = zero + (forward ? -15 : 15) * u;
        const ys = lineYs(r);
        const clear = (y: number) => ys.every((o) => Math.abs(o - y) > 17 * u);
        const inside = d.kind === 'combo' && rect.h > 30 * u && clear(foot);
        const spot = inside ? foot : clear(above) ? above : Math.min(...ys, above) - 19 * u;
        const plain = inside && (d.fill === 'solid' || d.fill === 'gradient');
        notes.push(
          tag(s, t2, rect.x + rect.w / 2, spot, Math.min(17, size), {
            anchor: 'middle',
            weight: 700,
            halo: !plain,
          }),
        );
      }
    });
    out.push(
      { type: 'group', opacity: fade(s, r), items },
      { type: 'group', opacity: fadeText(s, r), items: notes },
    );
    const mid = start + (thick * lanes) / 2;
    if (row.id === d.mark.row)
      over.push(
        ...(side
          ? callout(s, far + 40 * u, mid - thick * lanes * 0.3, 6 * u)
          : callout(s, mid, far, d.labels && d.kind !== 'combo' ? 24 * u : 4 * u)),
      );
    if (side)
      over.push(
        tag(s, row.name, box.x - 12 * u, mid, 18, {
          anchor: 'end',
          max: box.x - s.box.x - 14 * u,
          opacity: fadeText(s, r),
        }),
      );
  });
  return [...out, ...over];
}
export function barChart(s: Scene): Shape[] {
  const p = upright(s);
  const cols = s.d.kind === 'combo' ? s.d.cols.filter((c) => !c.line) : s.d.cols;
  const lines = s.d.kind === 'combo' ? s.d.cols.filter((c) => c.line) : [];
  const lineAt = p.right?.at ?? p.at;
  const lineYs = (r: number) =>
    lines.flatMap((c) => {
      const v = valueAt(s.d, c, r, s.m);
      return v === null ? [] : [lineAt(v)];
    });
  return [
    ...p.shapes,
    ...barsOf(s, p.box, p.at, false, cols, lineYs),
    ...(lines.length > 0 ? linesOf(s, p, lines) : []),
    ...limitLine(s, p.box, p.at, false),
  ];
}
export function rowBarChart(s: Scene): Shape[] {
  const { d, u, look } = s;
  const wide = Math.max(...d.rows.map((r) => estimateTextWidth(r.name, 18 * u)));
  const left = Math.min(s.box.w * 0.32, wide + 18 * u);
  const axis = axisOf(s, d.cols, 6);
  const tail =
    d.labels && !stacked(d)
      ? Math.max(
          ...d.cols.flatMap((c) => c.values.map((v) => estimateTextWidth(show(d, v ?? 0), 18 * u))),
        )
      : 10 * u;
  const box = {
    x: s.box.x + left,
    y: s.box.y,
    w: s.box.w - left - tail - 14 * u,
    h: s.box.h - 30 * u,
  };
  const at = (v: number) => box.x + (box.w * (v - axis.min)) / (axis.max - axis.min || 1);
  const zero = clamp(at(0), box.x, box.x + box.w);
  return [
    ...axis.ticks
      .filter((t) => at(t.v) >= box.x - 1 && at(t.v) <= box.x + box.w + 1)
      .flatMap((t) => [
        ...(d.grid === 'none'
          ? []
          : [
              line(at(t.v), box.y, at(t.v), box.y + box.h, {
                stroke: look.grid,
                width: (d.grid === 'dots' ? 3 : 1.4) * u,
                ...(d.grid === 'dots' ? { dash: [0.1, 9 * u], cap: 'round' as const } : {}),
                opacity: t.opacity,
              }),
            ]),
        tag(s, tickText(d, t.v), at(t.v), box.y + box.h + 17 * u, 15, {
          anchor: 'middle',
          fill: look.muted,
          opacity: t.opacity,
        }),
      ]),
    line(zero, box.y, zero, box.y + box.h, { stroke: look.muted, width: 2 * u, opacity: 0.8 }),
    ...barsOf(s, box, at, true, d.cols),
    ...limitLine(s, box, at, true),
  ];
}

/* ---------- 折線與面積 ---------- */
function reveal(s: Scene, box: Box): string {
  const m = 30 * s.u;
  return revealRanges(easeOut(s.p) * 0.35 + s.p * 0.65, s.d.order)
    .map(([a, b]) => {
      const x0 = a <= 0 ? box.x - m : box.x + a * box.w;
      const x1 = b >= 1 ? box.x + box.w + m : box.x + b * box.w;
      return `M${num(x0)} ${num(box.y - m)}H${num(x1)}V${num(box.y + box.h + m)}H${num(x0)}Z`;
    })
    .join('');
}
const shown = (s: Scene, box: Box, x: number): number => {
  const k = (x - box.x) / box.w;
  const near = Math.max(
    ...revealRanges(easeOut(s.p) * 0.35 + s.p * 0.65, s.d.order).map(([a, b]) =>
      Math.min(k - a, b - k),
    ),
  );
  return s.p >= 1 ? 1 : clamp(near / 0.03, 0, 1);
};
function linesOf(
  s: Scene,
  p: Plot,
  cols: readonly Col[],
  lower?: (c: Col) => (r: number) => number,
): Shape[] {
  const { d, u } = s;
  const { box } = p;
  const at = d.kind === 'combo' && p.right ? p.right.at : p.at;
  const n = d.rows.length;
  const xs = d.rows.map((_, r) => box.x + ((r + 0.5) * box.w) / n);
  const back: Shape[] = [];
  const front: Shape[] = [];
  const over: Shape[] = [];
  const markRow = d.rows.findIndex((r) => r.id === d.mark.row);
  let top = Number.POSITIVE_INFINITY;
  for (const c of cols) {
    const i = d.cols.indexOf(c);
    const color = colorOf(s, i);
    const lift = lower?.(c);
    const pts = xs.map((x, r): Pt | null => {
      const v = valueAt(d, c, r, s.m);
      if (lift) return [x, at(lift(r))];
      return v === null ? null : [x, at(v)];
    });
    for (const seg of segments(pts)) {
      const stroke = `M${num(seg[0]![0])} ${num(seg[0]![1])}${curveTo(seg, d.curve)}`;
      if (seg.length > 1) {
        front.push(...glowing(stroke, color, 4 * u, d.glow));
        front.push(
          path(stroke, {
            stroke: color,
            width: 4 * u,
            join: 'round',
            cap: 'round',
            dash: d.dash ? [12 * u, 10 * u] : undefined,
          }),
        );
        /* 正在畫的那一頭有一顆亮點 */
        if (s.p > 0 && s.p < 1 && (d.order === 'forward' || d.order === 'backward')) {
          const q = easeOut(s.p) * 0.35 + s.p * 0.65;
          const x = box.x + box.w * (d.order === 'forward' ? q : 1 - q);
          const y = curveY(seg, d.curve, x);
          if (y !== null)
            over.push(
              circle(x, y, 13 * u, { fill: color, opacity: 0.25 }),
              circle(x, y, 6 * u, { fill: color }),
            );
        }
      }
    }
    pts.forEach((q, r) => {
      if (!q) return;
      if (r === markRow) top = Math.min(top, q[1]);
      const g = shown(s, box, q[0]);
      over.push(...marker(s, q, color, easeOut(g) * (r === markRow ? 1 + 0.5 * s.h : 1)));
      const raw = valueAt(d, c, r, s.m);
      const room = box.w / n;
      if (d.labels && d.kind !== 'combo' && cols.length < 3 && raw !== null && g > 0) {
        const t = show(d, raw);
        if (estimateTextWidth(t, 15 * u) < room * 1.15)
          over.push(
            tag(s, t, q[0], q[1] + (cols.length > 1 && i % 2 ? 20 : -19) * u, 16, {
              anchor: 'middle',
              weight: 700,
              halo: true,
              opacity: g * fadeText(s, r),
            }),
          );
      }
    });
  }
  if (markRow >= 0 && d.kind !== 'combo') {
    const x = xs[markRow]!;
    back.push(
      line(x, box.y, x, box.y + box.h, {
        stroke: s.look.alert,
        width: 2 * u,
        dash: [5 * u, 6 * u],
        opacity: 0.7 * s.h,
      }),
    );
    if (Number.isFinite(top))
      over.push(...callout(s, x, top, d.labels && cols.length < 3 ? 30 * u : 12 * u));
  }
  return [...back, { type: 'group', clip: reveal(s, box), items: front }, ...over];
}
export function lineChart(s: Scene): Shape[] {
  const p = upright(s);
  return [...p.shapes, ...linesOf(s, p, s.d.cols), ...limitLine(s, p.box, p.at, false)];
}
export function areaChart(s: Scene): Shape[] {
  const { d } = s;
  const p = upright(s);
  const { box, at } = p;
  const pile = stacked(d);
  const xs = d.rows.map((_, r) => box.x + ((r + 0.5) * box.w) / d.rows.length);
  const v = (c: Col, r: number) => Math.max(0, valueAt(d, c, r, s.m) ?? 0);
  const totals = d.rows.map((_, r) => d.cols.reduce((a, c) => a + v(c, r), 0));
  /* 疊起來時，第 k 欄的上緣 */
  const edge = (k: number, r: number) => {
    const sum = d.cols.slice(0, k + 1).reduce((a, c) => a + v(c, r), 0);
    return d.stack === 'percent' ? (sum * 100) / (totals[r] || 1) : sum;
  };
  const zero = clamp(at(0), box.y, box.y + box.h);
  const areas = d.cols.flatMap((c, k) => {
    const color = colorOf(s, k);
    const upper = xs.map((x, r): Pt | null => {
      const raw = valueAt(d, c, r, s.m);
      return pile ? [x, at(edge(k, r))] : raw === null ? null : [x, at(raw)];
    });
    return segments(upper).flatMap((seg) => {
      if (seg.length < 2) return [];
      const [a, b] = [seg[0]!, seg.at(-1)!];
      const low = pile && k > 0 ? xs.map((x, r): Pt => [x, at(edge(k - 1, r))]) : null;
      const floor = low
        ? `L${num(low.at(-1)![0])} ${num(low.at(-1)![1])}${curveBack(low, d.curve)}`
        : `L${num(b[0])} ${num(zero)}L${num(a[0])} ${num(zero)}`;
      const shape = `M${num(a[0])} ${num(a[1])}${curveTo(seg, d.curve)}${floor}Z`;
      const ys = [...seg, ...(low ?? [])].map((q) => q[1]).concat(low ? [] : zero);
      const top = Math.min(...ys);
      return filled(
        s,
        shape,
        { x: a[0], y: top, w: b[0] - a[0], h: Math.max(...ys) - top },
        color,
        d.fill === 'cap' ? 'solid' : d.fill,
        {
          i: k,
          soft: true,
        },
      );
    });
  });
  return [
    ...p.shapes,
    { type: 'group', clip: reveal(s, box), items: areas },
    ...linesOf(s, p, d.cols, pile ? (c) => (r) => edge(d.cols.indexOf(c), r) : undefined),
    ...limitLine(s, box, at, false),
  ];
}
/** 同一條曲線從右畫回左（左右翻過來畫，再翻回去） */
function curveBack(p: readonly Pt[], curve: ChartDoc['curve']): string {
  if (curve === 'linear')
    return p
      .slice(0, -1)
      .reverse()
      .map((q) => `L${num(q[0])} ${num(q[1])}`)
      .join('');
  const steps = 14;
  let d = '';
  for (let i = p.length - 1; i > 0; i--) {
    const [a, b] = [p[i - 1]![0], p[i]![0]];
    for (let k = 1; k <= steps; k++) {
      const x = lerp(b, a, k / steps);
      d += `L${num(x)} ${num(curveY(p, curve, x) ?? p[i - 1]![1])}`;
    }
  }
  return d;
}

/* ---------- 長條競賽 ---------- */
export function raceChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const last = d.cols.length - 1;
  const n = d.rows.length;
  /* 時間走到第幾欄；走完之後再往前一格是「真正的數字」 */
  const valuesAt = (t: number): number[] =>
    d.rows.map((_, r) => {
      const at = (k: number, m: number) => Math.max(0, valueAt(d, d.cols[k], r, m) ?? 0);
      if (t >= last) return at(last, clamp(t - last, 0, 1));
      const k = Math.floor(t);
      return lerp(at(k, 0), at(k + 1, 0), t - k);
    });
  const t = s.p * last + s.m;
  const values = valuesAt(t);
  const max = Math.max(1e-9, ...values);
  const seats = smoothRanks(valuesAt, t);
  const rowsShown = Math.min(n, Math.max(3, Math.floor(box.h / (44 * u))), 12);
  const wide = Math.max(...d.rows.map((r) => estimateTextWidth(r.name, 20 * u)));
  const left = Math.min(box.w * 0.32, wide + 18 * u);
  const right =
    Math.max(
      ...d.cols.flatMap((c) =>
        [...c.values, ...c.after].map((v) => estimateTextWidth(show(d, v ?? 0), 20 * u)),
      ),
    ) +
    20 * u;
  const [x, w] = [box.x + left, box.w - left - right];
  const top = box.y + 26 * u;
  const slot = (box.h - 26 * u) / rowsShown;
  const ticks = niceScale(0, max, 5).ticks.filter((v) => v <= max * 1.001);
  const entry = last > 0 ? easeOut(s.p * 8) : easeOut(s.p);
  const name = d.cols[Math.round(clamp(t, 0, last))]?.name ?? '';
  return [
    tag(s, name, box.x + box.w - 4 * u, box.y + box.h - 44 * u, 78, {
      anchor: 'end',
      weight: 800,
      fill: look.muted,
      opacity: 0.4,
      max: box.w * 0.55,
    }),
    ...ticks.flatMap((v) => {
      const k = x + (w * v) / max;
      return [
        ...(d.grid === 'none'
          ? []
          : [
              line(k, top, k, box.y + box.h, {
                stroke: look.grid,
                width: (d.grid === 'dots' ? 3 : 1.4) * u,
                ...(d.grid === 'dots' ? { dash: [0.1, 9 * u], cap: 'round' as const } : {}),
              }),
            ]),
        tag(s, tickText({ ...d, kind: 'race' }, v), k, box.y + 10 * u, 15, {
          anchor: 'middle',
          fill: look.muted,
        }),
      ];
    }),
    {
      type: 'group',
      clip: `M0 ${num(top)}H${s.W}V${num(box.y + box.h + 4 * u)}H0Z`,
      items: d.rows.flatMap((row, r): Shape[] => {
        const y = top + seats[r]! * slot + slot * 0.13;
        if (y > box.y + box.h) return [];
        const b: Box = { x, y, w: Math.max(2 * u, (w * values[r]! * entry) / max), h: slot * 0.74 };
        const color = colorOf(s, r);
        const shape = barPath(b, d.round * u, 'right');
        const size = Math.min(20, (b.h / u) * 0.62);
        return [
          {
            type: 'group',
            opacity: fade(s, r),
            items: [
              ...glowing(shape, color, 3 * u, d.glow),
              ...filled(s, shape, b, color, d.fill, { i: r, side: true }),
              tag(s, row.name, x - 12 * u, y + b.h / 2, size, {
                anchor: 'end',
                max: left - 14 * u,
                weight: 600,
              }),
              ...(d.labels
                ? [
                    tag(s, show(d, values[r]! * entry), x + b.w + 10 * u, y + b.h / 2, size, {
                      weight: 700,
                      halo: true,
                    }),
                  ]
                : []),
            ],
          },
        ];
      }),
    },
    ...d.rows.flatMap((row, r) =>
      row.id === d.mark.row && seats[r]! < rowsShown - 0.5
        ? callout(
            s,
            x + Math.max(80 * u, (w * values[r]!) / max - 60 * u),
            top + seats[r]! * slot + slot * 0.13,
            -4 * u,
          )
        : [],
    ),
  ];
}

/* ---------- 前後對照 ---------- */
export function slopeChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const [a, b] = [d.cols[0]!, d.cols.at(-1)!];
  const axis = axisOf(s, [a, b]);
  const wide = Math.max(...d.rows.map((r) => estimateTextWidth(r.name, 19 * u)));
  const number = Math.max(
    ...[a, b].flatMap((c) =>
      [...c.values, ...c.after].map((v) => estimateTextWidth(show(d, v ?? 0), 19 * u)),
    ),
  );
  const side = Math.min(box.w * 0.34, wide + number + 48 * u);
  const [x0, x1] = [box.x + side, box.x + box.w - side];
  const [top, h] = [box.y + 50 * u, box.h - 66 * u];
  const at = (v: number) => top + h * (1 - (v - axis.min) / (axis.max - axis.min || 1));
  const ys = [a, b].map((c) =>
    spread(
      d.rows.map((_, r) => at(valueAt(d, c, r, s.m) ?? axis.min)),
      27 * u,
      top - 6 * u,
      top + h + 6 * u,
    ),
  );
  const out: Shape[] = [a, b].flatMap((c, k) => [
    line(k ? x1 : x0, box.y + 34 * u, k ? x1 : x0, box.y + box.h, {
      stroke: look.grid,
      width: 2 * u,
    }),
    tag(s, c.name, k ? x1 : x0, box.y + 14 * u, 20, {
      anchor: 'middle',
      weight: 700,
      max: side * 1.5,
    }),
  ]);
  d.rows.forEach((row, r) => {
    const [va, vb] = [valueAt(d, a, r, s.m), valueAt(d, b, r, s.m)];
    const g = grown(r, d.rows.length, s.p, d.order);
    const color = colorOf(s, r);
    const bold = row.id === d.mark.row;
    const items: Shape[] = [];
    if (va !== null && vb !== null && g > 0) {
      const seg = `M${num(x0)} ${num(at(va))}L${num(lerp(x0, x1, g))} ${num(lerp(at(va), at(vb), g))}`;
      items.push(
        ...glowing(seg, color, 4 * u, d.glow),
        path(seg, { stroke: color, width: (bold ? 6.5 : 4) * u, cap: 'round' }),
      );
    }
    const dot = (x: number, y: number, k: number) => circle(x, y, 7 * u * k, { fill: color });
    const room = side - 26 * u - (d.labels ? number + 12 * u : 0);
    if (va !== null) {
      const y = ys[0]![r]!;
      items.push(dot(x0, at(va), Math.min(1, g * 3)));
      if (d.labels)
        items.push(
          tag(s, show(d, va), x0 - 18 * u, y, 19, {
            anchor: 'end',
            weight: 700,
            opacity: Math.min(1, g * 3),
          }),
        );
      items.push(
        tag(s, row.name, x0 - 18 * u - (d.labels ? number + 12 * u : 0), y, 19, {
          anchor: 'end',
          max: room,
          opacity: Math.min(1, g * 3),
        }),
      );
    }
    if (vb !== null && g > 0.8) {
      const y = ys[1]![r]!;
      const k = (g - 0.8) * 5;
      items.push(dot(x1, at(vb), k));
      if (d.labels)
        items.push(tag(s, show(d, vb), x1 + 18 * u, y, 19, { weight: 700, opacity: k }));
      items.push(
        tag(s, row.name, x1 + 18 * u + (d.labels ? number + 12 * u : 0), y, 19, {
          max: room,
          opacity: k,
        }),
      );
    }
    out.push({ type: 'group', opacity: fade(s, r), items });
    if (bold && va !== null && vb !== null)
      out.push(...callout(s, (x0 + x1) / 2, (at(va) + at(vb)) / 2, 4 * u));
  });
  return out;
}
/** 折線的例子：只有一欄時的空白底（沒有資料） */
export const emptyPlot = (s: Scene, t: string): Shape[] => [
  rect(s.box.x, s.box.y, s.box.w, s.box.h, {
    stroke: s.look.grid,
    width: 2 * s.u,
    dash: [10 * s.u, 8 * s.u],
    radius: 10 * s.u,
  }),
  tag(s, t, s.box.x + s.box.w / 2, s.box.y + s.box.h / 2, 24, {
    anchor: 'middle',
    fill: s.look.muted,
  }),
];
