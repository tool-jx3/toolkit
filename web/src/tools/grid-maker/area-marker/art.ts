import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, num } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  arcText,
  circle,
  createRandom,
  fitSize,
  lightness,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { extent, hitCells, hole, shift } from './geometry';
import type { AreaDoc, Look, Mark } from './model';

const mid = { anchor: 'middle' } as const;
/** 範圍的外框（px，起點是 (0, 0)） */
export function outline(d: AreaDoc): string {
  const r = d.size * d.cell;
  const disc = (q: number, sweep: 0 | 1) =>
    `M${-q} 0A${q} ${q} 0 1 ${sweep} ${q} 0A${q} ${q} 0 1 ${sweep} ${-q} 0Z`;
  if (d.kind === 'circle') return disc(r, 1);
  if (d.kind === 'ring') {
    const h = hole(d) * d.cell;
    return disc(r, 1) + (h ? disc(h, 0) : '');
  }
  const o = shift(d) * d.cell;
  if (d.kind === 'square')
    return `M${o - r / 2} ${o - r / 2}H${o + r / 2}V${o + r / 2}H${o - r / 2}Z`;
  const a = (d.turn * Math.PI) / 180;
  const at = (u: number, v: number) =>
    `${num(u * Math.cos(a) - v * Math.sin(a))} ${num(u * Math.sin(a) + v * Math.cos(a))}`;
  if (d.kind === 'line') {
    const w = (d.width * d.cell) / 2;
    return `M${at(0, o - w)}L${at(r, o - w)}L${at(r, o + w)}L${at(0, o + w)}Z`;
  }
  const h = (d.angle * Math.PI) / 360;
  return `M0 0L${at(r * Math.cos(h), -r * Math.sin(h))}A${r} ${r} 0 0 1 ${at(r * Math.cos(h), r * Math.sin(h))}Z`;
}
/** 散在範圍裡的小圖樣 */
function motifs(d: AreaDoc, px: number): Shape[] {
  if (d.theme === 'plain') return [];
  const r = createRandom(`area-${d.theme}`);
  const light = mix(d.color, '#ffffff', 0.55);
  const deep = mix(d.color, '#000000', 0.3);
  const step = d.cell * (d.theme === 'poison' || d.theme === 'dark' ? 0.9 : 0.78);
  const out: Shape[] = [];
  const n = Math.min(26, Math.ceil(px / step));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = (i + 0.5 - n / 2) * step + r.signed() * step * 0.36;
      const y = (j + 0.5 - n / 2) * step + r.signed() * step * 0.36;
      const s = step * r.range(0.32, 0.72);
      const o = r.range(0.3, 0.85);
      if (d.theme === 'fire')
        out.push({
          type: 'group',
          x,
          y,
          rotate: r.signed() * 14,
          opacity: o,
          items: [emblem('flame', 0, 0, s, { fill: light })],
        });
      else if (d.theme === 'ice') {
        let f = '';
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const p = (q: number, b: number) => `${num(Math.cos(b) * q)} ${num(Math.sin(b) * q)}`;
          f += `M0 0L${p(s / 2, a)}M${p(s * 0.3, a)}L${p(s * 0.46, a + 0.42)}M${p(s * 0.3, a)}L${p(s * 0.46, a - 0.42)}`;
        }
        out.push({
          type: 'group',
          x,
          y,
          rotate: r.range(0, 60),
          opacity: o,
          items: [path(f, { stroke: '#ffffff', width: Math.max(1, s * 0.07), cap: 'round' })],
        });
      } else if (d.theme === 'poison')
        out.push(
          circle(x, y, s * 0.42, {
            stroke: light,
            width: Math.max(1, s * 0.06),
            fill: alpha(light, 0.2),
            opacity: o,
          }),
          circle(x - s * 0.13, y - s * 0.13, s * 0.08, { fill: '#ffffff', opacity: o }),
        );
      else if (d.theme === 'bolt')
        out.push({
          type: 'group',
          x,
          y,
          rotate: r.range(-50, 50),
          opacity: o,
          items: [emblem('lightning', 0, 0, s, { fill: '#fffbe0' })],
        });
      else if (d.theme === 'holy')
        out.push(path(polygon(star(x, y, s * 0.46, 4, 0.2)), { fill: '#fffdf0', opacity: o }));
      else {
        const pts = Array.from(
          { length: 8 },
          (_, k) =>
            [
              x + Math.cos((k * Math.PI) / 4) * s * r.range(0.6, 1),
              y + Math.sin((k * Math.PI) / 4) * s * r.range(0.45, 0.8),
            ] as const,
        );
        out.push(
          path(smooth(pts, true), { fill: r.next() < 0.5 ? deep : light, opacity: o * 0.4 }),
        );
      }
    }
  return out;
}
export function areaPicture(d: AreaDoc): Picture {
  const n = extent(d);
  const px = n * d.cell;
  const shape = outline(d);
  const r = d.size * d.cell;
  const stroke = Math.max(3, d.cell * 0.07);
  const reach = d.kind === 'square' ? r * 0.72 : r;
  /* 字放在形狀的中間（扇形、直線往前移） */
  const a = (d.turn * Math.PI) / 180;
  const out = d.kind === 'cone' ? r * 0.62 : d.kind === 'line' ? r / 2 : 0;
  const o = shift(d) * d.cell;
  const [lx, ly] =
    d.kind === 'square'
      ? [o, o]
      : d.kind === 'ring' && hole(d)
        ? [0, (-(d.size + hole(d)) / 2) * d.cell]
        : [
            Math.cos(a) * out - Math.sin(a) * (d.kind === 'line' ? o : 0),
            Math.sin(a) * out + Math.cos(a) * (d.kind === 'line' ? o : 0),
          ];
  const room =
    d.kind === 'cone'
      ? r * 0.62
      : d.kind === 'line'
        ? r * 0.8
        : d.kind === 'square'
          ? r * 0.85
          : r * 1.4;
  const long = d.size * d.per;
  const measure = d.showSize
    ? `${d.kind === 'circle' || d.kind === 'ring' ? '半徑' : d.kind === 'square' ? '邊長' : '長'} ${long} ${d.unit}`.trim()
    : '';
  const main = d.label.trim();
  const big = fitSize(
    main || ' ',
    Math.min(d.cell * 0.62, r * 0.4, d.kind === 'ring' ? (r - hole(d) * d.cell) * 0.42 : r),
    room,
    12,
  );
  const small = fitSize(
    measure || ' ',
    Math.min(d.cell * 0.38, r * 0.25, d.kind === 'ring' ? (r - hole(d) * d.cell) * 0.28 : r),
    room,
    10,
  );
  /* 直線的字順著線走，但不要上下顛倒 */
  const turn = d.kind === 'line' ? (d.turn > 90 && d.turn <= 270 ? d.turn - 180 : d.turn) : 0;
  const thin = d.kind === 'line' && d.width * d.cell < big + small * 1.4;
  const texts =
    thin && main && measure
      ? [
          {
            t: `${main}　${measure}`,
            s: fitSize(`${main}　${measure}`, Math.min(big, d.width * d.cell * 0.6), room, 10),
            y: 0,
          },
        ]
      : [
          main && {
            t: main,
            s: thin ? Math.min(big, d.width * d.cell * 0.6) : big,
            y: measure ? -small * 0.72 : 0,
          },
          measure && {
            t: measure,
            s: thin ? Math.min(small, d.width * d.cell * 0.6) : small,
            y: main ? big * 0.66 : 0,
          },
        ].filter((v) => !!v);
  const halo = mix(d.color, '#000000', 0.72);
  return {
    width: px,
    height: px,
    items: [
      {
        type: 'group',
        x: px / 2,
        y: px / 2,
        items: [
          ...(d.cells
            ? hitCells(d).map(([c, q]) =>
                rect(
                  (c - n / 2) * d.cell + 1.5,
                  (q - n / 2) * d.cell + 1.5,
                  d.cell - 3,
                  d.cell - 3,
                  { fill: d.color, opacity: 0.24, radius: 3 },
                ),
              )
            : []),
          path(shape, {
            fill: radial(
              0,
              0,
              reach,
              [0, alpha(mix(d.color, '#ffffff', 0.35), (d.alpha / 100) * 0.75)],
              [0.72, alpha(d.color, d.alpha / 100)],
              [1, alpha(mix(d.color, '#000000', 0.18), Math.min(1, (d.alpha / 100) * 1.35))],
            ),
          }),
          {
            type: 'group',
            clip: shape,
            opacity: Math.min(1, 0.35 + d.alpha / 100),
            items: motifs(d, px),
          },
          /* 線往內畫，圖的邊緣才不會切掉一半 */
          {
            type: 'group',
            clip: shape,
            items: [
              path(shape, {
                stroke: mix(d.color, '#000000', 0.35),
                width: stroke * 2.6,
                opacity: 0.55,
                join: 'round',
              }),
              path(shape, {
                stroke: mix(d.color, '#ffffff', 0.4),
                width: stroke * 1.3,
                join: 'round',
              }),
            ],
          },
          ...(d.grid
            ? [
                path(
                  Array.from({ length: n + 1 }, (_, i) => {
                    const p = (i - n / 2) * d.cell;
                    return `M${p} ${-px / 2}V${px / 2}M${-px / 2} ${p}H${px / 2}`;
                  }).join(''),
                  { stroke: '#ffffff', width: 1.5, opacity: 0.35 },
                ),
              ]
            : []),
          ...(d.kind === 'cone' || d.kind === 'line'
            ? [
                circle(0, 0, d.cell * 0.12, {
                  fill: '#ffffff',
                  stroke: halo,
                  width: Math.max(2, d.cell * 0.035),
                }),
              ]
            : []),
          {
            type: 'group',
            x: lx,
            y: ly,
            rotate: turn,
            items: texts.map((v) =>
              text(v.t, 0, v.y, v.s, {
                ...mid,
                weight: 700,
                fill: '#ffffff',
                stroke: halo,
                width: v.s * 0.2,
                join: 'round',
              }),
            ),
          },
        ],
      },
    ],
  };
}

/* ---------- 狀態標記 ---------- */
/** 300 × 300，透明 */
export function markShapes(m: Mark, look: Look): Shape[] {
  const deep = mix(m.color, '#000000', 0.42);
  const ink = lightness(m.color) > 0.72 ? '#1d1a17' : '#ffffff';
  const name = m.name.trim();
  if (look === 'ring') {
    /* 套在棋子外面的圈：中間是空的 */
    const band =
      'M4 150A146 146 0 1 1 296 150A146 146 0 1 1 4 150ZM40 150A110 110 0 1 0 260 150A110 110 0 1 0 40 150Z';
    return [
      path(band, { fill: linear(0, 0, 0, 300, [0, mix(m.color, '#ffffff', 0.16)], [1, deep]) }),
      circle(150, 150, 145, { stroke: deep, width: 4 }),
      circle(150, 150, 110, { stroke: deep, width: 4 }),
      ...arcText(name, 150, 150, 128, 32, { at: 90, span: 150, fill: ink, weight: 700 }),
      circle(150, 26, 36, { fill: m.color, stroke: '#ffffff', width: 4 }),
      emblem(m.emblem, 150, 26, 44, { fill: ink }),
    ];
  }
  if (look === 'tag') {
    const w = Math.max(96, Math.min(214, estimateTextWidth(name, 52) + 20));
    const x = 150 - (w + 74) / 2;
    /* 放大到差不多和圖一樣寬 */
    const k = 290 / (w + 80);
    return [
      {
        type: 'group',
        x: 150 - 150 * k,
        y: 150 - 148 * k,
        scale: k,
        items: [
          rect(x + 3, 107, w + 74, 92, { fill: '#000000', opacity: 0.25, radius: 46 }),
          rect(x, 102, w + 74, 92, {
            fill: linear(
              0,
              102,
              0,
              194,
              [0, mix(m.color, '#ffffff', 0.12)],
              [1, mix(m.color, '#000000', 0.18)],
            ),
            radius: 46,
            stroke: '#ffffff',
            width: 5,
          }),
          circle(x + 46, 148, 33, { fill: deep }),
          emblem(m.emblem, x + 46, 148, 46, { fill: '#ffffff' }),
          text(name, x + 82 + (w - 20) / 2, 149, fitSize(name, 50, w - 18), {
            ...mid,
            fill: ink,
            weight: 700,
          }),
        ],
      },
    ];
  }
  return [
    circle(150, 150, 146, { fill: deep }),
    circle(150, 150, 136, {
      fill: radial(150, 110, 190, [0, mix(m.color, '#ffffff', 0.22)], [1, m.color]),
    }),
    circle(150, 150, 126, { stroke: ink, width: 3, opacity: 0.55 }),
    emblem(m.emblem, 150, name ? 118 : 150, name ? 132 : 180, { fill: ink }),
    ...(name
      ? [text(name, 150, 222, fitSize(name, 54, 172), { ...mid, fill: ink, weight: 700 })]
      : []),
  ];
}
export const markPicture = (m: Mark, look: Look): Picture => ({
  width: 300,
  height: 300,
  items: markShapes(m, look),
});
export function marksPicture(d: AreaDoc): Picture {
  const cols = 5;
  const rows = Math.max(1, Math.ceil(d.marks.length / cols));
  return {
    width: cols * 320 + 20,
    height: rows * 320 + 20,
    items: d.marks.map(
      (m, i): Shape => ({
        type: 'group',
        x: 20 + (i % cols) * 320,
        y: 20 + Math.floor(i / cols) * 320,
        items: markShapes(m, d.look),
      }),
    ),
  };
}
/** A4（公釐 × 10 px），照直徑排滿，外面有裁切線 */
export const A4 = { width: 210, height: 297 };
export function markPages(d: AreaDoc): Picture[] {
  const list = d.marks.flatMap((m) => Array.from({ length: d.copies }, () => m));
  const [k, margin, gap] = [10, 10, 3];
  const cols = Math.max(1, Math.floor((A4.width - margin * 2 + gap) / (d.mm + gap)));
  const rows = Math.max(1, Math.floor((A4.height - margin * 2 + gap) / (d.mm + gap)));
  const per = cols * rows;
  const left = (A4.width - cols * (d.mm + gap) + gap) / 2;
  return Array.from(
    { length: Math.ceil(list.length / per) },
    (_, p): Picture => ({
      width: A4.width * k,
      height: A4.height * k,
      background: '#ffffff',
      items: list.slice(p * per, (p + 1) * per).flatMap((m, i): Shape[] => {
        const x = (left + (i % cols) * (d.mm + gap)) * k;
        const y = (margin + Math.floor(i / cols) * (d.mm + gap)) * k;
        const s = d.mm * k;
        return [
          { type: 'group', x, y, scale: s / 300, items: markShapes(m, d.look) },
          d.look === 'tag'
            ? rect(x, y + s * 0.27, s, s * 0.46, { stroke: '#9aa0a8', width: 1.5, dash: [8, 6] })
            : circle(x + s / 2, y + s / 2, s / 2 + 5, {
                stroke: '#9aa0a8',
                width: 1.5,
                dash: [8, 6],
              }),
        ];
      }),
    }),
  );
}
