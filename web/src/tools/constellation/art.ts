import {
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  arcText,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type Constellation, inSky, SKY, type SkyDoc } from './model';

const LOOK = {
  classic: {
    sky: '#12264a',
    deep: '#091630',
    star: '#fff6da',
    line: '#d9b765',
    name: '#f0d48a',
    page: '#f1e6cb',
    ink: '#4a3414',
    grid: '#8fa6cf',
    family: PICTURE_SERIF,
  },
  parchment: {
    sky: '#e6d0a0',
    deep: '#cfae73',
    star: '#4a2a12',
    line: '#8a4b22',
    name: '#6b2d12',
    page: '#d9bd87',
    ink: '#4a2a12',
    grid: '#8c6838',
    family: PICTURE_SERIF,
  },
  modern: {
    sky: '#0c0f1d',
    deep: '#05060d',
    star: '#ffffff',
    line: '#7fb4ff',
    name: '#d5e6ff',
    page: '#05060d',
    ink: '#dfe7f5',
    grid: '#33405f',
    family: PICTURE_FONT,
  },
} as const;
const LEGEND = 118;

/** 背景的星星：大小用冪次分布，暗的多、亮的少 */
export function fieldStars(
  d: Pick<SkyDoc, 'shape' | 'density' | 'milky' | 'seed'>,
): { x: number; y: number; r: number }[] {
  const { w, h } = SKY[d.shape];
  const r = createRandom(`field-${d.seed}`);
  const out: { x: number; y: number; r: number }[] = [];
  const tilt = r.range(-0.7, 0.7);
  const n = Math.round(d.density * 14);
  const [min, max, p] = [0.8, 4, -1.5];
  const size = (u: number) =>
    (u * (max ** (p + 1) - min ** (p + 1)) + min ** (p + 1)) ** (1 / (p + 1));
  const add = (x: number, y: number, k = 1) => {
    if (inSky(d.shape, x, y, -8)) out.push({ x, y, r: size(r.next()) * k });
  };
  for (let i = 0; i < n; i++) add(r.range(0, w), r.range(0, h));
  if (d.milky)
    for (let i = 0; i < n * 1.6; i++) {
      const u = r.range(-0.75, 0.75) * w;
      const v = (r.signed() + r.signed() + r.signed()) * 0.05 * w;
      add(
        w / 2 + u * Math.cos(tilt) - v * Math.sin(tilt),
        h / 2 + u * Math.sin(tilt) + v * Math.cos(tilt),
        0.6,
      );
    }
  return out;
}
const starSize = (mag: number) => 3.2 + mag * 1.75;

export function skyPicture(d: SkyDoc, player: boolean): Picture {
  const l = LOOK[d.style];
  const { w, h } = SKY[d.shape];
  const listed = !player && d.myths ? d.sets.filter((c) => c.name.trim() || c.myth.trim()) : [];
  const cols = d.shape === 'circle' ? 2 : 3;
  const extra = listed.length ? Math.ceil(listed.length / cols) * LEGEND + 60 : 0;
  const title = d.title.trim();
  const headH = title ? 110 : 0;
  const items: Shape[] = [rect(0, 0, w, h + extra + headH, { fill: l.page })];
  if (d.style !== 'modern')
    items.push(
      ...paperGrain(w, h + extra + headH, 'sky', { amount: d.style === 'parchment' ? 1.4 : 0.6 }),
    );
  if (title)
    items.push(
      text(title, w / 2, 72, fitSize(title, 56, w - 200), {
        anchor: 'middle',
        fill: l.ink,
        weight: 900,
        family: l.family,
      }),
    );
  items.push({ type: 'group', x: 0, y: headH, items: chart(d, player) });
  const cw = (w - 140) / cols;
  listed.forEach((c, i) => {
    const x = 70 + (i % cols) * cw;
    const y = headH + h + 20 + Math.floor(i / cols) * LEGEND;
    const name = c.name.trim() || '（沒有名字）';
    items.push(
      path(polygon(star(x + 12, y + 20, 13, 4, 0.36)), {
        fill: d.style === 'modern' ? l.line : l.name,
      }),
      text(name, x + 36, y + 21, fitSize(name, 28, cw * 0.5), {
        fill: d.style === 'classic' ? l.ink : l.name,
        weight: 700,
        family: l.family,
      }),
      ...wrapEstimated(c.myth.trim(), 21, cw - 70)
        .slice(0, 3)
        .map((t, k) => text(t, x + 36, y + 54 + k * 27, 21, { fill: l.ink, family: l.family })),
    );
  });
  return { width: w, height: h + extra + headH, items };
}
/** 圖上座標和星空座標差多少（標題佔掉的高度） */
export const chartTop = (d: SkyDoc): number => (d.title.trim() ? 110 : 0);

function chart(d: SkyDoc, player: boolean): Shape[] {
  const l = LOOK[d.style];
  const { w, h } = SKY[d.shape];
  const [cx, cy] = [w / 2, h / 2];
  const round = d.shape === 'circle';
  const R = w / 2 - 70;
  const area = round
    ? `M${cx + R} ${cy}A${R} ${R} 0 1 1 ${cx - R} ${cy}A${R} ${R} 0 1 1 ${cx + R} ${cy}Z`
    : `M60 60H${w - 60}V${h - 60}H60Z`;
  const inside: Shape[] = [
    path(area, { fill: radial(cx, cy * 0.9, Math.max(w, h) * 0.62, [0, l.sky], [1, l.deep]) }),
  ];
  const r = createRandom(`field-${d.seed}`);
  const tilt = r.range(-0.7, 0.7);
  if (d.milky) {
    const b = d.style === 'parchment' ? '#fff3d0' : d.style === 'classic' ? '#8fb0e6' : '#8a7bd0';
    const s = w * 0.17;
    inside.push({
      type: 'group',
      x: cx,
      y: cy,
      rotate: (tilt * 180) / Math.PI,
      items: [
        rect(-w, -s, w * 2, s * 2, {
          fill: linear(
            0,
            -s,
            0,
            s,
            [0, alpha(b, 0)],
            [0.5, alpha(b, d.style === 'parchment' ? 0.5 : 0.24)],
            [1, alpha(b, 0)],
          ),
        }),
      ],
    });
    /* 銀河裡一團一團的 */
    for (let i = 0; i < 16; i++) {
      const u = r.range(-0.6, 0.6) * w;
      const v = r.signed() * w * 0.05;
      const q = r.range(60, 170);
      const [x, y] = [
        cx + u * Math.cos(tilt) - v * Math.sin(tilt),
        cy + u * Math.sin(tilt) + v * Math.cos(tilt),
      ];
      inside.push(
        circle(x, y, q, { fill: radial(x, y, q, [0, alpha(b, 0.16)], [1, alpha(b, 0)]) }),
      );
    }
  }
  if (d.grid) {
    const g = { stroke: l.grid, width: 1.4, opacity: 0.42 };
    if (round) {
      for (const k of [0.25, 0.5, 0.75]) inside.push(circle(cx, cy, R * k, g));
      let spokes = '';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        spokes += `M${cx + Math.cos(a) * R * 0.06} ${cy + Math.sin(a) * R * 0.06}L${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R}`;
      }
      inside.push(
        path(spokes, g),
        circle(cx + R * 0.2, cy - R * 0.1, R * 0.68, { ...g, dash: [12, 10] }),
      );
    } else {
      let net = '';
      for (let i = 1; i < 6; i++) {
        const y = 60 + ((h - 120) * i) / 6;
        net += `M60 ${y - 60}Q${cx} ${y + 70} ${w - 60} ${y - 60}`;
      }
      for (let i = -6; i <= 6; i++)
        net += `M${cx + i * 90} 0Q${cx + i * 150} ${cy} ${cx + i * 185} ${h}`;
      inside.push(path(net, g));
    }
  }
  /* 背景的星星，合成一條路徑 */
  let dots = '';
  for (const s of fieldStars(d))
    dots += `M${(s.x + s.r).toFixed(1)} ${s.y.toFixed(1)}A${s.r.toFixed(2)} ${s.r.toFixed(2)} 0 1 1 ${(s.x - s.r).toFixed(1)} ${s.y.toFixed(1)}A${s.r.toFixed(2)} ${s.r.toFixed(2)} 0 1 1 ${(s.x + s.r).toFixed(1)} ${s.y.toFixed(1)}`;
  if (dots)
    inside.push(path(dots, { fill: l.star, opacity: d.style === 'parchment' ? 0.5 : 0.75 }));
  for (const c of d.sets) {
    if (!player)
      for (const [a, b] of c.lines) {
        const [p, q] = [c.stars[a]!, c.stars[b]!];
        /* 線不要碰到星星 */
        const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len];
        const [ga, gb] = [starSize(p.mag) + 6, starSize(q.mag) + 6];
        if (len > ga + gb)
          inside.push(
            line(p.x + ux * ga, p.y + uy * ga, q.x - ux * gb, q.y - uy * gb, {
              stroke: l.line,
              width: d.style === 'modern' ? 2 : 2.8,
              opacity: 0.9,
              cap: 'round',
              ...(d.style === 'parchment' ? { dash: [10, 7] } : {}),
            }),
          );
      }
    for (const s of c.stars) inside.push(...drawStar(d.style, s.x, s.y, s.mag));
    if (!player && d.names && c.name.trim() && c.stars.length) inside.push(...nameShapes(c, d));
  }
  const out: Shape[] = [{ type: 'group', clip: area, items: inside }];
  if (round) {
    out.push(circle(cx, cy, R, { stroke: d.style === 'modern' ? l.grid : l.ink, width: 5 }));
    if (d.style !== 'modern') {
      out.push(
        circle(cx, cy, R + 44, { stroke: l.ink, width: 3 }),
        circle(cx, cy, R + 52, { stroke: l.ink, width: 1.2 }),
      );
      let ticks = '';
      for (let i = 0; i < 180; i++) {
        const a = (i / 180) * Math.PI * 2;
        const k = i % 15 === 0 ? 22 : i % 5 === 0 ? 13 : 7;
        ticks += `M${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R}L${cx + Math.cos(a) * (R + k)} ${cy + Math.sin(a) * (R + k)}`;
      }
      out.push(path(ticks, { stroke: l.ink, width: 2 }));
      for (const [t, at] of [
        ['北', -90],
        ['東', 180],
        ['南', 90],
        ['西', 0],
      ] as const)
        out.push(
          ...arcText(t, cx, cy, R + 26, 30, { at, fill: l.ink, weight: 900, family: l.family }).map(
            (s) => s,
          ),
        );
    }
  } else
    out.push(
      path(area, { stroke: d.style === 'modern' ? l.grid : l.ink, width: 5 }),
      rect(44, 44, w - 88, h - 88, { stroke: d.style === 'modern' ? l.grid : l.ink, width: 1.6 }),
    );
  return out;
}
function drawStar(style: SkyDoc['style'], x: number, y: number, mag: number): Shape[] {
  const l = LOOK[style];
  const r = starSize(mag);
  if (style === 'modern')
    return [
      circle(x, y, r * 3.4, {
        fill: radial(
          x,
          y,
          r * 3.4,
          [0, alpha('#a9ccff', 0.55)],
          [0.35, alpha('#7fb4ff', 0.18)],
          [1, alpha('#7fb4ff', 0)],
        ),
      }),
      circle(x, y, r * 0.72, { fill: '#ffffff' }),
    ];
  return [
    ...(style === 'classic'
      ? [
          circle(x, y, r * 2.8, {
            fill: radial(x, y, r * 2.8, [0, alpha('#fff0c0', 0.4)], [1, alpha('#fff0c0', 0)]),
          }),
        ]
      : []),
    path(polygon(star(x, y, r * 1.35, mag >= 4 ? 8 : mag >= 2 ? 6 : 5, 0.46)), { fill: l.star }),
  ];
}
/** 名字放在星座的下面（放不下就放上面） */
function nameShapes(c: Constellation, d: SkyDoc): Shape[] {
  const l = LOOK[d.style];
  const xs = c.stars.map((s) => s.x);
  const ys = c.stars.map((s) => s.y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  let y = Math.max(...ys) + 46;
  if (!inSky(d.shape, x, y + 30, 24)) y = Math.min(...ys) - 60;
  const halo = LOOK[d.style].sky;
  const both = (t: string, yy: number, size: number, weight: number): Shape[] => [
    ...(
      [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
      ] as const
    ).map(([dx, dy]) =>
      text(t, x + dx, yy + dy, size, { anchor: 'middle', fill: halo, weight, family: l.family }),
    ),
    text(t, x, yy, size, { anchor: 'middle', fill: l.name, weight, family: l.family }),
  ];
  return [
    ...both(c.name.trim(), y, 31, 700),
    ...(c.latin.trim() ? both(c.latin.trim(), y + 30, 19, 400) : []),
  ];
}
export const mythText = (d: SkyDoc): string =>
  d.sets
    .filter((c) => c.name.trim() || c.myth.trim())
    .map((c) => `【${c.name.trim() || '（沒有名字）'}】${c.latin.trim()}\n${c.myth.trim()}`.trim())
    .join('\n\n');
