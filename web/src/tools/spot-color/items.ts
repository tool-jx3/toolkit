/**
 * 疊在立繪前後的裝飾：全部用程式畫，換配色會跟著變。每一種畫在自己的框裡（中心 (0, 0)、寬 w、高 h）。
 * 顏色選「自動」時，深色的東西上面用留白的顏色、空白的地方用主色（合成在 compose.ts）。
 */
import type { Shape } from '@/core/vector';
import { EMBLEM_IDS, type EmblemId, emblem, emblemName } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  line,
  num,
  type Pt,
  path,
  polygon,
  type Random,
  rect,
  smooth,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import { FLORA, type FloraId, flora } from './flora';
import type { InkKey, Inks } from './palettes';

export const KINDS = {
  drips: '垂直線',
  squares: '散落方塊',
  wire: '線框',
  slab: '大色塊',
  brush: '粗筆刷',
  scribble: '亂筆',
  threads: '細絲',
  rings: '同心圓',
  marks: '記號',
  flora: '線稿花與蝶',
  net: '細線網',
  screen: '網點與條紋',
  shards: '碎片',
  melt: '流下的顏料',
  splash: '墨點',
  emblem: '圖案',
  text: '文字',
  art: '館藏圖',
} as const;
export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];

export const STYLES = {
  drips: {
    round: '圓頭直線',
    bars: '長短條',
    dash: '斷續',
    bead: '線與珠',
    rain: '斜的雨',
    stairs: '階梯',
  },
  squares: {
    torn: '毛邊方塊',
    open: '空心方塊',
    pixel: '像素',
    diamond: '菱形',
    slip: '直的紙片',
    mix: '大小混合',
  },
  wire: {
    pair: '方框與三角',
    tri: '三角',
    box: '方框',
    hex: '六角',
    cube: '立方體',
    octa: '八面體',
    ring: '圓環',
    star: '星形',
    window: '窗框',
  },
  slab: {
    oval: '橢圓',
    disc: '圓',
    half: '半圓',
    slant: '斜片',
    block: '方塊',
    petal: '花瓣',
    drop: '水滴',
    blob: '不規則',
    arch: '拱門',
    bolt: '閃電',
  },
  brush: {
    swipe: '一筆',
    arc: '彎的一筆',
    dry: '乾刷',
    cross: '交叉',
    wash: '水彩',
    stroke: '點一下',
  },
  scribble: { zig: '來回塗', loop: '圈圈', mess: '亂線', under: '底線', hatch: '排線' },
  threads: { fall: '往下垂', wave: '飄動', cross: '交錯', fan: '散開' },
  rings: { eye: '同心圓', target: '靶', ripple: '漣漪', gear: '刻度', orbit: '軌道' },
  marks: {
    cross: '×',
    plus: '＋',
    tri: '△',
    star: '四芒星',
    dot: '點',
    arrow: '箭頭',
    mix: '混合',
  },
  flora: FLORA,
  net: { tri: '三角網', grid: '方格', points: '星座', radial: '放射', wave: '等高線' },
  screen: { dots: '網點', stripes: '條紋', slash: '斜紋', check: '棋盤', bars: '條碼' },
  shards: { glass: '玻璃', confetti: '紙屑', paper: '長紙條', crystal: '結晶' },
  melt: { edge: '從上面流下', pool: '一滴一滴', veil: '整片簾子' },
  splash: { ink: '潑墨', spray: '噴點', blot: '墨漬' },
  emblem: Object.fromEntries(EMBLEM_IDS.map((id) => [id, emblemName(id)])),
  text: {
    black: '黑體',
    serif: '明體',
    outline: '空心字',
    vertical: '直排',
    serifV: '直排明體',
    band: '色帶',
  },
  art: { pic: '館藏圖' },
} as const satisfies Record<KindId, Readonly<Record<string, string>>>;
export const stylesOf = (k: KindId): Readonly<Record<string, string>> => STYLES[k];

export const LAYERS = { back: '立繪後面', front: '立繪前面' } as const;
export type LayerId = keyof typeof LAYERS;
export type ItemInk = InkKey | 'auto';

export interface Item {
  id: string;
  kind: KindId;
  style: string;
  layer: LayerId;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 度 */
  turn: number;
  flip: boolean;
  ink: ItemInk;
  /** 多少（%）、粗細（%）、不透明度（%） */
  amount: number;
  thick: number;
  opacity: number;
  seed: number;
  text: string;
  /** 館藏圖的代號 */
  art: string;
  hide: boolean;
}
/** 新加的時候多大、放哪一層、什麼顏色 */
export const DEFAULTS: Record<KindId, Partial<Item> & { style: string }> = {
  drips: { style: 'round', w: 620, h: 460, ink: 'auto', layer: 'front' },
  squares: { style: 'torn', w: 620, h: 700, ink: 'gold', layer: 'front', amount: 45 },
  wire: { style: 'pair', w: 230, h: 230, ink: 'gold', layer: 'front' },
  slab: { style: 'oval', w: 620, h: 420, ink: 'main', layer: 'back' },
  brush: { style: 'swipe', w: 560, h: 190, ink: 'soft', layer: 'back', turn: -18 },
  scribble: { style: 'zig', w: 300, h: 260, ink: 'soft', layer: 'back' },
  threads: { style: 'fall', w: 420, h: 520, ink: 'main', layer: 'front' },
  rings: { style: 'eye', w: 170, h: 170, ink: 'main', layer: 'front' },
  marks: { style: 'cross', w: 70, h: 70, ink: 'main', layer: 'front', amount: 0 },
  flora: { style: 'rose', w: 380, h: 380, ink: 'main', layer: 'front' },
  net: { style: 'tri', w: 460, h: 420, ink: 'auto', layer: 'front' },
  screen: { style: 'dots', w: 420, h: 420, ink: 'soft', layer: 'back' },
  shards: { style: 'glass', w: 640, h: 640, ink: 'main', layer: 'front', amount: 40 },
  melt: { style: 'edge', w: 520, h: 360, ink: 'main', layer: 'back' },
  splash: { style: 'ink', w: 380, h: 380, ink: 'deep', layer: 'back' },
  emblem: { style: 'raven', w: 260, h: 260, ink: 'main', layer: 'back' },
  text: { style: 'serif', w: 620, h: 130, ink: 'deep', layer: 'front', text: 'MAGIC' },
  art: { style: 'pic', w: 420, h: 420, ink: 'main', layer: 'front', art: 'rose' },
};

const SANS = '"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const SERIF = '"Noto Serif TC", "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';
const at = (r: number, a: number, x = 0, y = 0): Pt => [x + Math.cos(a) * r, y + Math.sin(a) * r];
/** 邊有點抖的方塊 */
function torn(x: number, y: number, w: number, h: number, r: Random, by: number): string {
  const pts: Pt[] = [];
  const side = (a: Pt, b: Pt) => {
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let i = 0; i < n; i++)
      pts.push([
        a[0] + ((b[0] - a[0]) * i) / n + r.signed() * by,
        a[1] + ((b[1] - a[1]) * i) / n + r.signed() * by,
      ]);
  };
  side([x, y], [x + w, y]);
  side([x + w, y], [x + w, y + h]);
  side([x + w, y + h], [x, y + h]);
  side([x, y + h], [x, y]);
  return polygon(pts);
}
/** 粗筆刷：一根一根的毛，頭尾長短不一、中間有乾掉的縫 */
function bristles(
  w: number,
  h: number,
  r: Random,
  color: string,
  dry: number,
  bend: (t: number) => number,
): Shape[] {
  const n = Math.max(10, Math.round(h / 3.4));
  const out: Shape[] = [];
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n - 0.5;
    const edge = Math.abs(v) * 2;
    const a = -w / 2 + r.next() ** 2 * w * (0.05 + edge * 0.16);
    const b = w / 2 - r.next() ** 1.4 * w * (0.06 + edge * 0.24 + dry * 0.3);
    let from = a;
    while (from < b) {
      const to = r.next() < dry ? Math.min(b, from + r.range(0.12, 0.5) * w) : b;
      const pts: Pt[] = Array.from({ length: 7 }, (_, k) => {
        const x = from + ((to - from) * k) / 6;
        return [
          x,
          v * h * (1 - 0.1 * Math.cos((x / w) * 3)) + bend(x / w + 0.5) + r.signed() * 0.7,
        ];
      });
      out.push(
        path(smooth(pts), {
          stroke: color,
          width: (h / n) * r.range(0.9, 1.75),
          cap: 'round',
          opacity: r.range(0.72, 1),
        }),
      );
      from = to + r.range(0.01, 0.07) * w;
    }
  }
  return out;
}
const blobPath = (w: number, h: number, r: Random, n: number, rough: number): string =>
  smooth(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const k = 1 - r.next() * rough;
      return [Math.cos(a) * (w / 2) * k, Math.sin(a) * (h / 2) * k];
    }),
    true,
  );

type Draw = (i: Item, c: string, inks: Inks, r: Random) => Shape[];
const drips: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const n = Math.max(2, Math.round((i.amount / 100) * (w / 26) + 2));
  const t = (13 * i.thick) / 100;
  const out: Shape[] = [];
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + ((k + 0.5 + r.signed() * 0.34) / n) * w;
    const thick = t * r.pick([0.45, 0.8, 1, 1, 1.35]);
    const len = h * r.range(0.24, 0.92);
    const y = -h / 2 + r.next() * (h - len);
    const p = {
      stroke: c,
      width: thick,
      cap: i.style === 'round' || i.style === 'bead' ? ('round' as const) : ('butt' as const),
    };
    if (i.style === 'dash')
      out.push(
        line(x, y, x, y + len, { ...p, dash: [thick * r.range(3, 7), thick * r.range(1.4, 3)] }),
      );
    else if (i.style === 'rain')
      out.push(
        line(x + len * 0.22, y, x - len * 0.22, y + len, {
          ...p,
          width: thick * 0.6,
          cap: 'round',
        }),
      );
    else if (i.style === 'stairs')
      out.push(
        rect(
          -w / 2 + (k / n) * w,
          -h / 2,
          (w / n) * 0.62,
          h * (0.2 + 0.8 * Math.abs(Math.sin(k * 1.7 + i.seed))),
          { fill: c },
        ),
      );
    else {
      out.push(line(x, y, x, y + len, p));
      if (i.style === 'bead')
        out.push(
          circle(x, y + len + thick, thick * 1.5, { fill: c }),
          circle(x, y + len * 0.55, thick * 0.95, { fill: c }),
        );
      if (i.style === 'bars' && r.next() < 0.5)
        out.push(
          rect(x + thick * 1.2, y + len * r.range(0.1, 0.7), thick * 0.5, len * 0.22, { fill: c }),
        );
    }
  }
  return out;
};
const squares: Draw = (i, c, k, r) => {
  const n = Math.round(4 + (i.amount / 100) * 42);
  return Array.from({ length: n }, (_, q): Shape[] => {
    const near = r.next() ** 1.5;
    const s =
      34 *
      (i.thick / 100) *
      (q % 5 === 0 ? r.range(0.9, 1.25) : r.range(0.22, 0.8)) *
      (1.1 - near * 0.3);
    const x = r.signed() * (i.w / 2 - s);
    const y = r.signed() * (i.h / 2 - s);
    const kind = i.style === 'mix' ? r.pick(['torn', 'open', 'pixel', 'diamond', 'slip']) : i.style;
    const soft = r.range(0.42, 0.95);
    if (kind === 'open')
      return [
        path(torn(x - s / 2, y - s / 2, s, s, r, s * 0.02), {
          stroke: c,
          width: Math.max(1.4, s * 0.09),
          opacity: soft,
        }),
      ];
    if (kind === 'pixel')
      return [
        rect(x - s / 2, y - s / 2, s, s, { fill: c, opacity: soft }),
        ...(s > 18
          ? [rect(x + s * 0.5, y + s * 0.5, s * 0.36, s * 0.36, { fill: c, opacity: soft })]
          : []),
      ];
    if (kind === 'diamond')
      return [
        path(
          polygon([
            [x, y - s * 0.8],
            [x + s * 0.5, y],
            [x, y + s * 0.8],
            [x - s * 0.5, y],
          ]),
          { fill: c, opacity: soft },
        ),
      ];
    if (kind === 'slip')
      return [
        path(torn(x - s * 0.22, y - s, s * 0.44, s * 2, r, s * 0.03), {
          fill: c,
          opacity: soft,
          stroke: k.deep,
          width: 0.8,
        }),
      ];
    return [
      path(torn(x - s / 2, y - s / 2, s, s * r.range(0.9, 1.15), r, s * 0.035), {
        fill: c,
        opacity: soft,
      }),
      path(torn(x - s / 2, y - s / 2, s, s, r, s * 0.035), {
        stroke: k.deep,
        width: Math.max(0.8, s * 0.03),
        opacity: 0.45,
      }),
    ];
  }).flat();
};
const wire: Draw = (i, c, k, r) => {
  const m = Math.min(i.w, i.h) / 2;
  const t = Math.max(1.5, (m * 0.055 * i.thick) / 100);
  const lines: string[] = [];
  const ring = (n: number, rad: number, turn: number, x = 0, y = 0) =>
    polygon(star(x, y, rad, n, undefined, turn));
  switch (i.style) {
    case 'tri':
      lines.push(ring(3, m * 0.92, -96 + r.signed() * 14));
      break;
    case 'box':
      lines.push(ring(4, m * 0.95, 38));
      break;
    case 'hex':
      lines.push(ring(6, m * 0.94, 0), ring(6, m * 0.7, 0));
      break;
    case 'cube': {
      const o = star(0, 0, m * 0.94, 6, undefined, -90);
      lines.push(
        polygon(o),
        ...[1, 3, 5].map((q) => polygon([[0, 0], o[q]!], false)),
        ...[0, 2, 4].map((q) => polygon([o[q]!, o[(q + 3) % 6]!], false)),
      );
      break;
    }
    case 'octa':
      lines.push(
        polygon([
          [0, -m * 0.96],
          [m * 0.6, 0],
          [0, m * 0.96],
          [-m * 0.6, 0],
        ]),
        polygon(
          [
            [-m * 0.6, 0],
            [-m * 0.08, m * 0.2],
            [m * 0.6, 0],
          ],
          false,
        ),
        polygon(
          [
            [0, -m * 0.96],
            [-m * 0.08, m * 0.2],
            [0, m * 0.96],
          ],
          false,
        ),
      );
      break;
    case 'ring':
      lines.push(
        `M${num(-m * 0.92)} 0a${num(m * 0.92)} ${num(m * 0.92)} 0 1 0 ${num(m * 1.84)} 0a${num(m * 0.92)} ${num(m * 0.92)} 0 1 0 ${num(-m * 1.84)} 0`,
        `M${num(-m * 0.5)} ${num(m * 0.1)}a${num(m * 0.62)} ${num(m * 0.62)} 0 1 0 ${num(m * 1.24)} 0a${num(m * 0.62)} ${num(m * 0.62)} 0 1 0 ${num(-m * 1.24)} 0`,
      );
      break;
    case 'star':
      lines.push(ring(3, m * 0.94, -90), ring(3, m * 0.94, 90));
      break;
    case 'window':
      lines.push(
        `M${num(-i.w * 0.45)} ${num(-i.h * 0.45)}h${num(i.w * 0.9)}v${num(i.h * 0.9)}h${num(-i.w * 0.9)}Z`,
        `M0 ${num(-i.h * 0.45)}V${num(i.h * 0.45)}M${num(-i.w * 0.45)} ${num(-i.h * 0.08)}H${num(i.w * 0.45)}`,
      );
      break;
    default:
      lines.push(
        polygon([
          [-m * 0.86, -m * 0.8],
          [m * 0.02, -m * 0.72],
          [m * 0.08, m * 0.06],
          [-m * 0.8, 0],
        ]),
        polygon([
          [-m * 0.02, -m * 0.12],
          [m * 0.94, m * 0.7],
          [-m * 0.44, m * 0.72],
        ]),
      );
  }
  const d = lines.join('');
  return [
    {
      type: 'group',
      x: t * 2.6,
      y: t * 3.4,
      opacity: 0.4,
      items: [path(d, { stroke: k.deep, width: t * 0.9, join: 'miter' })],
    },
    path(d, { stroke: k.deep, width: t * 1.5, join: 'miter' }),
    path(d, { stroke: c, width: t, join: 'miter' }),
    {
      type: 'group',
      x: -t * 0.2,
      y: -t * 0.2,
      items: [path(d, { stroke: k.paper, width: t * 0.22, opacity: 0.8 })],
    },
  ];
};
const slab: Draw = (i, c, _k, r) => {
  const [a, b] = [i.w / 2, i.h / 2];
  const shape = (d: string): Shape[] => [path(d, { fill: c })];
  switch (i.style) {
    case 'disc': {
      const m = Math.min(a, b);
      return [circle(0, 0, m, { fill: c })];
    }
    case 'half':
      return shape(`M${-a} ${b * 0.5}A${a} ${b * 1.5} 0 0 1 ${a} ${b * 0.5}Z`);
    case 'slant':
      return shape(
        polygon([
          [-a * 0.5, -b],
          [a, -b],
          [a * 0.5, b],
          [-a, b],
        ]),
      );
    case 'block':
      return shape(
        polygon([
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ]),
      );
    case 'petal':
      return shape(
        `M${-a} ${b * 0.9}C${-a * 0.9} ${-b * 0.7} ${a * 0.2} ${-b * 1.2} ${a} ${-b * 0.9}C${a * 0.9} ${b * 0.7} ${-a * 0.2} ${b * 1.2} ${-a} ${b * 0.9}Z`,
      );
    case 'drop':
      return shape(
        `M0 ${-b}C${a * 0.3} ${-b * 0.3} ${a} ${-b * 0.1} ${a} ${b * 0.36}C${a} ${b * 0.8} ${a * 0.5} ${b} 0 ${b}C${-a * 0.5} ${b} ${-a} ${b * 0.8} ${-a} ${b * 0.36}C${-a} ${-b * 0.1} ${-a * 0.3} ${-b * 0.3} 0 ${-b}Z`,
      );
    case 'blob':
      return shape(blobPath(i.w, i.h, r, 9, 0.34));
    case 'arch':
      return shape(
        `M${-a} ${b}V${-b + Math.min(a, b)}A${a} ${Math.min(a, b)} 0 0 1 ${a} ${-b + Math.min(a, b)}V${b}Z`,
      );
    case 'bolt':
      return shape(
        polygon([
          [-a * 0.1, -b],
          [a * 0.7, -b],
          [a * 0.16, -b * 0.18],
          [a, -b * 0.18],
          [-a * 0.5, b],
          [-a * 0.06, b * 0.14],
          [-a, b * 0.14],
        ]),
      );
    default:
      return shape(
        `M${-a} ${b * 0.16}C${-a} ${-b * 0.7} ${-a * 0.3} ${-b} ${a * 0.3} ${-b * 0.96}C${a * 0.86} ${-b * 0.9} ${a} ${-b * 0.4} ${a} ${b * 0.05}C${a} ${b * 0.7} ${a * 0.4} ${b} ${-a * 0.2} ${b}C${-a * 0.7} ${b} ${-a} ${b * 0.7} ${-a} ${b * 0.16}Z`,
      );
  }
};
const brush: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  switch (i.style) {
    case 'arc':
      return bristles(w, h * 0.45, r, c, 0.12, (t) => (Math.sin(t * Math.PI) - 0.5) * -h * 0.5);
    case 'dry':
      return bristles(w, h, r, c, 0.75, () => 0);
    case 'cross':
      return [
        { type: 'group', rotate: 24, items: bristles(w * 0.94, h * 0.34, r, c, 0.25, () => 0) },
        { type: 'group', rotate: -28, items: bristles(w * 0.94, h * 0.34, r, c, 0.25, () => 0) },
      ];
    case 'wash':
      return Array.from({ length: 7 }, (_, q) =>
        path(blobPath(w * (1 - q * 0.05), h * (1 - q * 0.05), r, 13, 0.3), {
          fill: c,
          opacity: 0.2,
        }),
      );
    case 'stroke':
      return [
        path(
          `M${-w / 2} ${h * 0.1}C${-w * 0.3} ${-h * 0.7} ${w * 0.1} ${-h * 0.6} ${w / 2} ${-h * 0.2}C${w * 0.2} ${-h * 0.1} ${w * 0.1} ${h * 0.5} ${-w * 0.2} ${h * 0.5}C${-w * 0.4} ${h * 0.5} ${-w * 0.5} ${h * 0.3} ${-w / 2} ${h * 0.1}Z`,
          { fill: c },
        ),
        ...bristles(w * 0.5, h * 0.4, r, c, 0.5, () => -h * 0.1).map(
          (s): Shape => ({ type: 'group', x: w * 0.24, items: [s] }),
        ),
      ];
    default:
      return bristles(w, h, r, c, 0.16, (t) => Math.sin(t * 2.4) * -h * 0.16);
  }
};
const scribble: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const t = Math.max(1, (6 * i.thick) / 100);
  const n = Math.round(4 + (i.amount / 100) * 14);
  const pen = { stroke: c, width: t, cap: 'round' as const, join: 'round' as const };
  if (i.style === 'loop')
    return [
      path(
        smooth(
          Array.from({ length: n * 9 }, (_, q) => {
            const u = q / (n * 9 - 1);
            const a = q * 0.72;
            return [
              -w * 0.42 + u * w * 0.84 + Math.cos(a) * w * 0.11,
              Math.sin(a) * h * 0.42 * (0.8 + r.next() * 0.2),
            ];
          }),
        ),
        pen,
      ),
    ];
  if (i.style === 'mess')
    return Array.from({ length: 3 }, () =>
      path(
        smooth(
          Array.from({ length: n + 4 }, (): Pt => [r.signed() * w * 0.48, r.signed() * h * 0.48]),
        ),
        { ...pen, width: t * r.range(0.4, 1) },
      ),
    );
  if (i.style === 'under')
    return Array.from({ length: 3 }, (_, q) =>
      path(
        smooth([
          [-w / 2 + r.next() * w * 0.06, (q - 1) * h * 0.24],
          [-w * 0.1, (q - 1) * h * 0.24 + r.signed() * h * 0.12],
          [w * 0.2, (q - 1) * h * 0.24 + r.signed() * h * 0.12],
          [w / 2 - r.next() * w * 0.14, (q - 1) * h * 0.24 - h * 0.08],
        ]),
        pen,
      ),
    );
  if (i.style === 'hatch')
    return Array.from({ length: n * 3 }, (_, q) => {
      const x = -w / 2 + (q / (n * 3)) * w;
      return line(
        x + r.signed() * 4 + w * 0.05,
        -h / 2 + r.next() * h * 0.24,
        x - w * 0.05,
        h / 2 - r.next() * h * 0.24,
        { ...pen, width: t * r.range(0.4, 0.8) },
      );
    });
  /* 斜斜地來回塗，轉折處是圓的 */
  const pts: Pt[] = [];
  for (let q = 0; q < n; q++) {
    const u = q / n;
    const wide = Math.sin(0.5 + u * 2.2) * 0.5;
    pts.push(
      [-w * wide * 0.9 + r.signed() * 9, h * (0.5 - u) + h * 0.05],
      [w * wide + r.signed() * 9, h * (0.5 - u) - h * 0.17],
    );
  }
  return [
    path(smooth(pts), pen),
    path(smooth(pts.map(([x, y]) => [x + r.signed() * 7, y + r.signed() * 7])), {
      ...pen,
      width: t * 0.5,
      opacity: 0.6,
    }),
  ];
};
const threads: Draw = (i, c, k, r) => {
  const { w, h } = i;
  const n = Math.round(5 + (i.amount / 100) * 22);
  return Array.from({ length: n }, (_, q): Shape[] => {
    const u = n > 1 ? q / (n - 1) : 0.5;
    const s = u * 2 - 1;
    const t = ((q % 3 ? 3 : 7) * i.thick) / 100;
    let d: string;
    if (i.style === 'wave')
      d = smooth(
        Array.from(
          { length: 7 },
          (_, m): Pt => [
            -w / 2 + (m / 6) * w,
            s * h * 0.4 * (0.4 + (m / 6) * 0.6) + Math.sin(m * 1.1 + u * 2 + i.seed) * h * 0.09,
          ],
        ),
      );
    else if (i.style === 'cross')
      d = polygon(
        [
          [-w / 2 + r.next() * w, -h / 2],
          [-w / 2 + r.next() * w, h / 2],
        ],
        false,
      );
    else if (i.style === 'fan')
      d = `M${num(-w / 2)} ${num(h / 2)}Q${num(s * w * 0.12 - w * 0.2)} ${num(-h * 0.1 + s * h * 0.2)} ${num(w / 2 - (1 - Math.abs(s)) * 6)} ${num(s * h * 0.48)}`;
    else {
      const x = -w * 0.32 + u * w * 0.5;
      const dir = r.next() < 0.75 ? 1 : -1;
      d = `M${num(x)} ${num(-h / 2)}C${num(x - 10 * dir)} ${num(-h * 0.1)} ${num(x + dir * w * 0.02)} ${num(h * 0.3)} ${num(x + dir * w * r.range(0.12, 0.36))} ${num(h * r.range(0.28, 0.5))}`;
    }
    return [
      path(d, { stroke: c, width: t, cap: 'round' }),
      ...(t > 4 && i.ink !== 'auto'
        ? [path(d, { stroke: k.soft, width: t * 0.4, cap: 'butt', dash: [9, 7, 3, 11] })]
        : []),
    ];
  }).flat();
};
const rings: Draw = (i, c, k, r) => {
  const m = Math.min(i.w, i.h) / 2;
  const n = Math.round(2 + (i.amount / 100) * 6);
  const t = (m * 0.1 * i.thick) / 100;
  const circleAt = (q: number, width: number, dash?: number[]) =>
    circle(0, 0, q, { stroke: c, width, dash });
  if (i.style === 'target')
    return Array.from({ length: n + 1 }, (_, q) =>
      circle(0, 0, m * (1 - q / (n + 1)), { fill: q % 2 ? k.paper : c }),
    );
  if (i.style === 'ripple')
    return Array.from({ length: n + 2 }, (_, q) =>
      circleAt(m * (0.2 + (0.78 * q) / (n + 1)), t * 0.5, [
        m * r.range(0.3, 1.2),
        m * r.range(0.06, 0.4),
      ]),
    );
  if (i.style === 'gear')
    return [
      circleAt(m * 0.96, t * 0.35),
      circleAt(m * 0.72, t * 0.35),
      path(
        Array.from({ length: 60 }, (_, q) => {
          const a = (q * Math.PI) / 30;
          const [p, s] = [at(m * (q % 5 ? 0.86 : 0.76), a), at(m * 0.95, a)];
          return `M${num(p[0])} ${num(p[1])}L${num(s[0])} ${num(s[1])}`;
        }).join(''),
        { stroke: c, width: t * 0.3 },
      ),
      circleAt(m * 0.3, t * 0.5),
    ];
  if (i.style === 'orbit')
    return Array.from(
      { length: 3 },
      (_, q): Shape => ({
        type: 'group',
        rotate: q * 60 + i.seed * 7,
        items: [
          { type: 'group', stretch: 0.34, items: [circleAt(m * 0.94, t * 0.5)] },
          circle(m * 0.94, 0, t * 0.9, { fill: k.gold }),
        ],
      }),
    );
  return [
    ...Array.from({ length: n }, (_, q) =>
      circleAt(m * (0.94 - (0.72 * q) / n), t * (1 - q * 0.08)),
    ),
    circleAt(m * 0.2, t * 0.9),
    circle(0, 0, m * 0.08, { fill: i.ink === 'hot' ? c : k.hot }),
  ];
};
const markShape = (
  id: string,
  x: number,
  y: number,
  s: number,
  c: string,
  t: number,
  r: Random,
): Shape => {
  const pen = { stroke: c, width: t, cap: 'round' as const, join: 'round' as const };
  const j = () => r.signed() * s * 0.08;
  switch (id) {
    case 'plus':
      return path(
        `M${num(x - s + j())} ${num(y + j())}L${num(x + s)} ${num(y + j())}M${num(x + j())} ${num(y - s)}L${num(x + j())} ${num(y + s)}`,
        pen,
      );
    case 'tri':
      return path(polygon(star(x, y, s, 3)), pen);
    case 'star':
      return path(polygon(star(x, y, s * 1.2, 4, 0.18)), { fill: c });
    case 'dot':
      return circle(x, y, s * 0.55, { fill: c });
    case 'arrow':
      return path(
        `M${num(x - s)} ${num(y)}H${num(x + s)}M${num(x + s * 0.3)} ${num(y - s * 0.6)}L${num(x + s)} ${num(y)}L${num(x + s * 0.3)} ${num(y + s * 0.6)}`,
        pen,
      );
    default:
      return path(
        `M${num(x - s * 0.8 + j())} ${num(y - s * 0.8)}L${num(x + s * 0.8)} ${num(y + s * 0.8 + j())}M${num(x + s * 0.8)} ${num(y - s * 0.9 + j())}L${num(x - s * 0.9)} ${num(y + s * 0.8)}`,
        pen,
      );
  }
};
const marks: Draw = (i, c, _k, r) => {
  const n = Math.round((i.amount / 100) * 40);
  const pick = () =>
    i.style === 'mix' ? r.pick(['cross', 'plus', 'tri', 'star', 'dot']) : i.style;
  if (!n) {
    const s = Math.min(i.w, i.h) * 0.42;
    return [markShape(pick(), 0, 0, s, c, (s * 0.2 * i.thick) / 100, r)];
  }
  return Array.from({ length: n + 1 }, () => {
    const s = 13 * r.range(0.6, 1.5);
    return markShape(
      pick(),
      r.signed() * (i.w / 2 - s),
      r.signed() * (i.h / 2 - s),
      s,
      c,
      (s * 0.26 * i.thick) / 100,
      r,
    );
  });
};
const net: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const t = (2.4 * i.thick) / 100;
  const n = Math.round(3 + (i.amount / 100) * 7);
  const pen = { stroke: c, width: t, cap: 'round' as const };
  if (i.style === 'grid')
    return [
      path(
        [
          ...Array.from(
            { length: n + 1 },
            (_, q) => `M${num(-w / 2 + (q / n) * w)} ${num(-h / 2)}v${num(h)}`,
          ),
          ...Array.from(
            { length: n + 1 },
            (_, q) => `M${num(-w / 2)} ${num(-h / 2 + (q / n) * h)}h${num(w)}`,
          ),
        ].join(''),
        pen,
      ),
    ];
  if (i.style === 'radial')
    return [
      path(
        Array.from({ length: n * 5 }, (_, q) => {
          const a = (q / (n * 5)) * Math.PI * 2 + r.signed() * 0.04;
          const k = r.range(0.2, 0.5);
          return `M${num(Math.cos(a) * w * 0.5 * k)} ${num(Math.sin(a) * h * 0.5 * k)}L${num(Math.cos(a) * w * 0.5)} ${num(Math.sin(a) * h * 0.5)}`;
        }).join(''),
        pen,
      ),
    ];
  if (i.style === 'wave')
    return Array.from({ length: n }, (_, q) => {
      const k = (q + 1) / n;
      return path(
        smooth(
          Array.from({ length: 14 }, (_, m) => {
            const a = (m / 14) * Math.PI * 2;
            const b = 1 + 0.13 * Math.sin(a * 3 + i.seed) + 0.08 * Math.sin(a * 5 + q * 0.3);
            return [Math.cos(a) * w * 0.43 * k * b, Math.sin(a) * h * 0.43 * k * b];
          }),
          true,
        ),
        pen,
      );
    });
  const pts: Pt[] = Array.from({ length: (n + 1) ** 2 }, (_, q) => [
    -w / 2 + ((q % (n + 1)) / n) * w + r.signed() * (w / n) * 0.3,
    -h / 2 + (Math.floor(q / (n + 1)) / n) * h + r.signed() * (h / n) * 0.3,
  ]);
  if (i.style === 'points') {
    /* 每次接到最近、還沒接過的那一顆 */
    const left = pts.filter(() => r.next() < 0.5);
    const some: Pt[] = left.splice(0, 1);
    while (left.length) {
      const [x, y] = some.at(-1)!;
      left.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
      some.push(left.shift()!);
    }
    return [
      path(
        some
          .slice(1)
          .map((p, q) =>
            r.next() < 0.8
              ? `M${num(some[q]![0])} ${num(some[q]![1])}L${num(p[0])} ${num(p[1])}`
              : '',
          )
          .join(''),
        pen,
      ),
      ...some.map(([x, y]) => circle(x, y, t * r.range(1.4, 3.2), { fill: c })),
    ];
  }
  let d = '';
  for (let y = 0; y <= n; y++)
    for (let x = 0; x <= n; x++) {
      const p = pts[y * (n + 1) + x]!;
      const to = (q: Pt | undefined) => {
        if (q) d += `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}`;
      };
      if (x < n) to(pts[y * (n + 1) + x + 1]);
      if (y < n) to(pts[(y + 1) * (n + 1) + x]);
      if (x < n && y < n && (x + y) % 2) to(pts[(y + 1) * (n + 1) + x + 1]);
      if (x > 0 && y < n && (x + y) % 2) to(pts[(y + 1) * (n + 1) + x - 1]);
    }
  return [path(d, { ...pen, join: 'round' })];
};
const screen: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const step = 34 - (i.amount / 100) * 22;
  let d = '';
  if (i.style === 'dots') {
    for (let y = -h / 2, j = 0; y < h / 2; y += step * 0.87, j++)
      for (let x = -w / 2 + (j % 2 ? step / 2 : 0); x < w / 2; x += step) {
        const q =
          step *
          0.62 *
          Math.max(0, 1 - Math.hypot(x / (w / 2), y / (h / 2))) ** 0.6 *
          (i.thick / 100);
        if (q > 0.6)
          d += `M${num(x - q)} ${num(y)}a${num(q)} ${num(q)} 0 1 0 ${num(q * 2)} 0a${num(q)} ${num(q)} 0 1 0 ${num(-q * 2)} 0Z`;
      }
    return [path(d, { fill: c })];
  }
  if (i.style === 'bars') {
    for (let x = -w / 2; x < w / 2; ) {
      const t = r.range(0.12, 0.7) * step * (i.thick / 100);
      d += `M${num(x)} ${num(-h / 2)}h${num(Math.min(t, w / 2 - x))}v${num(h)}h${num(-Math.min(t, w / 2 - x))}Z`;
      x += t + r.range(0.14, 0.5) * step;
    }
    return [path(d, { fill: c })];
  }
  if (i.style === 'check') {
    for (let y = -h / 2, j = 0; y < h / 2 - 1; y += step, j++)
      for (let x = -w / 2 + (j % 2 ? step : 0); x < w / 2 - 1; x += step * 2)
        d += `M${num(x)} ${num(y)}h${num(Math.min(step, w / 2 - x))}v${num(Math.min(step, h / 2 - y))}h${num(-Math.min(step, w / 2 - x))}Z`;
    return [path(d, { fill: c })];
  }
  const lean = i.style === 'slash' ? h : 0;
  for (let x = -w / 2 - lean; x < w / 2; x += step)
    d += `M${num(x)} ${num(h / 2)}L${num(x + lean)} ${num(-h / 2)}`;
  return [
    {
      type: 'group',
      clip: `M${num(-w / 2)} ${num(-h / 2)}h${num(w)}v${num(h)}h${num(-w)}Z`,
      items: [path(d, { stroke: c, width: step * 0.42 * (i.thick / 100) })],
    },
  ];
};
const shards: Draw = (i, c, k, r) => {
  const n = Math.round(4 + (i.amount / 100) * 46);
  return Array.from({ length: n }, (_, q): Shape[] => {
    const s = 44 * (i.thick / 100) * r.range(0.25, 1.2);
    const [x, y] = [r.signed() * (i.w / 2 - s), r.signed() * (i.h / 2 - s)];
    const a = r.next() * Math.PI * 2;
    if (i.style === 'confetti')
      return [
        {
          type: 'group',
          x,
          y,
          rotate: (a * 180) / Math.PI,
          items: [
            rect(-s * 0.3, -s * 0.14, s * 0.6, s * 0.28, {
              fill: [c, k.gold, k.soft, k.hot][q % 4]!,
            }),
          ],
        },
      ];
    if (i.style === 'paper')
      return [
        {
          type: 'group',
          x,
          y,
          rotate: r.signed() * 24,
          items: [
            path(torn(-s * 0.16, -s * 1.3, s * 0.32, s * 2.6, r, s * 0.03), {
              fill: q % 3 ? c : k.paper,
              stroke: k.main,
              width: 1.2,
            }),
          ],
        },
      ];
    if (i.style === 'crystal') {
      const p = (u: number, v: number): Pt => [
        x + Math.cos(a) * u * s - Math.sin(a) * v * s,
        y + Math.sin(a) * u * s + Math.cos(a) * v * s,
      ];
      return [
        path(
          polygon([p(-1, 0), p(-0.5, -0.36), p(0.7, -0.3), p(1.1, 0), p(0.7, 0.3), p(-0.5, 0.36)]),
          { fill: k.pale, stroke: c, width: 1.8, join: 'round' },
        ),
        path(polygon([p(-1, 0), p(-0.5, 0.36), p(0.7, 0.3), p(1.1, 0)]), { fill: c, opacity: 0.8 }),
      ];
    }
    const pts = Array.from({ length: 3 }, (_, m) =>
      at(s * r.range(0.5, 1), a + (m * Math.PI * 2) / 3 + r.signed() * 0.5, x, y),
    );
    const mid: Pt = [(pts[0]![0] + pts[1]![0]) / 2, (pts[0]![1] + pts[1]![1]) / 2];
    return [
      path(polygon(pts), { fill: q % 3 === 0 ? k.soft : c, opacity: q % 3 === 1 ? 0.6 : 1 }),
      path(polygon([mid, pts[1]!, pts[2]!]), { fill: k.pale, opacity: 0.55 }),
    ];
  }).flat();
};
const melt: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const n = Math.round(4 + (i.amount / 100) * 12);
  if (i.style === 'pool')
    return Array.from({ length: n }, () => {
      const [x, y, s] = [
        r.signed() * w * 0.45,
        r.signed() * h * 0.4,
        (12 + r.next() * 26) * (i.thick / 100),
      ];
      return path(
        `M${num(x)} ${num(y - s * 2)}C${num(x + s * 0.3)} ${num(y - s * 0.7)} ${num(x + s)} ${num(y - s * 0.3)} ${num(x + s)} ${num(y + s * 0.2)}A${num(s)} ${num(s)} 0 1 1 ${num(x - s)} ${num(y + s * 0.2)}C${num(x - s)} ${num(y - s * 0.3)} ${num(x - s * 0.3)} ${num(y - s * 0.7)} ${num(x)} ${num(y - s * 2)}Z`,
        { fill: c },
      );
    });
  const top = -h / 2;
  const base = i.style === 'veil' ? h * 0.5 : h * 0.16;
  const step = w / n;
  let d = `M${num(-w / 2)} ${num(top)}H${num(w / 2)}V${num(top + base * 0.6)}`;
  for (let q = n - 1; q >= 0; q--) {
    const x1 = -w / 2 + q * step;
    const fat = step * r.range(0.3, 0.46);
    const cx = x1 + step / 2;
    const len = top + base + (h - base - fat) * r.next() ** 1.4;
    d += `C${num(cx + step * 0.42)} ${num(top + base * 0.9)} ${num(cx + fat)} ${num(top + base)} ${num(cx + fat)} ${num(Math.max(top + base, len * 0.6 + (top + base) * 0.4))}V${num(len)}A${num(fat)} ${num(fat)} 0 0 1 ${num(cx - fat)} ${num(len)}V${num(Math.max(top + base, len * 0.6 + (top + base) * 0.4))}C${num(cx - fat)} ${num(top + base)} ${num(cx - step * 0.42)} ${num(top + base * 0.9)} ${num(x1)} ${num(top + base * 0.6)}`;
  }
  return [path(`${d}Z`, { fill: c })];
};
const splash: Draw = (i, c, _k, r) => {
  const { w, h } = i;
  const m = Math.min(w, h) / 2;
  const n = Math.round(8 + (i.amount / 100) * 46);
  const out: Shape[] = [];
  if (i.style !== 'spray') {
    const arms = i.style === 'ink' ? 22 : 30;
    out.push(
      path(
        smooth(
          Array.from({ length: arms }, (_, q) => {
            const a = (q / arms) * Math.PI * 2;
            const k =
              i.style === 'ink'
                ? q % 2
                  ? 0.34 + r.next() * 0.08
                  : r.range(0.42, 0.92)
                : r.range(0.62, 0.78);
            return [Math.cos(a) * (w / 2) * k, Math.sin(a) * (h / 2) * k];
          }),
          true,
        ),
        { fill: c },
      ),
    );
  }
  for (let q = 0; q < n; q++) {
    const a = r.next() * Math.PI * 2;
    const u = i.style === 'spray' ? r.next() ** 0.7 : r.range(0.6, 1);
    out.push(
      circle(
        Math.cos(a) * (w / 2) * u,
        Math.sin(a) * (h / 2) * u,
        m * (i.style === 'spray' ? 0.05 : 0.045) * r.range(0.15, 1) ** 1.5 * (i.thick / 100),
        { fill: c },
      ),
    );
  }
  return out;
};
const words: Draw = (i, c, k) => {
  const t = i.text || ' ';
  const chars = [...t];
  const tall = i.style === 'vertical' || i.style === 'serifV';
  const family = i.style === 'black' || i.style === 'vertical' || i.style === 'band' ? SANS : SERIF;
  if (tall) {
    const size = Math.min(i.w * 0.9, (i.h / chars.length) * 0.92);
    const pitch = i.h / chars.length;
    return vertical(t, 0, -i.h / 2 + pitch / 2, size, { pitch, fill: c, weight: 700, family });
  }
  /* 量出來的寬度到瀏覽器才知道；這裡用估計值，合成時再縮到剛好（見 compose.ts 的 fitText） */
  const size = i.h * 0.8;
  if (i.style === 'band')
    return [
      path(
        polygon([
          [-i.w / 2, -i.h / 2],
          [i.w / 2, -i.h * 0.42],
          [i.w * 0.49, i.h / 2],
          [-i.w * 0.49, i.h * 0.44],
        ]),
        { fill: c },
      ),
      text(t, 0, 0, size * 0.74, { anchor: 'middle', weight: 900, family, fill: k.paper }),
    ];
  if (i.style === 'outline')
    return [
      text(t, 0, 0, size, {
        anchor: 'middle',
        weight: 900,
        family,
        fill: k.paper,
        stroke: c,
        width: Math.max(1.5, (size * 0.05 * i.thick) / 100),
      }),
    ];
  return [
    text(t, 0, 0, size, {
      anchor: 'middle',
      weight: i.style === 'black' ? 900 : 700,
      family,
      fill: c,
    }),
  ];
};

const DRAW: Record<Exclude<KindId, 'art'>, Draw> = {
  drips,
  squares,
  wire,
  slab,
  brush,
  scribble,
  threads,
  rings,
  marks,
  flora: (i, c, k) => {
    const s = Math.min(i.w, i.h) / 100;
    return [
      {
        type: 'group',
        scale: s,
        items: flora(
          (i.style in FLORA ? i.style : 'rose') as FloraId,
          { ...k, main: c },
          (2.6 * i.thick) / 100 / Math.max(0.6, s) ** 0.8,
        ),
      },
    ];
  },
  net,
  screen,
  shards,
  melt,
  splash,
  emblem: (i, c, k) => [
    emblem(i.style as EmblemId, 0, 0, Math.min(i.w, i.h), { fill: c, line: k.paper }),
  ],
  text: words,
};
/** 以物件中心為原點的圖元；c 是實際要用的顏色 */
export function itemShapes(i: Item, c: string, inks: Inks): Shape[] {
  if (i.kind === 'art') return [];
  return DRAW[i.kind](i, c, inks, createRandom(`spot-${i.kind}-${i.style}-${i.seed}`));
}
/** 會畫很多小東西、才有「多少」可以調的種類 */
export const HAS_AMOUNT: ReadonlySet<KindId> = new Set([
  'drips',
  'squares',
  'scribble',
  'threads',
  'rings',
  'marks',
  'net',
  'screen',
  'shards',
  'melt',
  'splash',
]);
export const HAS_THICK: ReadonlySet<KindId> = new Set([
  'drips',
  'squares',
  'wire',
  'scribble',
  'threads',
  'rings',
  'marks',
  'flora',
  'net',
  'screen',
  'shards',
  'splash',
]);
/** 每次形狀都不一樣的種類（換一個樣子） */
export const HAS_SEED: ReadonlySet<KindId> = new Set([
  'drips',
  'squares',
  'brush',
  'scribble',
  'threads',
  'marks',
  'net',
  'shards',
  'melt',
  'splash',
  'slab',
]);
