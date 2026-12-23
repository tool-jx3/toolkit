/** 沒有直角刻度的圖表：圓餅、雷達、環狀、方格、區塊、熱度 */
import { estimateTextWidth, num, type Shape } from '@/core/vector';
import { circle, line, mix, type Pt, path, polygon, rect } from '@/core/vector/kit';
import {
  callout,
  clip,
  colorOf,
  fade,
  fadeText,
  filled,
  glowing,
  marker,
  onColor,
  pickCol,
  polar,
  type Scene,
  sector,
  show,
  tag,
  valueAt,
} from './paint';
import {
  allocate,
  type Box,
  clamp,
  easeInOut,
  easeOut,
  formatNumber,
  grown,
  lerp,
  niceScale,
  ranks,
  spread,
  squarify,
} from './rules';

const TAU = Math.PI * 2;
const percent = (v: number, total: number): string =>
  `${formatNumber((v / (total || 1)) * 100, 1)}%`;
const positive = (s: Scene, m = s.m): number[] => {
  const c = pickCol(s.d);
  return s.d.rows.map((_, r) => Math.max(0, valueAt(s.d, c, r, m) ?? 0));
};
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

/** 名稱與百分比的清單（方格圖的旁邊、窄的圓餅圖下面） */
function shareList(
  s: Scene,
  box: Box,
  order: readonly number[],
  values: readonly number[],
  top: boolean,
): Shape[] {
  const { d, u } = s;
  const n = order.length;
  const total = sum(values);
  const line1 = Math.min(74 * u, box.h / n);
  const first = box.y + (top ? 0 : (box.h - line1 * n) / 2) + line1 / 2;
  return order.flatMap((r, k): Shape[] => {
    const row = d.rows[r]!;
    const y = first + k * line1;
    const size = Math.min(26, (line1 / u) * 0.55);
    const share = percent(values[r]!, total);
    const long = `${share}（${show(d, values[r]!)}）`;
    return [
      {
        type: 'group',
        opacity: grown(k, n, s.p, 'forward') * fadeText(s, r),
        items: [
          rect(box.x, y - size * 0.42 * u, size * 0.84 * u, size * 0.84 * u, {
            fill: colorOf(s, r),
            radius: 4 * u,
          }),
          tag(s, row.name, box.x + size * 1.25 * u, y, size, {
            max: box.w * (d.kind === 'pie' ? 0.5 : 0.62),
            weight: row.id === d.mark.row ? 800 : 500,
          }),
          ...(d.labels
            ? [
                tag(s, d.kind === 'pie' ? long : share, box.x + box.w, y, size, {
                  anchor: 'end',
                  weight: 800,
                  max: box.w * (d.kind === 'pie' ? 0.42 : 0.3),
                }),
              ]
            : []),
        ],
      },
      ...(row.id === d.mark.row && d.kind !== 'pie'
        ? callout(s, box.x + box.w * 0.5, y, size * 0.6 * u)
        : []),
    ];
  });
}

/* ---------- 圓餅 ---------- */
export function pieChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const values = positive(s);
  const total = sum(values);
  const order = d.rows.map((_, r) => r);
  if (d.sort) {
    const k = ranks(positive(s, 0));
    order.sort((a, b) => k[a]! - k[b]!);
  }
  /* 窄的圖旁邊放不下名稱：餅在上面、清單在下面 */
  const narrow = s.H > s.W * 0.95;
  const R = narrow ? Math.min(box.h * 0.29, box.w * 0.38) : Math.min(box.h * 0.45, box.w * 0.27);
  const [cx, cy] = [box.x + box.w / 2, narrow ? box.y + R + 14 * u : box.y + box.h / 2];
  const inner = (R * d.hole) / 100;
  const turn = TAU * easeInOut(s.p);
  const gap = values.filter((v) => v > 0).length > 1 ? 2.4 * u : 0;
  const out: Shape[] = [];
  const notes: { r: number; mid: number; g: number }[] = [];
  let a = 0;
  for (const r of order) {
    const v = values[r]!;
    const b = a + (v / (total || 1)) * TAU;
    const [from, to] = [Math.min(a, turn), Math.min(b, turn)];
    a = b;
    if (to - from < 1e-4) continue;
    const mid = (from + to) / 2 - Math.PI / 2;
    const push = d.rows[r]!.id === d.mark.row ? 16 * u * easeOut(s.h) : 0;
    const [x, y] = polar(cx, cy, push, mid);
    const [f0, t0] = [from - Math.PI / 2, to - Math.PI / 2];
    const trim = (rr: number) => Math.min(gap / Math.max(rr, 1), (to - from) * 0.3);
    /* 外圈與內圈各縮一點，縫的寬度才一樣 */
    const cut = trim(R);
    const shape = sector(x, y, inner, R, f0 + cut, t0 - cut);
    const color = colorOf(s, r);
    out.push({
      type: 'group',
      opacity: fade(s, r),
      items: [
        ...glowing(shape, color, 3 * u, d.glow),
        ...filled(
          s,
          shape,
          { x: x - R, y: y - R, w: R * 2, h: R * 2 },
          color,
          d.fill === 'cap' || d.fill === 'duotone' ? 'solid' : d.fill,
          { i: r },
        ),
      ],
    });
    /* 掃到這一塊的一半之後名稱才出來；最後一塊很小時，掃完也要整個出來 */
    const half = (v / (total || 1)) * TAU * 0.5;
    notes.push({ r, mid, g: clamp((turn - (a - half)) / Math.min(0.5, half || 0.5), 0, 1) });
  }
  if (d.hole >= 35 && d.labels) {
    const t = show(d, total * easeOut(s.p));
    out.push(
      tag(s, t, cx, cy - 12 * u, 44, { anchor: 'middle', weight: 800, max: inner * 1.5 }),
      tag(s, pickCol(d).name, cx, cy + 26 * u, 18, {
        anchor: 'middle',
        fill: look.muted,
        max: inner * 1.4,
      }),
    );
  }
  if (narrow) {
    const y = cy + R + 34 * u;
    const list = { x: box.x + box.w * 0.06, y, w: box.w * 0.88, h: box.y + box.h - y };
    out.push(...shareList(s, list, order, values, true));
  }
  for (const right of narrow ? [] : [true, false]) {
    const list = notes.filter((n) => Math.cos(n.mid) >= 0 === right && n.g > 0);
    const ys = spread(
      list.map((n) => cy + Math.sin(n.mid) * (R + 26 * u)),
      (d.labels ? 48 : 28) * u,
      box.y + 14 * u,
      box.y + box.h - 14 * u,
    );
    const x = cx + (right ? 1 : -1) * (R + 46 * u);
    const room = box.w / 2 - R - 60 * u;
    list.forEach((n, i) => {
      const y = ys[i]!;
      const [ax, ay] = polar(cx, cy, R + 8 * u, n.mid);
      const [bx, by] = polar(cx, cy, R + 24 * u, n.mid);
      const anchor = right ? 'start' : 'end';
      const tx = x + (right ? 8 : -8) * u;
      const o = n.g * fadeText(s, n.r);
      const marked = d.rows[n.r]!.id === d.mark.row;
      out.push(
        path(`M${num(ax)} ${num(ay)}L${num(bx)} ${num(by)}L${num(x)} ${num(y)}`, {
          stroke: colorOf(s, n.r),
          width: 2 * u,
          join: 'round',
          opacity: o,
        }),
        tag(s, d.rows[n.r]!.name, tx, d.labels ? y - 11 * u : y, 19, {
          anchor,
          weight: marked ? 700 : 500,
          max: room,
          opacity: o,
        }),
      );
      if (d.labels)
        out.push(
          tag(
            s,
            `${percent(values[n.r]!, total)}（${show(d, values[n.r]!)}）`,
            tx,
            y + 12 * u,
            17,
            {
              anchor,
              fill: look.muted,
              max: room,
              opacity: o,
            },
          ),
        );
    });
  }
  const m = notes.find((n) => d.rows[n.r]!.id === d.mark.row);
  if (m) {
    const [x, y] = polar(cx, cy, (R + inner) / 2 + 16 * u, m.mid);
    out.push(...callout(s, x, y, -2 * u));
  }
  return out;
}

/* ---------- 雷達 ---------- */
export function radarChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const n = d.rows.length;
  const all = (m: number) => d.cols.flatMap((c) => d.rows.map((_, r) => valueAt(d, c, r, m) ?? 0));
  const fixed = !d.auto && d.max > d.min;
  const scale = (m: number) =>
    fixed ? niceScale(d.min, d.max, 4, true) : niceScale(0, Math.max(0, ...all(m)), 4);
  const [a, b] = [scale(0), s.m > 0 ? scale(1) : scale(0)];
  const [min, max] = [lerp(a.min, b.min, s.m), lerp(a.max, b.max, s.m)];
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2 + 4 * u];
  const R = Math.min(box.h / 2 - 34 * u, box.w / 2 - 110 * u);
  const angle = (r: number) => (r / n) * TAU - Math.PI / 2;
  const at = (r: number, v: number) =>
    polar(cx, cy, clamp((v - min) / (max - min || 1), 0, 1.02) * R, angle(r));
  const out: Shape[] = [];
  const ticks = (s.q < 0.5 ? a : b).ticks.filter((v) => v > min && v <= max * 1.001);
  if (d.grid !== 'none')
    for (const v of ticks) {
      const r = ((v - min) / (max - min || 1)) * R;
      out.push(
        d.grid === 'dots'
          ? circle(cx, cy, r, { stroke: look.grid, width: 1.6 * u, dash: [5 * u, 6 * u] })
          : path(polygon(d.rows.map((_, i) => polar(cx, cy, r, angle(i)))), {
              stroke: look.grid,
              width: 1.6 * u,
            }),
      );
    }
  d.rows.forEach((row, r) => {
    const [ex, ey] = polar(cx, cy, R, angle(r));
    const [lx, ly] = polar(cx, cy, R + 20 * u, angle(r));
    const c = Math.cos(angle(r));
    if (d.grid !== 'none') out.push(line(cx, cy, ex, ey, { stroke: look.grid, width: 1.6 * u }));
    const marked = row.id === d.mark.row;
    out.push(
      tag(s, row.name, lx, ly + Math.sin(angle(r)) * 6 * u, 19, {
        anchor: Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end',
        weight: marked ? 800 : 500,
        fill: marked ? mix(look.ink, look.alert, s.h) : look.ink,
        max: Math.abs(c) < 0.2 ? box.w * 0.4 : box.w / 2 - Math.abs(c) * R - 26 * u,
      }),
    );
  });
  const over: Shape[] = [];
  d.cols.forEach((col, k) => {
    const g = grown(k, d.cols.length, s.p, d.order);
    const color = colorOf(s, k);
    const pts = d.rows.map((_, r): Pt => at(r, min + ((valueAt(d, col, r, s.m) ?? min) - min) * g));
    const shape = polygon(pts);
    out.push(
      ...filled(
        s,
        shape,
        { x: cx - R, y: cy - R, w: R * 2, h: R * 2 },
        color,
        d.fill === 'cap' || d.fill === 'duotone' ? 'solid' : d.fill,
        { i: k, soft: true },
      ),
      ...glowing(shape, color, 4 * u, d.glow),
      path(shape, {
        stroke: color,
        width: 4 * u,
        join: 'round',
        dash: d.dash ? [12 * u, 9 * u] : undefined,
      }),
    );
    pts.forEach((q, r) => {
      over.push(...marker(s, q, color, g));
      if (d.labels && d.cols.length === 1 && g > 0.2) {
        const v = valueAt(d, col, r, s.m) ?? 0;
        const [tx, ty] = polar(q[0], q[1], -20 * u, angle(r));
        over.push(
          tag(s, show(d, v * g), tx, ty, 16, {
            anchor: 'middle',
            weight: 700,
            halo: true,
            opacity: g,
          }),
        );
      }
    });
  });
  const m = d.rows.findIndex((r) => r.id === d.mark.row);
  if (m >= 0) {
    const [x, y] = at(m, Math.max(...d.cols.map((c) => valueAt(d, c, m, s.m) ?? min)));
    over.push(...callout(s, x, y, 10 * u));
  }
  if (d.labels && d.grid !== 'none')
    for (const v of ticks) {
      /* 寫在最上面兩條軸的中間，不會被點蓋住 */
      const r =
        ((v - min) / (max - min || 1)) * R * (d.grid === 'dots' ? 1 : Math.cos(Math.PI / n));
      const [x, y] = polar(cx, cy, r, angle(0.5));
      out.push(tag(s, show(d, v), x, y, 13, { anchor: 'middle', fill: look.muted }));
    }
  return [...out, ...over];
}

/* ---------- 環狀 ---------- */
export function radialChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const values = positive(s);
  const top = (m: number) => {
    const v = Math.max(0, ...positive(s, m));
    return !d.auto && d.max > 0 ? d.max : v <= 100 ? 100 : niceScale(0, v).max;
  };
  const max = lerp(top(0), top(1), s.m);
  const n = d.rows.length;
  const [start, sweep] = d.half ? [Math.PI, Math.PI] : [-Math.PI / 2, Math.PI * 1.5];
  const R = d.half ? Math.min(box.w * 0.42, box.h * 0.82) : Math.min(box.h / 2, box.w / 2);
  const [cx, cy] = [box.x + box.w / 2, d.half ? box.y + R + 4 * u : box.y + box.h / 2];
  const core = R * (n === 1 ? 0.68 : n < 4 ? 0.42 : 0.24);
  const step = (R - core) / n;
  const thick = step * (n === 1 ? 1 : 0.7);
  const out: Shape[] = [];
  d.rows.forEach((row, r) => {
    const outer = R - r * step;
    const g = grown(r, n, s.p, d.order);
    const to = start + sweep * clamp(values[r]! / max, 0, 1) * g;
    const color = colorOf(s, r);
    const shape = sector(cx, cy, outer - thick, outer, start, to);
    const items: Shape[] = [
      path(sector(cx, cy, outer - thick, outer, start, start + sweep), {
        fill: look.muted,
        opacity: 0.16,
      }),
      ...(to - start > 0.002
        ? [
            ...glowing(shape, color, 3 * u, d.glow),
            ...filled(
              s,
              shape,
              { x: cx - outer, y: cy - outer, w: outer * 2, h: outer * 2 },
              color,
              d.fill === 'cap' || d.fill === 'duotone' ? 'solid' : d.fill,
              { i: r },
            ),
          ]
        : []),
    ];
    const t = d.labels ? `${row.name}　${show(d, values[r]! * g)}` : row.name;
    if (!d.half)
      items.push(
        tag(s, t, cx - 12 * u, cy - outer + thick / 2, Math.min(19, (thick / u) * 0.75), {
          anchor: 'end',
          weight: row.id === d.mark.row ? 800 : 600,
          max: box.w / 2 - 20 * u,
        }),
      );
    out.push({ type: 'group', opacity: fade(s, r), items });
  });
  if (d.half) {
    const w = box.w / n;
    d.rows.forEach((row, r) => {
      const x = n === 1 ? cx : box.x + (r + 0.5) * w;
      const y = n === 1 ? cy - 34 * u : cy + 26 * u;
      out.push(
        ...(n > 1 ? [circle(x, y, 6 * u, { fill: colorOf(s, r) })] : []),
        tag(s, row.name, x, y + 22 * u, 19, {
          anchor: 'middle',
          max: w - 12 * u,
          fill: look.muted,
          opacity: fade(s, r),
        }),
        ...(d.labels
          ? [
              tag(
                s,
                show(d, values[r]! * grown(r, n, s.p, d.order)),
                x,
                y + (n === 1 ? -26 : 50) * u,
                n === 1 ? 64 : 24,
                {
                  anchor: 'middle',
                  weight: 800,
                  max: n === 1 ? core * 1.5 : w - 12 * u,
                  opacity: fade(s, r),
                },
              ),
            ]
          : []),
      );
    });
  }
  const m = d.rows.findIndex((r) => r.id === d.mark.row);
  if (m >= 0) {
    const outer = R - m * step;
    const [x, y] = polar(cx, cy, outer - thick / 2, start + sweep * clamp(values[m]! / max, 0, 1));
    out.push(...callout(s, x, y, thick / 2));
  }
  return out;
}

/* ---------- 方格 ---------- */
const person = (x: number, y: number, k: number): string => {
  const c = x + k / 2;
  const r = k * 0.17;
  return `M${num(c - r)} ${num(y + k * 0.21)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0M${num(c - k * 0.27)} ${num(y + k * 0.97)}V${num(y + k * 0.66)}Q${num(c - k * 0.27)} ${num(y + k * 0.43)} ${num(c)} ${num(y + k * 0.43)}T${num(c + k * 0.27)} ${num(y + k * 0.66)}V${num(y + k * 0.97)}Z`;
};
export function waffleChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const tall = s.H > s.W * 0.95;
  const side = tall ? Math.min(box.w * 0.72, box.h * 0.6) : Math.min(box.h, box.w * 0.5);
  const x0 = tall ? box.x + (box.w - side) / 2 : box.x + Math.max(0, box.w * 0.5 - side) * 0.7;
  const y0 = tall ? box.y : box.y + (box.h - side) / 2;
  const step = side / 10;
  const k = step * 0.86;
  /* 每一格屬於誰：由左下往上、一欄一欄填 */
  const owners = (m: 0 | 1) =>
    allocate(positive(s, m), 100).flatMap((c, r) => Array<number>(c).fill(r));
  const [from, to] = [owners(0), owners(1)];
  const groups = new Map<string, string>();
  for (let i = 0; i < 100; i++) {
    const flip = from[i] === to[i] ? 0 : clamp((s.q - (i / 99) * 0.65) / 0.35, 0, 1);
    const who = flip < 0.5 ? from[i] : to[i];
    const g = grown(i, 100, s.p, d.order);
    const size = k * g * Math.abs(1 - flip * 2);
    if (size < 0.5) continue;
    const x = x0 + Math.floor(i / 10) * step + (step - size) / 2;
    const y = y0 + (9 - (i % 10)) * step + (step - size) / 2;
    const q = size * 0.18;
    const shape =
      d.cell === 'person'
        ? person(x, y, size)
        : d.cell === 'dot'
          ? `M${num(x)} ${num(y + size / 2)}a${num(size / 2)} ${num(size / 2)} 0 1 0 ${num(size)} 0a${num(size / 2)} ${num(size / 2)} 0 1 0 ${num(-size)} 0`
          : `M${num(x + q)} ${num(y)}h${num(size - q * 2)}q${num(q)} 0 ${num(q)} ${num(q)}v${num(size - q * 2)}q0 ${num(q)} ${num(-q)} ${num(q)}h${num(q * 2 - size)}q${num(-q)} 0 ${num(-q)} ${num(-q)}v${num(q * 2 - size)}q0 ${num(-q)} ${num(q)} ${num(-q)}z`;
    const key = who === undefined ? '-1' : String(who);
    groups.set(key, (groups.get(key) ?? '') + shape);
  }
  const out: Shape[] = [...groups].map(([key, shape]) => {
    const r = Number(key);
    return path(
      shape,
      r < 0 ? { fill: look.muted, opacity: 0.2 } : { fill: colorOf(s, r), opacity: fade(s, r) },
    );
  });
  const values = positive(s);
  const lx = tall ? box.x + box.w * 0.08 : x0 + side + 56 * u;
  const width = (tall ? box.x + box.w * 0.92 : box.x + box.w) - lx;
  const ly = tall ? y0 + side + 26 * u : box.y;
  const lh = tall ? box.y + box.h - ly : box.h;
  out.push(
    ...shareList(
      s,
      { x: lx, y: ly, w: width, h: lh },
      d.rows.map((_, r) => r),
      values,
      tall,
    ),
  );
  return out;
}

/* ---------- 區塊 ---------- */
export function treemapChart(s: Scene): Shape[] {
  const { d, u, box } = s;
  const values = positive(s);
  const total = sum(values);
  const [a, b] = [squarify(positive(s, 0), box), s.m > 0 ? squarify(positive(s, 1), box) : null];
  const order = ranks(positive(s, 0));
  const n = d.rows.length;
  const over: Shape[] = [];
  const out = d.rows.flatMap((row, r): Shape[] => {
    const f = a[r]!;
    const t = b?.[r] ?? f;
    const g = grown(order[r]!, n, s.p, d.order);
    const full: Box = {
      x: lerp(f.x, t.x, s.m),
      y: lerp(f.y, t.y, s.m),
      w: lerp(f.w, t.w, s.m),
      h: lerp(f.h, t.h, s.m),
    };
    const k = 0.7 + 0.3 * g;
    const w = Math.max(0, full.w - 6 * u) * k;
    const h = Math.max(0, full.h - 6 * u) * k;
    if (w < 1 || h < 1 || g <= 0) return [];
    const c: Box = { x: full.x + (full.w - w) / 2, y: full.y + (full.h - h) / 2, w, h };
    const rad = Math.min(d.round * u, w / 2, h / 2);
    const shape = `M${num(c.x + rad)} ${num(c.y)}h${num(w - rad * 2)}q${num(rad)} 0 ${num(rad)} ${num(rad)}v${num(h - rad * 2)}q0 ${num(rad)} ${num(-rad)} ${num(rad)}h${num(rad * 2 - w)}q${num(-rad)} 0 ${num(-rad)} ${num(-rad)}v${num(rad * 2 - h)}q0 ${num(-rad)} ${num(rad)} ${num(-rad)}z`;
    const color = colorOf(s, r);
    const plain = d.fill === 'solid' || d.fill === 'gradient' || d.fill === 'duotone';
    const size = clamp(Math.min(h / u / 3.2, w / u / 5), 13, 30);
    const ink = { fill: plain ? onColor(color) : undefined, halo: !plain };
    const labels: Shape[] = [];
    if (w > 46 * u && h > 26 * u) {
      const two = d.labels && h > size * 2.6 * u;
      labels.push(
        tag(
          s,
          clip(row.name, size * u, w - 16 * u),
          c.x + 12 * u,
          c.y + (8 + size * 0.6) * u,
          size,
          { weight: 700, ...ink, fill: ink.fill ?? s.look.ink },
        ),
      );
      if (two)
        labels.push(
          tag(
            s,
            `${show(d, values[r]!)}・${percent(values[r]!, total)}`,
            c.x + 12 * u,
            c.y + (12 + size * 1.65) * u,
            size * 0.72,
            {
              max: w - 20 * u,
              ...ink,
              fill: ink.fill ?? s.look.ink,
            },
          ),
        );
    }
    if (row.id === d.mark.row) over.push(...callout(s, c.x + w / 2, c.y + h / 2, 0));
    return [
      {
        type: 'group',
        opacity: g * fade(s, r),
        items: [
          ...glowing(shape, color, 3 * u, d.glow),
          ...filled(s, shape, c, color, d.fill, { i: r }),
        ],
      },
      { type: 'group', opacity: g * fadeText(s, r), items: labels },
    ];
  });
  return [...out, ...over];
}

/* ---------- 熱度 ---------- */
export function heatmapChart(s: Scene): Shape[] {
  const { d, u, look, box } = s;
  const at = (m: number) =>
    d.cols
      .flatMap((c) => d.rows.map((_, r) => valueAt(d, c, r, m)))
      .filter((v): v is number => v !== null);
  const range = (m: number): [number, number] => {
    if (!d.auto && d.max > d.min) return [d.min, d.max];
    const v = at(m);
    return [Math.min(0, ...v), Math.max(1e-9, ...v)];
  };
  const [a, b] = [range(0), range(1)];
  const [min, max] = [lerp(a[0], b[0], s.m), lerp(a[1], b[1], s.m)];
  const [nr, nc] = [d.rows.length, d.cols.length];
  const wide = Math.max(...d.rows.map((r) => estimateTextWidth(r.name, 18 * u)));
  const left = Math.min(box.w * 0.26, wide + 16 * u);
  const [x0, y0] = [box.x + left, box.y + 30 * u];
  const [cw, ch] = [(box.w - left) / nc, (box.h - 30 * u - 34 * u) / nr];
  const hot = colorOf(s, 0);
  const cold = mix(look.base, look.muted, 0.16);
  const out: Shape[] = d.cols.map((c, k) =>
    tag(
      s,
      clip(c.name, 17 * u, Math.max(cw - 6 * u, 20 * u)),
      x0 + (k + 0.5) * cw,
      box.y + 12 * u,
      17,
      { anchor: 'middle', fill: look.muted, max: cw - 4 * u },
    ),
  );
  d.rows.forEach((row, r) => {
    const items: Shape[] = [
      tag(s, row.name, x0 - 12 * u, y0 + (r + 0.5) * ch, Math.min(18, (ch / u) * 0.72), {
        anchor: 'end',
        max: left - 14 * u,
      }),
    ];
    d.cols.forEach((c, k) => {
      const v = valueAt(d, c, r, s.m);
      const g = grown(r + k, nr + nc - 1, s.p, d.order);
      const gap = Math.min(5 * u, ch * 0.1, cw * 0.1);
      const [w, h] = [(cw - gap) * (0.5 + 0.5 * g), (ch - gap) * (0.5 + 0.5 * g)];
      const [x, y] = [x0 + (k + 0.5) * cw - w / 2, y0 + (r + 0.5) * ch - h / 2];
      const radius = Math.min(d.round * u, w / 2, h / 2);
      if (v === null) {
        items.push(
          rect(x, y, w, h, {
            stroke: look.grid,
            width: 1.5 * u,
            dash: [4 * u, 5 * u],
            radius,
            opacity: g,
          }),
        );
        return;
      }
      const t = clamp((v - min) / (max - min || 1), 0, 1);
      const color = mix(cold, hot, t);
      items.push(rect(x, y, w, h, { fill: color, radius, opacity: g }));
      const label = show(d, v);
      const size = Math.min(
        18,
        (ch / u) * 0.5,
        (18 * (cw - 10 * u)) / (estimateTextWidth(label, 18 * u) || 1),
      );
      if (d.labels && size > 9.5)
        items.push(
          tag(s, label, x + w / 2, y + h / 2, size, {
            anchor: 'middle',
            weight: 600,
            fill: onColor(color),
            opacity: g,
          }),
        );
    });
    out.push({ type: 'group', opacity: fade(s, r), items });
  });
  /* 顏色的對照 */
  const [lw, ly] = [Math.min(200 * u, box.w * 0.3), box.y + box.h - 12 * u];
  const lx = box.x + box.w - lw;
  const high = estimateTextWidth(show(d, max), 15 * u) + 10 * u;
  for (let i = 0; i < 20; i++)
    out.push(
      rect(lx - high + (lw * i) / 20, ly - 7 * u, lw / 20 + 0.6, 14 * u, {
        fill: mix(cold, hot, i / 19),
      }),
    );
  out.push(
    tag(s, show(d, min), lx - high - 8 * u, ly, 15, { anchor: 'end', fill: look.muted }),
    tag(s, show(d, max), lx + lw, ly, 15, { anchor: 'end', fill: look.muted }),
  );
  const m = d.rows.findIndex((r) => r.id === d.mark.row);
  if (m >= 0) out.push(...callout(s, x0 + (box.w - left) / 2, y0 + m * ch, 2 * u));
  return out;
}
