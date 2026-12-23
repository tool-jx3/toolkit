import { estimateTextWidth, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  line,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import { coast, gapTo, inside, piecesOf, ragged } from './island';
import { H, type MapDoc, type Mark, type Paper, W } from './model';

export const HAND_FONT = 'LXGW WenKai TC';
const HAND = `"${HAND_FONT}", "Noto Serif TC", "Noto Serif CJK TC", serif`;
const PAPER: Record<Paper, readonly [string, string, string]> = {
  /* 紙、邊緣、陸地 */
  parchment: ['#e9d3a0', '#8a5a26', '#f1dfb4'],
  sea: ['#cfd3bd', '#5b7170', '#dcdcc4'],
  blood: ['#e2c89b', '#6e2417', '#ecd8b0'],
};

/** 一個地標（中心在 0, 0，大小以 100 計） */
function glyph(kind: Mark['kind'], ink: string, red: string, fill: string): Shape[] {
  const p = { fill, stroke: ink, width: 4, join: 'round' as const, cap: 'round' as const };
  const ln = { stroke: ink, width: 3.4, cap: 'round' as const, join: 'round' as const };
  const e = { fill: ink, line: fill };
  switch (kind) {
    case 'x':
      return [
        path('M-40 -38C-14 -12 14 14 42 40', { stroke: red, width: 17, cap: 'round' }),
        path('M38 -42C12 -10 -16 16 -40 42', { stroke: red, width: 15, cap: 'round' }),
      ];
    case 'start':
      return [circle(0, 0, 26, { fill, stroke: red, width: 7 }), circle(0, 0, 9, { fill: red })];
    case 'skull':
      return [emblem('skull', 0, 0, 96, e)];
    case 'cave':
      return [
        path('M-50 40C-48 -8 -30 -40 -4 -44C28 -48 46 -10 50 40Z', p),
        path('M-20 40C-20 10 -10 -6 2 -6C16 -6 22 14 22 40Z', { fill: ink }),
        path('M-36 6L-28 18M30 -14L36 0M-14 -28L-6 -20', ln),
      ];
    case 'peak':
      return [
        path('M-70 44L-30 -12L-16 4L10 -50L34 -8L46 -20L78 44', p),
        path('M10 -50L16 -18L6 -4L18 22M46 -20L48 4L40 18M-30 -12L-28 10L-36 24', ln),
        path('M24 -22L34 -2M30 -8L46 24M14 -34L22 -16', { ...ln, width: 2.2 }),
      ];
    case 'forest':
      return [
        [-34, 8],
        [32, 4],
        [-2, -14],
        [-14, 24],
        [22, 28],
      ].flatMap(([x, y]) => [
        path(`M${x} ${y! + 8}V${y! + 22}`, { ...ln, width: 5 }),
        path(
          `M${x! - 20} ${y! + 8}C${x! - 30} ${y! - 6} ${x! - 16} ${y! - 18} ${x! - 10} ${y! - 16}C${x! - 6} ${y! - 32} ${x! + 12} ${y! - 30} ${x! + 12} ${y! - 14}C${x! + 26} ${y! - 14} ${x! + 28} ${y! + 6} ${x! + 18} ${y! + 8}Z`,
          p,
        ),
      ]);
    case 'palm':
      return [-32, 4, 36].flatMap((x, i) => {
        const y = [6, -14, 12][i]!;
        return [
          path(`M${x} ${y + 34}C${x + 6} ${y + 14} ${x + 4} ${y} ${x + 2} ${y - 12}`, {
            ...ln,
            width: 6,
          }),
          path(
            `M${x + 2} ${y - 12}c-10 -14 -22 -12 -28 -2M${x + 2} ${y - 12}c-6 -18 -14 -24 -22 -22M${x + 2} ${y - 12}c4 -18 14 -22 22 -18M${x + 2} ${y - 12}c12 -12 24 -8 28 4M${x + 2} ${y - 12}c-14 -2 -22 6 -24 16M${x + 2} ${y - 12}c14 0 20 8 22 18`,
            { ...ln, width: 4.5 },
          ),
        ];
      });
    case 'village':
      return [
        [-30, 14],
        [26, 18],
        [-2, -14],
      ].flatMap(([x, y]) => [
        rect(x! - 17, y!, 34, 22, p),
        path(`M${x! - 24} ${y}L${x} ${y! - 20}L${x! + 24} ${y}Z`, p),
        rect(x! - 5, y! + 8, 10, 14, { fill: ink }),
      ]);
    case 'tower':
      return [emblem('tower', 0, 0, 96, { fill, outline: ink, outlineWidth: 4, line: ink })];
    case 'ruin':
      return [
        path('M-46 40V-20H-30V40M-12 40V-36H4V40M24 40V6L38 -2V40', p),
        path('M-52 -20H-22V-30H-52ZM-18 -36H10V-46H-18ZM-56 40H52', p),
        path('M44 34l12 -6 6 12', p),
      ];
    case 'lake':
      return [
        path(
          'M-54 4C-50 -26 -16 -24 4 -28C30 -32 58 -14 54 8C50 32 18 26 -6 30C-32 34 -58 26 -54 4Z',
          p,
        ),
        path('M-30 -4q8 -6 16 0t16 0M-6 12q8 -6 16 0t16 0', { ...ln, width: 3 }),
      ];
    case 'stones':
      return Array.from({ length: 7 }, (_, i) => {
        const a = (i * Math.PI * 2) / 7 - 0.4;
        const [x, y] = [Math.cos(a) * 42, Math.sin(a) * 26];
        return path(
          `M${x - 7} ${y + 14}L${x - 6} ${y - 12}L${x + 2} ${y - 18}L${x + 8} ${y - 8}L${x + 7} ${y + 14}Z`,
          p,
        );
      });
    case 'cross':
      return [
        path('M-30 40C-28 22 28 22 30 40Z', p),
        path('M0 28V-38M-20 -18H20', { ...ln, width: 9 }),
      ];
    case 'ship':
      return [emblem('ship', 0, 0, 104, e)];
    default:
      return [
        {
          type: 'group',
          rotate: -18,
          items: [
            path('M-52 6C-40 34 32 36 50 2L34 8L28 -2L16 10L-10 8Z', p),
            path('M-14 8L-20 -44M-34 -26L-2 -34M14 8L20 -22', { ...ln, width: 5 }),
            path('M-32 -24C-26 -14 -10 -14 -4 -30L-12 -8L-20 -14L-26 -4Z', p),
            circle(-24, 16, 4, { fill: ink }),
            circle(-6, 19, 4, { fill: ink }),
          ],
        },
        path('M-62 40q10 -8 20 0t20 0t20 0t20 0t20 0', { ...ln, width: 3.4 }),
      ];
  }
}
function compass(
  x: number,
  y: number,
  r: number,
  ink: string,
  red: string,
  paper: string,
): Shape[] {
  const point = (a: number, len: number, w: number, dark: string, light: string): Shape[] => {
    const at = (q: number, k: number): Pt => [x + Math.sin(q) * k, y - Math.cos(q) * k];
    return [
      path(polygon([[x, y], at(a - Math.PI / w, r * 0.24), at(a, len)]), {
        fill: light,
        stroke: ink,
        width: 1.6,
        join: 'round',
      }),
      path(polygon([[x, y], at(a + Math.PI / w, r * 0.24), at(a, len)]), {
        fill: dark,
        stroke: ink,
        width: 1.6,
        join: 'round',
      }),
    ];
  };
  return [
    circle(x, y, r * 0.72, { stroke: ink, width: 2 }),
    circle(x, y, r * 0.64, { stroke: ink, width: 1 }),
    ...[1, 3, 5, 7].flatMap((i) => point((i * Math.PI) / 4, r * 0.62, 8, ink, paper)),
    ...[0, 2, 4, 6].flatMap((i) => point((i * Math.PI) / 4, r * 0.94, 4, i ? ink : red, paper)),
    text('北', x, y - r - 13, 25, { anchor: 'middle', family: HAND, weight: 700, fill: ink }),
  ];
}
/** 路線：依序經過的點之間彎一點，變成一長串虛線 */
export function routePath(d: MapDoc): string {
  const pts = d.marks.filter((m) => m.route).map((m): Pt => [m.x, m.y]);
  if (pts.length < 2) return '';
  const r = createRandom(`route-${d.seed}`);
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    out.push(p);
    const q = pts[i + 1];
    if (!q) return;
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const bend = r.range(0.08, 0.2) * (i % 2 ? 1 : -1);
    out.push([p[0] + dx * 0.5 - dy * bend, p[1] + dy * 0.5 + dx * bend]);
  });
  return smooth(out);
}

export function mapShapes(d: MapDoc): Shape[] {
  const [paper, edge, land] = PAPER[d.paper];
  const ink = d.ink;
  const shore = coast(d);
  const r = createRandom(`scenery-${d.seed}`);
  const soft = mix(ink, paper, 0.45);
  const items: Shape[] = [
    rect(-60, -60, W + 120, H + 120, { fill: paper }),
    ...paperGrain(W, H, d.seed, { amount: 0.6 + d.age / 60 }),
  ];
  if (d.age) {
    for (let i = 0; i < Math.round(d.age / 14); i++) {
      const [x, y, k] = [r.range(0, W), r.range(0, H), r.range(80, 230)];
      items.push(
        circle(x, y, k, {
          fill: radial(
            x,
            y,
            k,
            [0, `rgba(110,70,20,${(d.age / 700).toFixed(3)})`],
            [1, 'rgba(110,70,20,0)'],
          ),
        }),
      );
    }
  }
  if (d.paper === 'blood')
    for (let i = 0; i < 16; i++) {
      const [x, y] = [W - 210 + r.signed() * 130, 160 + r.signed() * 100];
      items.push(
        circle(x, y, i < 3 ? r.range(26, 44) : r.range(2, 13), { fill: '#7c1b12', opacity: 0.55 }),
      );
    }
  if (d.grid)
    items.push(
      path(
        Array.from({ length: 11 }, (_, i) => `M${(i + 1) * 100} 40V${H - 40}`).join('') +
          Array.from({ length: 7 }, (_, i) => `M40 ${(i + 1) * 100}H${W - 40}`).join(''),
        { stroke: ink, width: 1, opacity: 0.28 },
      ),
    );
  /* 海岸外的水紋 */
  for (const [i, g] of [46, 31, 17].entries())
    items.push(
      path(smooth(coast(d, g), true), { stroke: ink, width: 1.6, opacity: 0.22 + i * 0.13 }),
    );
  items.push(path(smooth(shore, true), { fill: land, stroke: ink, width: 5, join: 'round' }));
  const ticks = shore
    .filter((_, i) => i % 2 === 0)
    .map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h${(x < W / 2 ? 1 : -1) * 13}`)
    .join('');
  items.push(path(ticks, { stroke: ink, width: 1.6, opacity: 0.45 }));

  /* 山林：避開地標、路線與海岸 */
  const taken: (readonly [number, number, number])[] = [
    ...d.marks.map((m) => [m.x, m.y + m.size * 0.16, m.size * 0.62 + 16] as const),
    ...d.marks
      .filter((m) => m.name.trim())
      .map((m) => [m.x, m.y + m.size * 0.62 + 14, 58] as const),
  ];
  const stops = d.marks.filter((m) => m.route);
  stops.slice(1).forEach((m, i) => {
    const p = stops[i]!;
    for (let t = 0.15; t < 0.95; t += 0.14)
      taken.push([p.x + (m.x - p.x) * t, p.y + (m.y - p.y) * t, 34]);
  });
  if (d.scenery) {
    const found: [number, number, Mark['kind'], number][] = [];
    for (let i = 0; i < 900 && found.length < 34; i++) {
      const p: Pt = [r.range(120, W - 120), r.range(120, H - 120)];
      if (!inside(p, shore) || gapTo(p, shore) < 40) continue;
      const high = Math.hypot((p[0] - W / 2) / 430, (p[1] - 440) / 300);
      const kind = high < 0.3 ? 'peak' : r.next() < 0.75 ? 'forest' : 'palm';
      const size = kind === 'peak' ? r.range(50, 74) : r.range(34, 48);
      if (taken.some(([x, y, k]) => Math.hypot(x - p[0], y - p[1]) < k + size * 0.55)) continue;
      taken.push([p[0], p[1], size * 0.6]);
      found.push([p[0], p[1], kind, size]);
    }
    found.sort((a, b) => a[1] - b[1]);
    for (const [x, y, kind, size] of found)
      items.push({ type: 'group', x, y, scale: size / 100, items: glyph(kind, soft, soft, land) });
  }
  /* 海上的波浪與怪物 */
  for (let i = 0, n = 0; i < 200 && n < 16; i++) {
    const p: Pt = [r.range(60, W - 60), r.range(120, H - 90)];
    if (
      inside(p, shore) ||
      gapTo(p, shore) < 74 ||
      d.marks.some((m) => Math.hypot(m.x - p[0], m.y - p[1]) < m.size + 30)
    )
      continue;
    items.push(
      path(`M${p[0] - 22} ${p[1]}q7 -9 14 0t14 0t14 0`, {
        stroke: ink,
        width: 2,
        opacity: 0.5,
        cap: 'round',
      }),
    );
    n++;
  }
  if (d.monster) {
    const [x, y] = [170, 214];
    items.push(
      emblem('octopus', x, y, 150, { fill: ink, line: paper }),
      path(`M${x - 88} ${y + 62}q11 -13 22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0`, {
        stroke: paper,
        width: 16,
      }),
      path(`M${x - 88} ${y + 58}q11 -13 22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0`, {
        stroke: ink,
        width: 3,
      }),
    );
  }
  if (d.compass) items.push(...compass(W - 142, H - 178, 78, ink, d.red, paper));
  const way = routePath(d);
  if (way) items.push(path(way, { stroke: d.red, width: 6, dash: [17, 14], cap: 'round' }));
  for (const m of [...d.marks].sort((a, b) => Number(a.kind === 'x') - Number(b.kind === 'x'))) {
    items.push({
      type: 'group',
      x: m.x,
      y: m.y,
      scale: m.size / 100,
      items: glyph(m.kind, ink, d.red, land),
    });
    const name = m.name.trim();
    if (name) {
      const at = m.y + m.size * 0.62 + 12;
      const under = inside([m.x, at], shore) ? land : paper;
      items.push(
        text(name, m.x, at, 23, {
          anchor: 'middle',
          family: HAND,
          weight: 700,
          stroke: under,
          width: 7,
          fill: under,
        }),
        text(name, m.x, at, 23, { anchor: 'middle', family: HAND, weight: 700, fill: ink }),
      );
    }
  }
  const title = d.title.trim();
  if (title) {
    const size = fitSize(title, 46, 560);
    const w = estimateTextWidth(title, size) / 2 + 46;
    const [x, y] = [W / 2, 74];
    const p = { fill: land, stroke: ink, width: 3, join: 'round' as const };
    items.push(
      path(
        `M${x - w} ${y - 22}L${x - w - 62} ${y - 10}L${x - w - 40} ${y + 14}L${x - w - 58} ${y + 42}L${x - w + 6} ${y + 34}Z`,
        p,
      ),
      path(
        `M${x + w} ${y - 22}L${x + w + 62} ${y - 10}L${x + w + 40} ${y + 14}L${x + w + 58} ${y + 42}L${x + w - 6} ${y + 34}Z`,
        p,
      ),
      path(
        `M${x - w} ${y - 34}Q${x} ${y - 50} ${x + w} ${y - 34}V${y + 30}Q${x} ${y + 14} ${x - w} ${y + 30}Z`,
        p,
      ),
      text(title, x, y - 9, size, { anchor: 'middle', family: HAND, weight: 700, fill: ink }),
    );
  }
  if (d.verse.trim())
    items.push(
      text(
        d.verse.trim(),
        W / 2,
        H - 58,
        fitSize(d.verse.trim(), 27, d.compass ? W - 560 : W - 200),
        {
          anchor: 'middle',
          family: HAND,
          fill: ink,
        },
      ),
    );
  /* 摺痕與暗下來的邊 */
  if (d.age > 20) {
    const o = d.age / 260;
    for (const x of [W / 3, (W * 2) / 3])
      items.push(
        line(x, 0, x, H, { stroke: '#ffffff', width: 3, opacity: o }),
        line(x + 2.5, 0, x + 2.5, H, { stroke: edge, width: 2, opacity: o }),
      );
    items.push(
      line(0, H / 2, W, H / 2, { stroke: '#ffffff', width: 3, opacity: o }),
      line(0, H / 2 + 2.5, W, H / 2 + 2.5, { stroke: edge, width: 2, opacity: o }),
    );
  }
  const rim = ragged(d.seed, 24);
  const shade = d.burnt ? '#1c0f06' : edge;
  for (const [w, o] of [
    [86, 0.07],
    [58, 0.1],
    [34, 0.15],
    [18, d.burnt ? 0.5 : 0.2],
    [7, d.burnt ? 0.9 : 0.3],
  ] as const)
    items.push(
      path(polygon(rim), {
        stroke: d.burnt && w < 40 ? shade : edge,
        width: w,
        opacity: o,
        join: 'round',
      }),
    );
  return items;
}
const bounds = (pts: readonly Pt[]) => {
  const xs = pts.map((p) => Math.min(W, Math.max(0, p[0])));
  const ys = pts.map((p) => Math.min(H, Math.max(0, p[1])));
  const [x, y] = [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys))];
  return { x, y, w: Math.ceil(Math.max(...xs)) - x, h: Math.ceil(Math.max(...ys)) - y };
};
const sheet = (d: MapDoc, more: readonly Shape[] = []): Shape => ({
  type: 'group',
  clip: polygon(ragged(d.seed, 24)),
  items: [...mapShapes(d), ...more],
});
/** 一片：撕開的地方露出淺色的紙芯 */
const torn = (d: MapDoc, piece: readonly Pt[]): Shape => ({
  type: 'group',
  clip: polygon(piece),
  items: [
    sheet(d, [path(polygon(piece), { stroke: '#fff6df', width: 9, opacity: 0.9, join: 'round' })]),
  ],
});
/** spread：把每一片稍微分開來看 */
export function mapPicture(d: MapDoc, spread = false): Picture {
  const list = piecesOf(d);
  if (list.length < 2 || !spread) return { width: W, height: H, items: [sheet(d)] };
  const gap = 34;
  return {
    width: W + gap * 4,
    height: H + gap * 4,
    items: list.map((p, i) => {
      const b = bounds(p);
      const [dx, dy] = [(b.x + b.w / 2) / W - 0.5, (b.y + b.h / 2) / H - 0.5];
      return {
        type: 'group' as const,
        x: gap * 2 + dx * gap * 3,
        y: gap * 2 + dy * gap * 3,
        rotate: ((i % 2 ? 1 : -1) * (1 + (i % 3))) / 2,
        items: [torn(d, p)],
      };
    }),
  };
}
export function piecePicture(d: MapDoc, i: number): Picture {
  const p = piecesOf(d)[i]!;
  const b = bounds(p);
  return {
    width: b.w,
    height: b.h,
    items: [{ type: 'group', x: -b.x, y: -b.y, items: [torn(d, p)] }],
  };
}
