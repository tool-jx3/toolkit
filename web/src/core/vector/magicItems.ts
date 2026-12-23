/**
 * 魔法少女的變身道具（2026-12-23，魔杖與變身道具、變身玩具包裝）：魔杖、粉餅盒、胸針、手鏡、懷錶，
 * 外框、中間的寶石、翅膀、皇冠、蝴蝶結都能換。中心在 (0, 0)，範圍看 `magicItemBox`。純資料，Node 也能用。
 */
import { bow, type CharmId, charm, METAL_TONE, type Metal, twinkle } from './charms';
import { type Gradient, num, type Shape } from './index';
import {
  alpha,
  circle,
  line,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from './kit';

export const ITEM_KINDS = ['wand', 'compact', 'brooch', 'mirror', 'watch'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export const ITEM_LABEL: Record<ItemKind, string> = {
  wand: '魔杖',
  compact: '粉餅盒',
  brooch: '胸針',
  mirror: '手鏡',
  watch: '懷錶',
};
export const ITEM_FRAMES = ['ring', 'heart', 'star', 'moon', 'flower'] as const;
export type ItemFrame = (typeof ITEM_FRAMES)[number];
export const ITEM_FRAME_LABEL: Record<ItemFrame, string> = {
  ring: '圓形',
  heart: '愛心',
  star: '星形',
  moon: '月牙',
  flower: '花形',
};
export const ITEM_WINGS = ['none', 'feather', 'butterfly', 'bat'] as const;
export type ItemWing = (typeof ITEM_WINGS)[number];
export const ITEM_WING_LABEL: Record<ItemWing, string> = {
  none: '沒有',
  feather: '羽毛',
  butterfly: '蝴蝶',
  bat: '蝙蝠',
};
export interface ItemLook {
  kind: ItemKind;
  frame: ItemFrame;
  main: string;
  sub: string;
  /** 中間那顆寶石 */
  gem: string;
  metal: Metal;
  charm: CharmId;
  wings: ItemWing;
  crown: boolean;
  ribbon: boolean;
  /** 發動的樣子（發光） */
  lit: boolean;
}
/** 範圍：寬、高、中心的 y（道具上下不一定對稱） */
export const magicItemBox = (kind: ItemKind): { width: number; height: number; y: number } =>
  ({
    wand: { width: 840, height: 1240, y: -18 },
    mirror: { width: 900, height: 1220, y: -14 },
    compact: { width: 960, height: 1180, y: -10 },
    brooch: { width: 980, height: 1060, y: 84 },
    watch: { width: 980, height: 1000, y: -48 },
  })[kind];
/** 放進一塊範圍：中心 (x, y)、最大 w × h */
export function placedItem(l: ItemLook, x: number, y: number, w: number, h: number): Shape {
  const b = magicItemBox(l.kind);
  const k = Math.min(w / b.width, h / b.height);
  return { type: 'group', x, y: y - b.y * k, scale: k, items: magicItem(l) };
}

const TAU = Math.PI * 2;
const at = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];

/** 外框的線（中心 (0, 0)、半徑約 r） */
function outline(frame: ItemFrame, r: number): string {
  switch (frame) {
    case 'heart':
      return `M0 ${num(r * 1.06)}C${num(-r * 0.55)} ${num(r * 0.72)} ${num(-r * 1.16)} ${num(r * 0.2)} ${num(-r * 1.12)} ${num(-r * 0.36)}C${num(-r * 1.08)} ${num(-r * 0.98)} ${num(-r * 0.3)} ${num(-r * 1.12)} 0 ${num(-r * 0.56)}C${num(r * 0.3)} ${num(-r * 1.12)} ${num(r * 1.08)} ${num(-r * 0.98)} ${num(r * 1.12)} ${num(-r * 0.36)}C${num(r * 1.16)} ${num(r * 0.2)} ${num(r * 0.55)} ${num(r * 0.72)} 0 ${num(r * 1.06)}Z`;
    case 'star': {
      /* 角是圓的星形 */
      const pts = star(0, r * 0.06, r * 1.24, 5, 0.62);
      const n = pts.length;
      let d = '';
      for (let i = 0; i < n; i++) {
        const [a, b, c] = [pts[(i + n - 1) % n]!, pts[i]!, pts[(i + 1) % n]!];
        const k = 0.24;
        const p: Pt = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k];
        const q: Pt = [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k];
        d += `${i ? 'L' : 'M'}${num(p[0])} ${num(p[1])}Q${num(b[0])} ${num(b[1])} ${num(q[0])} ${num(q[1])}`;
      }
      return `${d}Z`;
    }
    case 'flower': {
      const n = 6;
      let d = '';
      for (let i = 0; i < n; i++) {
        const [a, b] = [-TAU / 4 + (TAU * (i - 0.5)) / n, -TAU / 4 + (TAU * (i + 0.5)) / n];
        const [p, q] = [at(a, r * 0.94), at(b, r * 0.94)];
        const w = r * 0.5;
        d += `${i ? '' : `M${num(p[0])} ${num(p[1])}`}A${num(w)} ${num(w)} 0 0 1 ${num(q[0])} ${num(q[1])}`;
      }
      return `${d}Z`;
    }
    default:
      return `M${num(-r)} 0A${num(r)} ${num(r)} 0 1 1 ${num(r)} 0A${num(r)} ${num(r)} 0 1 1 ${num(-r)} 0Z`;
  }
}
const crescent = (r: number): string =>
  `M${num(-r * 0.76)} ${num(-r * 0.65)}A${num(r)} ${num(r)} 0 1 0 ${num(r * 0.76)} ${num(-r * 0.65)}A${num(r * 0.82)} ${num(r * 0.82)} 0 1 1 ${num(-r * 0.76)} ${num(-r * 0.65)}Z`;

const shine = (m: Metal, r: number): Gradient => {
  const t = METAL_TONE[m];
  return linear(
    -r,
    -r,
    r,
    r,
    [0, t.light],
    [0.3, t.mid],
    [0.52, t.light],
    [0.72, t.mid],
    [1, t.deep],
  );
};
/** 金屬框：一片外形減掉裡面（裡面由後面畫的東西蓋住） */
function rim(frame: ItemFrame, r: number, m: Metal): Shape[] {
  const t = METAL_TONE[m];
  const d = outline(frame, r);
  return [
    path(d, { fill: shine(m, r), stroke: t.deep, width: 5, join: 'round' }),
    path(outline(frame, r * 0.95), { stroke: t.light, width: 3, join: 'round', opacity: 0.8 }),
  ];
}
/** 一顆寶石：底下亮、上面有反光與切面 */
function gem(x: number, y: number, r: number, color: string, lit: boolean, m?: Metal): Shape[] {
  const deep = mix(color, '#1a0630', lit ? 0.3 : 0.52);
  const pale = mix(color, '#ffffff', lit ? 0.78 : 0.5);
  const cut = star(0, 0, r * 0.62, 8);
  const out = star(0, 0, r, 8);
  let facets = polygon(cut);
  for (let i = 0; i < 8; i++)
    facets += `M${num(cut[i]![0])} ${num(cut[i]![1])}L${num(out[i]![0])} ${num(out[i]![1])}`;
  return [
    {
      type: 'group',
      x,
      y,
      items: [
        ...(m
          ? [
              circle(0, 0, r * 1.2, {
                fill: shine(m, r * 1.2),
                stroke: METAL_TONE[m].deep,
                width: 3,
              }),
            ]
          : []),
        circle(0, 0, r, {
          fill: {
            kind: 'radial',
            x: r * 0.1,
            y: r * 0.42,
            r: r * 1.35,
            stops: [
              [0, pale],
              [0.45, color],
              [1, deep],
            ],
          },
        }),
        ...(r > 26
          ? [
              path(facets, { stroke: '#ffffff', width: Math.max(1.2, r * 0.02), opacity: 0.38 }),
              path(polygon([cut[5]!, cut[6]!, cut[7]!, [0, -r * 0.1]]), {
                fill: '#ffffff',
                opacity: 0.2,
              }),
            ]
          : []),
        path(
          `M${num(-r * 0.7)} ${num(-r * 0.24)}C${num(-r * 0.62)} ${num(-r * 0.74)} ${num(-r * 0.1)} ${num(-r * 0.92)} ${num(r * 0.24)} ${num(-r * 0.78)}C${num(-r * 0.16)} ${num(-r * 0.68)} ${num(-r * 0.46)} ${num(-r * 0.5)} ${num(-r * 0.7)} ${num(-r * 0.24)}Z`,
          { fill: '#ffffff', opacity: 0.85 },
        ),
        circle(r * 0.5, r * 0.5, r * 0.09, { fill: '#ffffff', opacity: 0.7 }),
      ],
    },
  ];
}

/** 一邊的翅膀：根在 (0, 0)、往右張開，寬約 size */
export function wingShapes(
  kind: Exclude<ItemWing, 'none'>,
  size: number,
  l: Pick<ItemLook, 'main' | 'sub'>,
): Shape[] {
  const k = size / 300;
  if (kind === 'feather') {
    const edge = mix(l.sub, '#5a4a80', 0.35);
    const feather = (a: number, len: number, w: number, fill: string): Shape => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const q = (x: number, y: number) => `${num((x * c - y * s) * k)} ${num((x * s + y * c) * k)}`;
      return path(
        `M${q(0, 0)}C${q(len * 0.3, -w)} ${q(len * 0.8, -w * 1.1)} ${q(len, w * 0.1)}C${q(len * 0.86, w * 0.9)} ${q(len * 0.4, w)} ${q(0, 0)}Z`,
        { fill, stroke: edge, width: 2.4 * k, join: 'round' },
      );
    };
    const rows: Shape[] = [];
    for (let i = 0; i < 7; i++)
      rows.push(
        feather(
          -1.18 + i * 0.235,
          306 - i * 28,
          30,
          i % 2 ? '#ffffff' : mix(l.sub, '#ffffff', 0.86),
        ),
      );
    for (let i = 0; i < 6; i++)
      rows.push(feather(-1.12 + i * 0.25, 196 - i * 17, 25, mix(l.sub, '#ffffff', 0.94)));
    for (let i = 0; i < 4; i++)
      rows.push(feather(-1.02 + i * 0.32, 112 - i * 8, 21, mix(l.sub, '#ffffff', 0.72)));
    return rows;
  }
  if (kind === 'butterfly') {
    const upper = 'M0 0C24 -120 130 -250 262 -238C320 -230 306 -140 262 -86C216 -34 90 -6 0 0Z';
    const lower = 'M0 6C90 4 206 24 226 92C240 146 178 178 132 146C80 112 34 60 0 6Z';
    const one = (d: string, a: string, b: string): Shape[] => [
      path(d, {
        fill: linear(0, -40, 260, 20, [0, mix(a, '#ffffff', 0.45)], [0.6, a], [1, b]),
        stroke: mix(b, '#1c0a30', 0.4),
        width: 6,
        join: 'round',
      }),
    ];
    return [
      {
        type: 'group',
        scale: k,
        items: [
          ...one(lower, l.sub, mix(l.sub, '#1c0a30', 0.25)),
          ...one(upper, l.main, mix(l.main, '#1c0a30', 0.25)),
          path(
            'M20 -26C90 -110 170 -180 250 -200M20 -16C100 -60 190 -100 262 -112M18 18C90 40 160 80 200 116',
            {
              stroke: '#ffffff',
              width: 4,
              cap: 'round',
              opacity: 0.6,
            },
          ),
          circle(214, -178, 20, { fill: '#ffffff', opacity: 0.75 }),
          circle(166, -92, 12, { fill: '#ffffff', opacity: 0.6 }),
          circle(172, 108, 14, { fill: '#ffffff', opacity: 0.65 }),
        ],
      },
    ];
  }
  const skin = mix(l.sub, '#1a0a2a', 0.45);
  return [
    {
      type: 'group',
      scale: k,
      items: [
        path(
          'M0 0C40 -120 130 -210 266 -226C252 -190 262 -160 300 -132C250 -128 226 -100 226 -56C188 -76 150 -66 134 -22C96 -44 50 -30 0 0Z',
          {
            fill: linear(0, 0, 260, -200, [0, mix(skin, l.sub, 0.6)], [1, skin]),
            stroke: '#160820',
            width: 6,
            join: 'round',
          },
        ),
        path(
          'M0 0C60 -110 150 -190 266 -226M34 -44C100 -90 190 -122 296 -132M22 -26C80 -50 150 -62 224 -58',
          {
            stroke: mix(l.sub, '#ffffff', 0.3),
            width: 5,
            cap: 'round',
            opacity: 0.7,
          },
        ),
      ],
    },
  ];
}
const wings = (l: ItemLook, x: number, y: number, size: number): Shape[] =>
  l.wings === 'none'
    ? []
    : [
        { type: 'group', x, y, items: wingShapes(l.wings, size, l) },
        { type: 'group', x: -x, y, mirror: true, items: wingShapes(l.wings, size, l) },
      ];
/** 皇冠：底邊中間在 (x, y)，寬 w */
function tiara(l: ItemLook, x: number, y: number, w: number): Shape[] {
  const t = METAL_TONE[l.metal];
  const k = w / 200;
  return [
    {
      type: 'group',
      x,
      y,
      scale: k,
      items: [
        path(
          'M-84 0L-100 -74C-80 -62 -62 -54 -46 -46L-34 -96C-20 -84 -10 -90 0 -128C10 -90 20 -84 34 -96L46 -46C62 -54 80 -62 100 -74L84 0Q0 -22 -84 0Z',
          { fill: shine(l.metal, 100), stroke: t.deep, width: 5, join: 'round' },
        ),
        circle(-100, -80, 11, { fill: l.sub, stroke: t.deep, width: 3 }),
        circle(100, -80, 11, { fill: l.sub, stroke: t.deep, width: 3 }),
        circle(-35, -100, 9, { fill: '#ffffff', stroke: t.deep, width: 3 }),
        circle(35, -100, 9, { fill: '#ffffff', stroke: t.deep, width: 3 }),
        ...gem(0, -52, 22, l.gem, l.lit),
        circle(0, -136, 14, { fill: l.main, stroke: t.deep, width: 3 }),
      ],
    },
  ];
}
/** 中間：寶石上面放象徵 */
const core = (l: ItemLook, x: number, y: number, r: number): Shape[] => [
  ...gem(x, y, r, l.gem, l.lit, l.metal),
  charm(l.charm, x, y, r * 1.05, {
    fill: '#ffffff',
    stroke: mix(l.gem, '#1a0630', 0.35),
    width: 5,
    opacity: 0.94,
  }),
];
/** 月牙：框是圓的時候再加一彎月亮 */
const moon = (l: ItemLook, r: number): Shape[] =>
  l.frame === 'moon'
    ? [
        path(crescent(r), {
          fill: shine(l.metal, r),
          stroke: METAL_TONE[l.metal].deep,
          width: 4,
          join: 'round',
        }),
      ]
    : [];
/** 一圈小寶石 */
const beads = (l: ItemLook, r: number, n: number, size: number, turn = 0): Shape[] =>
  Array.from({ length: n }, (_, i) => {
    const [x, y] = at(turn + (TAU * i) / n - TAU / 4, r);
    return gem(x, y, size, i % 2 ? l.sub : mix(l.main, '#ffffff', 0.3), l.lit, l.metal);
  }).flat();

/** 柄：由 (0, top) 到 (0, bottom)，繞著斜紋 */
function handle(l: ItemLook, top: number, bottom: number, w: number): Shape[] {
  const t = METAL_TONE[l.metal];
  const h = bottom - top;
  const body = `M${num(-w / 2)} ${top}L${num(w / 2)} ${top}L${num(w * 0.34)} ${bottom}L${num(-w * 0.34)} ${bottom}Z`;
  let stripes = '';
  for (let y = top - w; y < bottom + w; y += w * 1.9)
    stripes += `M${num(-w)} ${num(y + w * 0.9)}L${num(w)} ${num(y - w * 0.3)}L${num(w)} ${num(y + w * 0.35)}L${num(-w)} ${num(y + w * 1.55)}Z`;
  const ring = (y: number, rw: number, rh = 20): Shape =>
    rect(-rw / 2, y - rh / 2, rw, rh, {
      fill: linear(-rw / 2, 0, rw / 2, 0, [0, t.deep], [0.3, t.light], [0.6, t.mid], [1, t.deep]),
      radius: rh / 2,
      stroke: t.deep,
      width: 3,
    });
  return [
    path(body, {
      fill: linear(
        -w / 2,
        0,
        w / 2,
        0,
        [0, mix(l.main, '#1a0630', 0.25)],
        [0.35, mix(l.main, '#ffffff', 0.35)],
        [1, mix(l.main, '#1a0630', 0.35)],
      ),
      stroke: mix(l.main, '#1a0630', 0.5),
      width: 5,
      join: 'round',
    }),
    { type: 'group', clip: body, items: [path(stripes, { fill: '#ffffff', opacity: 0.55 })] },
    ring(top + 6, w * 1.7, 24),
    ring(top + h * 0.34, w * 1.35),
    ring(bottom - 6, w * 1.3, 22),
    ...gem(0, bottom + w * 0.72, w * 0.62, l.sub, l.lit, l.metal),
  ];
}
/** 鏡面 */
function glass(frame: ItemFrame, r: number, l: ItemLook): Shape[] {
  const d = outline(frame, r);
  return [
    path(d, {
      fill: linear(
        -r,
        -r,
        r,
        r,
        [0, '#ffffff'],
        [0.4, mix(l.sub, '#eaf6ff', 0.82)],
        [1, mix(l.main, '#ffffff', 0.6)],
      ),
      stroke: METAL_TONE[l.metal].deep,
      width: 4,
      join: 'round',
    }),
    {
      type: 'group',
      clip: d,
      items: [
        path(
          `M${num(-r * 1.2)} ${num(r * 0.3)}L${num(r * 0.3)} ${num(-r * 1.2)}L${num(r * 0.72)} ${num(-r * 1.2)}L${num(-r * 1.2)} ${num(r * 0.72)}ZM${num(-r * 0.6)} ${num(r * 1.2)}L${num(r * 1.2)} ${num(-r * 0.6)}L${num(r * 1.2)} ${num(-r * 0.42)}L${num(-r * 0.42)} ${num(r * 1.2)}Z`,
          { fill: '#ffffff', opacity: 0.55 },
        ),
        ...(l.lit
          ? [
              charm(
                l.charm,
                0,
                l.frame === 'moon' ? -r * 0.36 : 0,
                r * (l.frame === 'moon' ? 0.7 : 1.05),
                {
                  fill: l.main,
                  opacity: 0.85,
                },
              ),
            ]
          : []),
      ],
    },
  ];
}
/** 琺瑯底 */
const enamel = (frame: ItemFrame, r: number, color: string): Shape =>
  path(outline(frame, r), {
    fill: radial(
      0,
      -r * 0.2,
      r * 1.3,
      [0, mix(color, '#ffffff', 0.4)],
      [0.6, color],
      [1, mix(color, '#1a0630', 0.3)],
    ),
    stroke: mix(color, '#1a0630', 0.45),
    width: 4,
    join: 'round',
  });

function body(l: ItemLook): Shape[] {
  const t = METAL_TONE[l.metal];
  switch (l.kind) {
    case 'wand':
      return [
        ...handle(l, -90, 470, 40),
        {
          type: 'group',
          y: -290,
          items: [
            ...wings(l, 96, 40, 286),
            ...(l.frame === 'moon'
              ? moon(l, 190)
              : [
                  ...rim(l.frame, 176, l.metal),
                  enamel(l.frame, 138, mix(l.main, '#ffffff', 0.15)),
                ]),
            ...core(l, 0, l.frame === 'moon' ? -6 : l.frame === 'heart' ? -12 : 4, 74),
            ...(l.frame === 'moon' ? [-1, 1].map((s) => twinkle(s * 104, -128, 26, t.light)) : []),
            ...(l.crown
              ? tiara(
                  l,
                  0,
                  l.frame === 'heart'
                    ? -112
                    : l.frame === 'star'
                      ? -190
                      : l.frame === 'moon'
                        ? -88
                        : -164,
                  150,
                )
              : []),
          ],
        },
        ...(l.ribbon ? [bow(0, -70, 200, l.sub, { tails: 104 })] : []),
        ...(l.ribbon ? gem(0, -70, 20, l.gem, l.lit, l.metal) : []),
      ];
    case 'compact':
      return [
        ...wings(l, 140, 70, 310),
        /* 掀開的蓋子：鏡子 */
        {
          type: 'group',
          y: -238,
          items: [
            ...(l.crown
              ? tiara(l, 0, l.frame === 'heart' ? -140 : l.frame === 'star' ? -238 : -206, 170)
              : []),
            ...rim(l.frame, 222, l.metal),
            ...glass(l.frame, 182, l),
          ],
        },
        rect(-74, -36, 148, 40, {
          fill: linear(-74, 0, 74, 0, [0, t.deep], [0.3, t.light], [0.6, t.mid], [1, t.deep]),
          stroke: t.deep,
          width: 4,
          radius: 14,
        }),
        /* 盒子 */
        {
          type: 'group',
          y: 216,
          items: [
            { type: 'group', y: 24, items: [path(outline(l.frame, 236), { fill: t.deep })] },
            ...rim(l.frame, 236, l.metal),
            enamel(l.frame, 198, l.main),
            ...moon(l, 168),
            ...(l.frame === 'moon'
              ? []
              : beads(
                  l,
                  l.frame === 'star' ? 122 : 138,
                  l.frame === 'star' ? 5 : 8,
                  17,
                  l.frame === 'star' ? TAU / 10 : TAU / 16,
                )),
            ...core(l, 0, 0, 78),
            ...(l.ribbon ? [bow(0, 236, 190, l.sub, { tails: 40 })] : []),
          ],
        },
      ];
    case 'brooch':
      return [
        ...wings(l, 160, 10, 320),
        ...(l.ribbon ? [bow(0, 176, 460, l.sub, { tails: 78 })] : []),
        ...(l.crown
          ? tiara(l, 0, l.frame === 'heart' ? -150 : l.frame === 'star' ? -248 : -212, 200)
          : []),
        ...rim(l.frame, 232, l.metal),
        enamel(l.frame, 192, l.main),
        ...moon(l, 164),
        ...(l.frame === 'moon'
          ? []
          : beads(
              l,
              l.frame === 'star' ? 132 : 148,
              l.frame === 'star' ? 5 : 10,
              l.frame === 'star' ? 22 : 15,
              l.frame === 'star' ? 0 : TAU / 20,
            )),
        ...core(l, 0, 6, 92),
      ];
    case 'mirror':
      return [
        ...handle(l, 60, 470, 48),
        {
          type: 'group',
          y: -180,
          items: [
            ...wings(l, 150, 30, 250),
            ...(l.crown
              ? tiara(l, 0, l.frame === 'heart' ? -152 : l.frame === 'star' ? -256 : -220, 190)
              : []),
            ...rim(l.frame, 240, l.metal),
            ...glass(l.frame, 194, l),
            ...moon(l, 196),
          ],
        },
        ...(l.ribbon ? [bow(0, 74, 220, l.sub, { tails: 96 })] : []),
        ...core(l, 0, 74, 40),
      ];
    case 'watch': {
      const r = 236;
      const numerals = ['XII', 'III', 'VI', 'IX'];
      const dial = l.frame === 'star' ? 0.62 : l.frame === 'heart' ? 0.72 : 0.8;
      const marks = Array.from({ length: 12 }, (_, i) => {
        const a = (TAU * i) / 12 - TAU / 4;
        const [x0, y0] = at(a, r * dial * 0.86);
        const [x1, y1] = at(a, r * dial * 0.95);
        return i % 3
          ? line(x0, y0, x1, y1, { stroke: t.deep, width: 7, cap: 'round' })
          : text(numerals[i / 3]!, ...at(a, r * dial * 0.8), 40, {
              anchor: 'middle',
              fill: mix(l.main, '#1a0630', 0.45),
              weight: 700,
              family: 'Georgia, "Times New Roman", serif',
            });
      });
      return [
        ...wings(l, 170, 40, 300),
        /* 鍊子與吊環 */
        path('M0 -330C-120 -400 -260 -380 -330 -440', { stroke: t.deep, width: 16, cap: 'round' }),
        path('M0 -330C-120 -400 -260 -380 -330 -440', {
          stroke: t.light,
          width: 9,
          cap: 'round',
          dash: [3, 17],
        }),
        circle(0, -318, 34, { stroke: t.deep, width: 20 }),
        circle(0, -318, 34, { stroke: t.mid, width: 12 }),
        rect(-24, -290, 48, 54, { fill: shine(l.metal, 30), stroke: t.deep, width: 4, radius: 8 }),
        ...(l.crown
          ? tiara(l, 0, l.frame === 'heart' ? -150 : l.frame === 'star' ? -238 : -214, 170)
          : []),
        ...rim(l.frame, r, l.metal),
        enamel(l.frame, r * 0.86, l.main),
        circle(0, 6, r * dial, { fill: '#fffaf0', stroke: t.deep, width: 6 }),
        circle(0, 6, r * dial * 0.6, { fill: mix(l.sub, '#ffffff', 0.72), opacity: 0.7 }),
        charm(l.charm, 0, 6, r * dial * 0.8, { fill: l.sub, opacity: 0.32 }),
        { type: 'group', y: 6, items: marks },
        ...(l.frame === 'moon'
          ? [{ type: 'group', y: 6, items: moon(l, r * dial * 0.62) } as Shape]
          : []),
        {
          type: 'group',
          y: 6,
          rotate: -58,
          items: [
            path('M-7 14L-11 -78L0 -116L11 -78L7 14Z', { fill: mix(l.main, '#1a0630', 0.5) }),
          ],
        },
        {
          type: 'group',
          y: 6,
          rotate: 38,
          items: [
            path('M-5 18L-8 -120L0 -158L8 -120L5 18Z', { fill: mix(l.main, '#1a0630', 0.5) }),
          ],
        },
        ...gem(0, 6, 20, l.gem, l.lit, l.metal),
        ...(l.ribbon ? [bow(0, l.frame === 'heart' ? 236 : 232, 260, l.sub, { tails: 60 })] : []),
      ];
    }
  }
}
/** 整個道具（發動時後面有光、前面有閃光） */
export function magicItem(l: ItemLook): Shape[] {
  const y = l.kind === 'wand' ? -290 : l.kind === 'mirror' ? -180 : 0;
  const R = l.kind === 'wand' ? 330 : 440;
  const pale = mix(l.gem, '#ffffff', 0.45);
  const spots: readonly (readonly [number, number, number])[] = [
    [-0.72, -0.5, 46],
    [0.78, -0.36, 34],
    [0.6, 0.58, 40],
    [-0.62, 0.52, 28],
    [0.3, -0.86, 24],
    [-0.28, -0.92, 30],
  ];
  return [
    ...(l.lit
      ? [
          circle(0, y, R, {
            fill: radial(
              0,
              y,
              R,
              [0, alpha(pale, 0.95)],
              [0.45, alpha(l.gem, 0.42)],
              [1, alpha(l.gem, 0)],
            ),
          }),
          path(
            Array.from({ length: 12 }, (_, i) => {
              const a = (TAU * i) / 12;
              const [p, q, s] = [
                at(a - 0.05, R * 0.3),
                at(a, R * (i % 2 ? 0.82 : 0.98)),
                at(a + 0.05, R * 0.3),
              ];
              return `M${num(p[0])} ${num(p[1] + y)}L${num(q[0])} ${num(q[1] + y)}L${num(s[0])} ${num(s[1] + y)}Z`;
            }).join(''),
            { fill: '#ffffff', opacity: 0.55 },
          ),
        ]
      : []),
    ...body(l),
    ...(l.lit
      ? spots.map(([x, sy, s]) => twinkle(x * R * 0.9, y + sy * R * 0.9, s, '#ffffff', 0.95))
      : []),
  ];
}
/** 現成的配色：主色、配色、寶石 */
export const ITEM_PALETTES: readonly (readonly [
  label: string,
  main: string,
  sub: string,
  gem: string,
  metal: Metal,
])[] = [
  ['桃紅', '#f2719f', '#8b5fd6', '#ff4f8b', 'gold'],
  ['天藍', '#5fb6e8', '#f6c343', '#3a7bff', 'silver'],
  ['嫩綠', '#6cc79a', '#f7a6c0', '#1fae74', 'gold'],
  ['暖橘', '#ffa84d', '#fff0b8', '#f0502e', 'rose'],
  ['暗夜', '#7a5bd0', '#c7a2f0', '#d02a5a', 'black'],
  ['雪白', '#dfe8f8', '#8fb6e8', '#7ad0f0', 'silver'],
];
