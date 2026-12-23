import type { Picture, Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { bow, charm, METAL_TONE as METAL, type Metal, twinkle } from '@/core/vector/charms';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { type Cut, type GemDoc, stageLevels } from './model';
import { faceLabel } from './strings';

const TAU = Math.PI * 2;
/** 寶石的外形：中心 (0, 0)，高約 420；round＝邊是圓滑的 */
export function outline(cut: Cut): { pts: Pt[]; round: boolean } {
  const ring = (n: number, f: (a: number) => Pt): Pt[] =>
    Array.from({ length: n }, (_, i) => f(-Math.PI / 2 + (TAU * i) / n));
  switch (cut) {
    case 'egg':
      return {
        round: true,
        pts: ring(16, (a) => [Math.cos(a) * (160 + 22 * Math.sin(a)), Math.sin(a) * 212]),
      };
    case 'round':
      return { round: true, pts: ring(16, (a) => [Math.cos(a) * 192, Math.sin(a) * 192]) };
    case 'heart':
      return {
        round: true,
        pts: Array.from({ length: 24 }, (_, i) => {
          const t = (TAU * i) / 24;
          return [
            Math.sin(t) ** 3 * 206,
            -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) *
              12.6 -
              26,
          ] as const;
        }),
      };
    case 'star':
      return { round: false, pts: star(0, 14, 226, 5, 0.56) };
    case 'drop':
      return {
        round: true,
        pts: Array.from({ length: 18 }, (_, i) => {
          const t = (TAU * i) / 18;
          return [Math.sin(t) * Math.sin(t / 2) ** 1.25 * 196, -Math.cos(t) * 218] as const;
        }),
      };
    case 'diamond':
      return {
        round: false,
        pts: [
          [0, -150],
          [92, -150],
          [148, -122],
          [208, -44],
          [112, 90],
          [0, 218],
          [-112, 90],
          [-208, -44],
          [-148, -122],
          [-92, -150],
        ],
      };
    case 'hex':
      return {
        round: false,
        pts: [
          [0, -214],
          [82, -170],
          [150, -122],
          [150, 0],
          [150, 122],
          [82, 170],
          [0, 214],
          [-82, 170],
          [-150, 122],
          [-150, 0],
          [-150, -122],
          [-82, -170],
        ],
      };
  }
}
const edge = (cut: Cut): string => {
  const o = outline(cut);
  return o.round ? smooth(o.pts, true) : polygon(o.pts);
};
const scaled = (pts: readonly Pt[], k: number, dy = 0): Pt[] =>
  pts.map(([x, y]) => [x * k, y * k + dy]);

/** 寶石本體（不含框） */
function stone(d: GemDoc, level: number): Shape[] {
  const { pts } = outline(d.cut);
  const clip = edge(d.cut);
  const r = createRandom(`gem-${d.cut}-${d.seed}`);
  const L = level / 100;
  const dirt = d.taintColor;
  /* 越混濁顏色越暗 */
  const base = mix(d.color, dirt, L * 0.62);
  const bright = mix(mix(d.color, '#ffffff', 0.62), dirt, L * 0.55);
  const deep = mix(mix(d.color, '#1c0630', 0.5), dirt, L * 0.7);
  const facets: Shape[] = [];
  const mid = scaled(pts, 0.8);
  const inner = scaled(pts, 0.56, -8);
  const n = pts.length;
  /* 光從左上來：面朝左上的亮 */
  const shade = (p: readonly Pt[], k: number, i: number) => {
    const x = p.reduce((a, q) => a + q[0], 0) / p.length;
    const y = p.reduce((a, q) => a + q[1], 0) / p.length;
    const lit = (-x * 0.55 - y * 0.85) / 210 + r.signed() * 0.42;
    const v = Math.max(-1, Math.min(1, lit)) * k;
    facets.push(
      path(polygon(p), {
        fill: v > 0 ? '#ffffff' : mix(deep, '#000000', 0.3),
        opacity: Math.abs(v) * (v > 0 ? 0.62 - 0.4 * L : 0.6),
      }),
    );
    if (i % 3 === 0)
      facets.push(
        path(polygon(p), { stroke: '#ffffff', width: 1.2, opacity: 0.32 * (1 - L * 0.7) }),
      );
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b, c, e] = [pts[i]!, pts[j]!, mid[i]!, mid[j]!];
    const m: Pt = [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2];
    const big = (p: Pt): Pt => [p[0] * 1.08, p[1] * 1.08];
    shade([big(a), big(b), m], 0.8, i);
    shade([big(a), m, c], 0.7, i + 1);
    shade([big(b), e, m], 0.7, i + 2);
    const [f, g] = [inner[i]!, inner[j]!];
    shade([c, e, i % 2 ? f : g], 0.9, i);
    shade(i % 2 ? [e, g, f] : [c, g, f], 0.62, i + 1);
  }
  const box = { top: Math.min(...pts.map((p) => p[1])), bottom: Math.max(...pts.map((p) => p[1])) };
  const tall = box.bottom - box.top;
  /* 混濁：從底下漲上來，上緣翻騰 */
  const mud: Shape[] = [];
  if (L > 0) {
    const y0 = box.bottom + 10 - tall * 1.08 * L ** 1.08;
    const wave = (up: number, k: number, seed: number): string => {
      const q = createRandom(`mud-${d.seed}-${seed}`);
      const line: Pt[] = Array.from({ length: 9 }, (_, i) => [
        -240 + i * 60,
        y0 - up + q.signed() * k * (0.35 + Math.sin(L * Math.PI) * 0.65),
      ]);
      return `${smooth(line)}L260 320L-260 320Z`;
    };
    mud.push(
      path(wave(34, 60, 1), { fill: dirt, opacity: 0.3 }),
      path(wave(14, 48, 2), { fill: dirt, opacity: 0.5 }),
      path(wave(-10, 36, 3), {
        fill: linear(0, y0 - 30, 0, y0 + 190, [0, alpha(dirt, 0.72)], [1, alpha(dirt, 0.96)]),
      }),
    );
    /* 往上捲的煙 */
    const wisps = Math.round(3 + L * 7);
    for (let i = 0; i < wisps; i++) {
      const x = r.range(-150, 150);
      const s = r.range(26, 64);
      const dir = r.next() < 0.5 ? -1 : 1;
      mud.push(
        path(
          `M${num(x)} ${num(y0 + 30)}C${num(x + dir * s)} ${num(y0 - s * 0.6)} ${num(x - dir * s * 0.9)} ${num(y0 - s * 1.2)} ${num(x + dir * s * 0.2)} ${num(y0 - s * 1.9)}C${num(x + dir * s * 0.7)} ${num(y0 - s * 2.3)} ${num(x + dir * s)} ${num(y0 - s * 1.7)} ${num(x + dir * s * 0.55)} ${num(y0 - s * 1.5)}`,
          { stroke: dirt, width: r.range(5, 13), cap: 'round', opacity: 0.5 },
        ),
      );
    }
    for (let i = 0; i < 12 * L; i++)
      mud.push(
        circle(r.range(-150, 150), r.range(y0, box.bottom), r.range(3, 12), {
          fill: mix(dirt, d.color, 0.35),
          opacity: 0.55,
        }),
      );
  }
  /* 裂痕：七成以後 */
  let cracks = '';
  const broken = Math.max(0, (L - 0.65) / 0.35);
  if (broken > 0) {
    const q = createRandom(`crack-${d.seed}`);
    for (let i = 0; i < Math.ceil(broken * 6); i++) {
      const a = q.range(0, TAU);
      let [x, y] = [q.range(-26, 26), q.range(-40, 20)];
      cracks += `M${num(x)} ${num(y)}`;
      for (let k = 0; k < 6; k++) {
        const s = 26 + 26 * broken;
        const t = a + q.signed() * 0.75;
        x += Math.cos(t) * s * q.range(0.6, 1.2);
        y += Math.sin(t) * s * q.range(0.6, 1.2);
        cracks += `L${num(x)} ${num(y)}`;
      }
    }
  }
  const glint = 1 - L * 0.75;
  return [
    {
      type: 'group',
      clip,
      items: [
        path(clip, {
          fill: linear(-90, box.top, 80, box.bottom, [0, bright], [0.42, base], [1, deep]),
          stroke: base,
          width: 4,
        }),
        ...facets,
        circle(40, box.bottom * 0.5, tall * 0.42, {
          fill: radial(
            40,
            box.bottom * 0.5,
            tall * 0.42,
            [0, alpha(mix(d.color, '#ffffff', 0.55), 0.55 * (1 - L))],
            [1, alpha(d.color, 0)],
          ),
        }),
        ...(d.inside
          ? [
              charm(d.charm, 0, d.cut === 'diamond' ? -10 : 4, 170, {
                fill: '#ffffff',
                opacity: 0.78 * (1 - L * 0.6),
              }),
            ]
          : []),
        ...mud,
        ...(cracks
          ? [
              path(cracks, {
                stroke: mix(d.color, '#ffffff', 0.5),
                width: 7,
                opacity: 0.35,
                join: 'round',
                cap: 'round',
              }),
              path(cracks, {
                stroke: '#ffffff',
                width: 2.4,
                opacity: 0.85,
                join: 'round',
                cap: 'round',
              }),
            ]
          : []),
        twinkle(
          d.cut === 'drop' || d.cut === 'star' ? -36 : -78,
          box.top + tall * (d.cut === 'drop' ? 0.42 : 0.26),
          56,
          '#ffffff',
          0.95 * glint,
        ),
        twinkle(
          d.cut === 'drop' ? 14 : -34,
          box.top + tall * (d.cut === 'drop' ? 0.54 : 0.38),
          20,
          '#ffffff',
          0.8 * glint,
        ),
        /* 邊緣暗一圈，左上一道亮光 */
        path(clip, { stroke: mix(deep, '#000000', 0.4), width: 26, opacity: 0.35 }),
        {
          type: 'group',
          x: -6,
          y: -8,
          scale: 1.1,
          items: [
            {
              type: 'group',
              clip: `M-320 -320H320V320H-320Z`,
              items: [
                path(clip, {
                  stroke: '#ffffff',
                  width: 15,
                  opacity: 0.75 * glint,
                  dash: [150, 34, 46, 5000],
                  cap: 'round',
                }),
              ],
            },
          ],
        },
      ],
    },
  ];
}

/** 金屬的線：暗邊、中間、亮光三層 */
function wire(p: string, w: number, m: (typeof METAL)[Metal]): Shape[] {
  const o = { cap: 'round', join: 'round' } as const;
  return [
    path(p, { stroke: m.deep, width: w, ...o }),
    path(p, { stroke: m.mid, width: w * 0.72, ...o }),
    {
      type: 'group',
      x: -w * 0.1,
      y: -w * 0.12,
      items: [path(p, { stroke: m.light, width: w * 0.2, opacity: 0.9, ...o })],
    },
  ];
}
const plate = (p: string, m: (typeof METAL)[Metal], y0: number, y1: number): Shape[] => [
  path(p, {
    fill: linear(0, y0, 30, y1, [0, m.light], [0.35, m.mid], [1, mix(m.mid, m.deep, 0.55)]),
    stroke: m.deep,
    width: 5,
    join: 'round',
  }),
];
const both = (items: Shape[]): Shape[] => [
  { type: 'group', items },
  { type: 'group', mirror: true, items },
];

/** 框的後面（翅膀、捲草、項鍊）與前面 */
function mount(d: GemDoc): { back: Shape[]; front: Shape[] } {
  const m = METAL[d.metal];
  const o = outline(d.cut);
  const top = Math.min(...o.pts.map((p) => p[1]));
  /* 星形的正下方是凹進去的 */
  const bottom = d.cut === 'star' ? 140 : Math.max(...o.pts.map((p) => p[1]));
  const notch = d.cut === 'heart' ? -110 : top;
  const wide = Math.max(...o.pts.map((p) => p[0]));
  const back: Shape[] = [];
  const front: Shape[] = [...wire(edge(d.cut), 36, m)];
  if (d.chain) {
    /* 一節一節的鍊子，往左右上方去 */
    for (const s of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const x = s * (18 + 400 * t ** 1.15);
        const y = notch - 74 - 130 * t - 60 * Math.sin(t * Math.PI) * -0.3;
        back.push({
          type: 'group',
          x,
          y,
          rotate: s * (i % 2 ? -22 : -14) + (i % 2 ? 90 : 0),
          items: wire('M-15 0A15 8 0 1 1 15 0A15 8 0 1 1 -15 0Z', 8, m),
        });
      }
  }
  if (d.frame === 'wings') {
    const feather = (len: number, a: number, x: number, y: number): Shape => ({
      type: 'group',
      x,
      y,
      rotate: a,
      items: [
        path(
          `M-6 -20C${len * 0.35} -40 ${len * 0.8} -34 ${len} 0C${len * 0.75} 20 ${len * 0.3} 24 -6 18Z`,
          {
            fill: linear(
              0,
              0,
              len,
              0,
              [0, m.mid],
              [0.4, '#ffffff'],
              [1, mix(m.light, '#ffffff', 0.5)],
            ),
            stroke: m.mid,
            width: 4,
            join: 'round',
          },
        ),
        path(`M6 0C${len * 0.4} -8 ${len * 0.7} -6 ${len * 0.9} 0`, {
          stroke: m.mid,
          width: 2.5,
          opacity: 0.7,
        }),
      ],
    });
    back.push(
      ...both([
        feather(130, 26, wide * 0.72, 74),
        feather(180, 4, wide * 0.8, 38),
        feather(222, -16, wide * 0.82, 0),
        feather(246, -34, wide * 0.78, -44),
      ]),
    );
    front.push(
      ...both([
        circle(wide * 0.9, 10, 17, { fill: m.mid, stroke: m.deep, width: 5 }),
        circle(wide * 0.9 - 4, 5, 5, { fill: m.light }),
      ]),
    );
  }
  if (d.frame === 'crown') {
    const y = notch - 6;
    front.push(
      ...plate(
        `M-112 ${y + 20}L-136 ${y - 84}L-70 ${y - 38}L0 ${y - 126}L70 ${y - 38}L136 ${y - 84}L112 ${y + 20}C60 ${y - 8} -60 ${y - 8} -112 ${y + 20}Z`,
        m,
        y - 126,
        y + 20,
      ),
      circle(-136, y - 90, 13, { fill: d.sub, stroke: m.deep, width: 4 }),
      circle(136, y - 90, 13, { fill: d.sub, stroke: m.deep, width: 4 }),
      ...(d.top ? [] : [circle(0, y - 132, 16, { fill: d.sub, stroke: m.deep, width: 4 })]),
    );
  }
  if (d.frame === 'claw') {
    const claw: Shape[] = [];
    const n = o.pts.length;
    for (let i = 0; i < 4; i++) {
      const p = o.pts[Math.round((n * (i + 0.5)) / 4) % n]!;
      const a = (Math.atan2(p[1], p[0]) * 180) / Math.PI;
      claw.push({
        type: 'group',
        x: p[0],
        y: p[1],
        rotate: a,
        items: plate(
          'M46 -34C22 -34 -20 -22 -50 0C-20 22 22 34 46 34C38 14 38 -14 46 -34Z',
          m,
          -30,
          34,
        ),
      });
    }
    front.push(...claw);
  }
  if (d.frame === 'vine') {
    const curl = `M${wide * 0.62} 150C${wide + 120} 170 ${wide + 150} 40 ${wide + 72} 26C${wide + 22} 22 ${wide + 24} 84 ${wide + 66} 78`;
    const up = `M${wide * 0.9} -20C${wide + 80} -40 ${wide + 130} -150 ${wide + 44} -176C${wide - 6} -184 ${wide - 6} -122 ${wide + 40} -124`;
    back.push(
      ...both([
        ...wire(curl, 20, m),
        ...wire(up, 18, m),
        circle(wide + 66, 78, 12, { fill: d.sub, stroke: m.deep, width: 4 }),
        circle(wide + 40, -124, 11, { fill: d.sub, stroke: m.deep, width: 4 }),
      ]),
    );
  }
  if (d.frame === 'ribbon')
    front.push(
      bow(0, bottom + 2, 300, d.sub, { tails: 46 }),
      circle(0, bottom + 2, 22, { fill: m.mid, stroke: m.deep, width: 5 }),
      circle(-6, bottom - 5, 7, { fill: m.light }),
    );
  else {
    /* 底下的小墜子 */
    front.push(
      ...wire(`M0 ${bottom + 16}L0 ${bottom + 34}`, 12, m),
      path(
        `M0 ${bottom + 34}C10 ${bottom + 54} 22 ${bottom + 66} 22 ${bottom + 82}A22 21 0 0 1 -22 ${bottom + 82}C-22 ${bottom + 66} -10 ${bottom + 54} 0 ${bottom + 34}Z`,
        {
          fill: linear(
            -20,
            bottom + 40,
            20,
            bottom + 104,
            [0, mix(d.sub, '#ffffff', 0.6)],
            [1, d.sub],
          ),
          stroke: m.deep,
          width: 5,
        },
      ),
      circle(-7, bottom + 78, 5, { fill: '#ffffff', opacity: 0.9 }),
    );
  }
  if (d.top) {
    const y = notch - (d.frame === 'crown' ? 158 : 46);
    front.push(
      charm(d.charm, 0, y, 104, { fill: m.deep, stroke: m.deep, width: 22 }),
      charm(d.charm, 0, y, 104, {
        fill: linear(-30, -50, 30, 50, [0, m.light], [0.4, m.mid], [1, mix(m.mid, m.deep, 0.4)]),
        stroke: m.mid,
        width: 10,
      }),
    );
  } else if (d.frame !== 'crown')
    front.push(
      circle(0, notch - 14, 20, { fill: m.mid, stroke: m.deep, width: 6 }),
      circle(-6, notch - 20, 6, { fill: m.light }),
    );
  return { back, front };
}

export const SIDE = 1000;
/** 一顆：中心在 (500, 530) */
function whole(d: GemDoc, level: number): Shape[] {
  const L = level / 100;
  const { back, front } = mount(d);
  const aura = mix(d.color, d.taintColor, L > 0.5 ? (L - 0.5) * 2 : 0);
  const o = (d.glow / 100) * (0.55 + 0.35 * Math.abs(1 - 2 * L));
  const r = createRandom(`aura-${d.seed}`);
  return [
    ...(d.glow
      ? [
          circle(500, 530, 430, {
            fill: radial(
              500,
              530,
              430,
              [0, alpha(aura, 0.95 * o)],
              [0.5, alpha(aura, 0.5 * o)],
              [1, alpha(aura, 0)],
            ),
          }),
        ]
      : []),
    { type: 'group', x: 500, y: 530, scale: 1.08, items: [...back, ...stone(d, level), ...front] },
    ...(d.glow
      ? Array.from({ length: Math.round((d.glow / 100) * 14 * (1 - L)) }, (): Shape => {
          const a = r.range(0, TAU);
          const q = r.range(300, 450);
          return twinkle(
            500 + Math.cos(a) * q,
            520 + Math.sin(a) * q,
            r.range(10, 34),
            mix(d.color, '#ffffff', 0.8),
            r.range(0.5, 1),
          );
        })
      : []),
  ];
}
function ground(d: GemDoc, w: number, h: number): Shape[] {
  if (d.back === 'none') return [];
  const c = d.back === 'dark' ? '#0b0a10' : mix(d.sub, '#150a22', 0.72);
  return [
    rect(0, 0, w, h, { fill: c }),
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h * 0.45,
        Math.max(w, h) * 0.72,
        [0, alpha(mix(c, '#ffffff', 0.22), 0.9)],
        [1, alpha(c, 0)],
      ),
    }),
  ];
}
export const gemPicture = (d: GemDoc, level: number): Picture => ({
  width: SIDE,
  height: SIDE,
  items: [...ground(d, SIDE, SIDE), ...whole(d, level)],
});
export function stagesPicture(d: GemDoc): Picture {
  const levels = stageLevels(d.stages);
  const cols = Math.min(
    4,
    levels.length === 5 || levels.length === 6 || levels.length === 9 ? 3 : 4,
    levels.length,
  );
  const cell = 460;
  const w = cols * cell;
  const h = Math.ceil(levels.length / cols) * (cell + 56) + 24;
  const ink = d.back === 'none' ? '#5a4a6a' : '#f4ecff';
  return {
    width: w,
    height: h,
    items: [
      ...ground(d, w, h),
      ...levels.flatMap((v, i): Shape[] => {
        const [x, y] = [(i % cols) * cell, Math.floor(i / cols) * (cell + 56)];
        return [
          { type: 'group', x, y, scale: cell / SIDE, items: whole(d, v) },
          text(faceLabel(d, v), x + cell / 2, y + cell + 18, 32, {
            anchor: 'middle',
            fill: ink,
            weight: 700,
          }),
        ];
      }),
    ],
  };
}

/** 頭像的背景（圓形裁切也好看：重要的都在中間） */
function backdrop(d: GemDoc): Shape[] {
  const [deep, pale] = [mix(d.color, '#1b1030', 0.55), mix(d.color, '#ffffff', 0.72)];
  const r = createRandom(`avatar-${d.seed}`);
  const C = SIDE / 2;
  const base = (inner: string, outer: string) =>
    rect(0, 0, SIDE, SIDE, { fill: radial(C, C, SIDE * 0.72, [0, inner], [1, outer]) });
  const twinkles = (n: number, fill: string) =>
    Array.from({ length: n }, () =>
      twinkle(r.range(0, SIDE), r.range(0, SIDE), r.range(9, 38), fill, r.range(0.5, 1)),
    );
  switch (d.scene) {
    case 'rays': {
      let p = '';
      for (let i = 0; i < 16; i++) {
        const [a, b] = [(i / 16) * TAU, ((i + 0.5) / 16) * TAU];
        p += `M${C} ${C}L${num(C + Math.cos(a) * SIDE)} ${num(C + Math.sin(a) * SIDE)}L${num(C + Math.cos(b) * SIDE)} ${num(C + Math.sin(b) * SIDE)}Z`;
      }
      return [
        base(pale, mix(d.color, d.sub, 0.35)),
        path(p, { fill: '#ffffff', opacity: 0.22 }),
        ...twinkles(18, '#ffffff'),
      ];
    }
    case 'sky':
      return [
        rect(0, 0, SIDE, SIDE, {
          fill: linear(
            0,
            0,
            SIDE * 0.4,
            SIDE,
            [0, '#14102e'],
            [0.55, deep],
            [1, mix(d.sub, d.color, 0.4)],
          ),
        }),
        ...Array.from({ length: 130 }, () =>
          circle(r.range(0, SIDE), r.range(0, SIDE), r.range(1, 4), {
            fill: '#ffffff',
            opacity: r.range(0.3, 0.95),
          }),
        ),
        ...twinkles(14, mix(d.sub, '#ffffff', 0.7)),
      ];
    case 'charms': {
      const out: Shape[] = [rect(0, 0, SIDE, SIDE, { fill: mix(d.color, '#ffffff', 0.55) })];
      for (let y = -1; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          const [cx, cy] = [x * 145 + (y % 2 ? 72 : 0) + 20, y * 135 + 40];
          out.push(
            (x + y) % 2
              ? charm(d.charm, cx, cy, 70, { fill: '#ffffff', opacity: 0.75 }, 14)
              : circle(cx, cy, 13, { fill: mix(d.sub, '#ffffff', 0.35) }),
          );
        }
      out.push(
        circle(C, C, 400, {
          fill: radial(C, C, 400, [0, '#ffffffee'], [0.6, '#ffffff99'], [1, '#ffffff00']),
        }),
      );
      return out;
    }
    case 'lace': {
      const ring: Shape[] = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const [x, y] = [C + Math.cos(a) * 420, C + Math.sin(a) * 420];
        ring.push(
          circle(x, y, 58, { fill: '#ffffff' }),
          circle(x, y, 40, {
            stroke: mix(d.color, '#ffffff', 0.45),
            width: 4,
            dash: [2, 9],
            cap: 'round',
          }),
          circle(x, y, 11, { fill: mix(d.sub, '#ffffff', 0.3) }),
        );
      }
      return [
        rect(0, 0, SIDE, SIDE, { fill: mix(mix(d.sub, d.color, 0.35), '#ffffff', 0.3) }),
        ...ring,
        circle(C, C, 420, { fill: '#ffffff' }),
        circle(C, C, 396, {
          fill: radial(C, C, 396, [0, '#ffffff'], [1, mix(d.color, '#ffffff', 0.6)]),
          stroke: mix(d.color, '#ffffff', 0.25),
          width: 5,
        }),
      ];
    }
    default:
      return [base(mix(d.color, '#ffffff', 0.8), mix(d.color, '#ffffff', 0.5))];
  }
}
/** 1:1 的頭像 */
export function avatarPicture(d: GemDoc): Picture {
  const metal = METAL[d.metal];
  const name = d.label ? d.name.trim() : '';
  const C = SIDE / 2;
  /* 王冠比較高，縮小一點才不會碰到框 */
  const k = d.frame === 'crown' ? 0.94 : 1.1;
  return {
    width: SIDE,
    height: SIDE,
    items: [
      ...backdrop(d),
      {
        type: 'group',
        x: C - 500 * k,
        y: C - 530 * k + (d.frame === 'crown' ? 30 : 0) - (name ? 50 : 0),
        scale: k,
        items: whole({ ...d, chain: false, glow: Math.min(d.glow, 60) }, d.taint),
      },
      ...(d.ring
        ? [
            circle(C, C, 484, { stroke: metal.deep, width: 30 }),
            circle(C, C, 484, { stroke: metal.mid, width: 22 }),
            circle(C, C, 489, { stroke: metal.light, width: 5 }),
            ...Array.from({ length: 4 }, (_, i): Shape => {
              const a = (i / 4 + 0.125) * TAU;
              return charm(d.charm, C + Math.cos(a) * 484, C + Math.sin(a) * 484, 66, {
                fill: d.sub,
                stroke: metal.light,
                width: 7,
              });
            }),
          ]
        : []),
      ...(name
        ? [
            text(name, C, 872, fitSize(name, 62, 560), {
              anchor: 'middle',
              weight: 900,
              fill: '#ffffff',
              stroke: '#ffffff',
              width: 20,
              join: 'round',
            }),
            text(name, C, 872, fitSize(name, 62, 560), {
              anchor: 'middle',
              weight: 900,
              fill: mix(d.color, '#2a1030', 0.45),
            }),
          ]
        : []),
    ],
  };
}
