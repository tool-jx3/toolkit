import { PICTURE_FONT, PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  arcText,
  circle,
  createRandom,
  fitSize,
  linear,
  mix,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import type { SpiritDoc } from './model';
import { H, layout, type Mark, type Plan, pointerAt, spelledAt, W } from './motion';

export const HAND = `"LXGW WenKai TC", ${PICTURE_FONT}`;
const LOOK = {
  wood: { ink: '#2a170a', base: '#b67c42', frame: '#4a2a12', family: PICTURE_SERIF },
  black: { ink: '#d8b25a', base: '#17151a', frame: '#d8b25a', family: PICTURE_SERIF },
  paper: { ink: '#2f2c33', base: '#efe6cf', frame: '#8a7f66', family: HAND },
} as const;

function back(d: SpiritDoc): Shape[] {
  const l = LOOK[d.board];
  const r = createRandom(`spirit-back-${d.board}`);
  const out: Shape[] = [rect(0, 0, W, H, { fill: l.base })];
  if (d.board === 'wood') {
    for (let i = 0; i < 46; i++) {
      const y = r.range(-20, H + 20);
      const pts = Array.from({ length: 9 }, (_, k) => [k * 120, y + r.signed() * 9] as const);
      out.push(
        path(smooth(pts), {
          stroke: r.next() < 0.6 ? '#7a4a20' : '#dda86a',
          width: r.range(1, 7),
          opacity: r.range(0.08, 0.28),
        }),
      );
    }
    out.push(
      rect(0, 0, W, H, {
        fill: radial(
          W / 2,
          H / 2,
          W * 0.62,
          [0, 'rgba(40,18,4,0)'],
          [0.55, 'rgba(40,18,4,0.05)'],
          [1, 'rgba(40,18,4,0.6)'],
        ),
      }),
    );
  } else if (d.board === 'paper')
    out.push(
      ...paperGrain(W, H, 'spirit'),
      path(`M${W / 2} 0V${H}M0 ${H / 2}H${W}`, { stroke: '#7c7158', width: 1.5, opacity: 0.35 }),
      rect(0, 0, W, H, {
        fill: radial(W / 2, H / 2, W * 0.62, [0, 'rgba(120,90,30,0)'], [1, 'rgba(120,90,30,0.3)']),
      }),
    );
  else
    out.push(
      rect(0, 0, W, H, {
        fill: radial(W / 2, H * 0.4, W * 0.6, [0, 'rgba(120,90,160,0.24)'], [1, 'rgba(0,0,0,0.3)']),
      }),
    );
  if (d.board !== 'paper') {
    out.push(
      rect(20, 20, W - 40, H - 40, { stroke: l.frame, width: 5, radius: 26 }),
      rect(32, 32, W - 64, H - 64, { stroke: l.frame, width: 1.5, radius: 18 }),
    );
    for (const [x, y] of [
      [52, 52],
      [W - 52, 52],
      [52, H - 52],
      [W - 52, H - 52],
    ] as const)
      out.push(path(polygon(star(x, y, 11, 8, 0.45)), { fill: l.ink }));
  }
  return out;
}

/** 太陽與月亮 */
function signs(d: SpiritDoc): Shape[] {
  const l = LOOK[d.board];
  const p = { stroke: l.ink, width: 3 };
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const k = i % 2 ? 40 : 48;
    return `M${108 + Math.cos(a) * 32} ${98 + Math.sin(a) * 32}L${108 + Math.cos(a) * k} ${98 + Math.sin(a) * k}`;
  }).join('');
  const face = (x: number) =>
    path(`M${x - 11} 92h7M${x + 4} 92h7M${x - 8} 108q8 7 16 0M${x} 95v7`, {
      stroke: l.ink,
      width: 2.4,
      cap: 'round',
    });
  return [
    circle(108, 98, 26, p),
    path(rays, p),
    face(108),
    path(`M${W - 96} 62a37 37 0 1 0 22 60a31 31 0 1 1 -22 -60z`, { fill: l.ink }),
    path(polygon(star(W - 84, 92, 9, 5, 0.42)), { fill: l.ink }),
  ];
}

const markText = (d: SpiritDoc, m: Mark, fill: string): Shape =>
  text(
    m.text,
    m.x,
    m.y,
    m.key.startsWith('[')
      ? fitSize(m.text, m.size, m.key === `[${d.bye.trim().toUpperCase()}]` ? 420 : 120)
      : m.size,
    {
      anchor: 'middle',
      fill,
      weight: 700,
      rotate: m.rotate,
      family: LOOK[d.board].family,
    },
  );

export function boardPicture(d: SpiritDoc): Picture {
  const l = LOOK[d.board];
  return {
    width: W,
    height: H,
    items: [
      ...back(d),
      ...signs(d),
      ...(d.title.trim()
        ? [
            text(d.title.trim(), W / 2, 100, fitSize(d.title.trim(), 38, 370), {
              anchor: 'middle',
              fill: l.ink,
              weight: 700,
              family: l.family,
            }),
          ]
        : arcText('✦ ✦ ✦', W / 2, 1000, 900, 26, { fill: l.ink })),
      ...layout(d).map((m) => markText(d, m, l.ink)),
    ],
  };
}

/** 指針：洞在 (0, 0) */
function pointer(kind: SpiritDoc['pointer']): Shape[] {
  if (kind === 'coin') {
    const edge = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return `M${Math.cos(a) * 36} ${Math.sin(a) * 36}L${Math.cos(a) * 40} ${Math.sin(a) * 40}`;
    }).join('');
    return [
      circle(3, 7, 43, { fill: '#000000', opacity: 0.35 }),
      circle(0, 0, 42, {
        stroke: '#8d5b27',
        width: 3,
        fill: linear(-30, -40, 30, 40, [0, '#f0c088'], [0.5, '#b97a3c'], [1, '#8a5525']),
        opacity: 0.8,
      }),
      path(edge, { stroke: '#6b4018', width: 1.5 }),
      circle(0, 0, 31, { stroke: '#7a4b1f', width: 2 }),
    ];
  }
  if (kind === 'glass')
    return [
      circle(4, 9, 53, { fill: '#000000', opacity: 0.25 }),
      circle(0, 0, 52, {
        fill: 'rgba(210,232,240,0.28)',
        stroke: 'rgba(240,250,255,0.85)',
        width: 4,
      }),
      circle(0, 0, 38, { stroke: 'rgba(240,250,255,0.55)', width: 2 }),
      path('M-34 -22a41 41 0 0 1 26 -19', {
        stroke: '#ffffff',
        width: 6,
        cap: 'round',
        opacity: 0.9,
      }),
    ];
  /* 心形木片：尖端朝上，中間的洞看得到字 */
  const heart =
    'M0 -74C16 -44 66 -14 66 40C66 78 28 98 0 74C-28 98 -66 78 -66 40C-66 -14 -16 -44 0 -74Z';
  const hole = 'M34 0A34 34 0 1 0 -34 0A34 34 0 1 0 34 0Z';
  return [
    { type: 'group', x: 5, y: 12, items: [path(heart + hole, { fill: '#000000', opacity: 0.35 })] },
    path(heart + hole, {
      fill: linear(-60, -70, 60, 90, [0, '#e2b577'], [0.5, '#b98446'], [1, '#8a5a28']),
      stroke: '#4a2c10',
      width: 2.5,
    }),
    circle(0, 0, 36, { stroke: '#d9b35a', width: 6 }),
    circle(0, 0, 32, { fill: 'rgba(235,245,250,0.16)', stroke: '#6d4f1c', width: 1.5 }),
    path('M-24 -14a28 28 0 0 1 16 -12', {
      stroke: '#ffffff',
      width: 3,
      cap: 'round',
      opacity: 0.75,
    }),
    circle(-40, 46, 5, { fill: '#5d3b16' }),
    circle(40, 46, 5, { fill: '#5d3b16' }),
    circle(0, 60, 5, { fill: '#5d3b16' }),
  ];
}

/** 一格動畫；board 是先畫好的板子（沒有時直接用圖元） */
export function framePicture(
  d: SpiritDoc,
  plan: Plan,
  marks: readonly Mark[],
  t: number,
  board: CanvasImageSource | null,
): Picture {
  const [x, y, turn] = pointerAt(plan, d, t);
  const items: Shape[] = board
    ? [{ type: 'image', source: board, x: 0, y: 0, w: W, h: H }]
    : [...boardPicture(d).items];
  const now = plan.steps.find((s) => t >= s.from - 0.05 && t <= s.to);
  const m = now && marks.find((v) => v.key === now.key);
  if (m) {
    const glow = d.board === 'black' ? '#fff0c2' : '#ffdf9a';
    items.push(
      circle(m.x, m.y, 56, {
        fill: radial(m.x, m.y, 56, [0, alpha(glow, 0.7)], [1, alpha(glow, 0)]),
      }),
      markText(d, m, d.board === 'black' ? '#fff6da' : mix(LOOK[d.board].ink, '#a01810', 0.6)),
    );
  }
  items.push({ type: 'group', x, y, rotate: turn, items: pointer(d.pointer) });
  if (d.caption) {
    const said = spelledAt(plan, t);
    if (said) {
      const size = fitSize(said, 28, W - 160);
      items.push(
        rect(60, H - 46, W - 120, 38, { fill: 'rgba(0,0,0,0.62)', radius: 19 }),
        text(said, W / 2, H - 26, size, { anchor: 'middle', fill: '#fff4d6', weight: 700 }),
      );
    }
  }
  return { width: W, height: H, items };
}
