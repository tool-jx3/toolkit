/**
 * 紙本道具共用的東西（2026-12-23，證書、醫療文件、日曆、書封、污漬）：舊紙、直書的段落、關防與圓章、簽名、指印與手印。
 * 都是 `Shape[]`，決定性亂數。
 */

import { PICTURE_SERIF, type Shape } from './index';
import {
  circle,
  createRandom,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
  vertical,
} from './kit';

export const HAND_FONT = 'LXGW WenKai TC';
const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;

/** 撕過、磨過的紙邊（rough：起伏的大小） */
export function raggedEdge(w: number, h: number, rough: number, seed: string | number): string {
  if (rough <= 0) return `M0 0H${w}V${h}H0Z`;
  const r = createRandom(`edge-${seed}`);
  const pts: Pt[] = [];
  const step = Math.max(14, Math.min(w, h) / 34);
  const side = (len: number, put: (t: number, d: number) => Pt) => {
    const n = Math.max(4, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const deep = r.next() < 0.07 ? r.range(1.4, 2.8) : r.range(0, 1);
      pts.push(put((i + r.range(0.1, 0.9)) / n, deep * rough));
    }
  };
  side(w, (t, d) => [t * w, d]);
  side(h, (t, d) => [w - d, t * h]);
  side(w, (t, d) => [w - t * w, h - d]);
  side(h, (t, d) => [d, h - t * h]);
  return polygon(pts);
}
/** 一張舊紙，內容畫在上面；wear 0～100：變黃、斑點、摺痕、破邊 */
export function paperSheet(
  w: number,
  h: number,
  o: { color: string; wear: number; seed: string | number; folds?: boolean; burnt?: boolean },
  content: readonly Shape[],
): Shape[] {
  const k = o.wear / 100;
  const r = createRandom(`sheet-${o.seed}`);
  const tone = mix(o.color, '#7a5426', 0.55);
  const edge = o.burnt ? '#1c0f06' : tone;
  const rough = o.burnt ? 8 + k * 16 : k * 11;
  const s = Math.min(w, h);
  const spots = Array.from({ length: Math.round(k * 9) }, (): Shape => {
    const x = r.range(0, w);
    const y = r.range(0, h);
    const rr = r.range(s * 0.03, s * 0.13);
    return circle(x, y, rr, {
      fill: radial(x, y, rr, [0, `${tone}40`], [0.8, `${tone}22`], [1, `${tone}00`]),
    });
  });
  const side = (depth: number, a: string): Shape[] => [
    rect(0, 0, w, depth, { fill: linear(0, 0, 0, depth, [0, a], [1, `${edge}00`]) }),
    rect(0, h - depth, w, depth, { fill: linear(0, h, 0, h - depth, [0, a], [1, `${edge}00`]) }),
    rect(0, 0, depth, h, { fill: linear(0, 0, depth, 0, [0, a], [1, `${edge}00`]) }),
    rect(w - depth, 0, depth, h, { fill: linear(w, 0, w - depth, 0, [0, a], [1, `${edge}00`]) }),
  ];
  const hex = (v: number) =>
    Math.round(Math.min(1, v) * 255)
      .toString(16)
      .padStart(2, '0');
  const folds: Shape[] =
    o.folds && k > 0.05
      ? [
          [0, h / 2, w, h / 2],
          [w / 2, 0, w / 2, h],
        ].flatMap(([a, b, c, d]) => [
          line(a!, b!, c!, d!, { stroke: '#000000', width: 2.4, opacity: 0.05 + k * 0.12 }),
          line(
            a! + (a === c ? 2.4 : 0),
            b! + (b === d ? 2.4 : 0),
            c! + (a === c ? 2.4 : 0),
            d! + (b === d ? 2.4 : 0),
            { stroke: '#ffffff', width: 2, opacity: 0.1 + k * 0.2 },
          ),
        ])
      : [];
  const outline = raggedEdge(w, h, rough, o.seed);
  return [
    {
      type: 'group',
      clip: outline,
      items: [
        rect(0, 0, w, h, { fill: mix(o.color, '#b98f4f', k * 0.3) }),
        ...(k > 0 ? paperGrain(w, h, o.seed, { amount: 0.4 + k * 1.6 }) : []),
        ...spots,
        ...content,
        ...folds,
        ...(k > 0 || o.burnt
          ? side(s * (o.burnt ? 0.1 : 0.05 + k * 0.07), `${edge}${hex(o.burnt ? 0.85 : k * 0.5)}`)
          : []),
        ...(o.burnt ? [path(outline, { stroke: '#0d0602', width: 9, opacity: 0.8 })] : []),
      ],
    },
  ];
}
/** 直書的段落：由右到左一行一行排；`|` 不特別處理，換行就換一直行。回傳用掉的寬度 */
export function verticalBlock(
  t: string,
  right: number,
  top: number,
  height: number,
  size: number,
  o: { fill: string; family?: string; weight?: number; pitch?: number; gap?: number } = {
    fill: '#000000',
  },
): { items: Shape[]; width: number } {
  const pitch = o.pitch ?? size * 1.14;
  const gap = o.gap ?? size * 1.75;
  const per = Math.max(1, Math.floor(height / pitch));
  const cols: string[] = [];
  for (const raw of t.split('\n')) {
    const chars = [...raw];
    if (!chars.length) cols.push('');
    for (let i = 0; i < chars.length; ) {
      let n = Math.min(per, chars.length - i);
      /* 行首不放標點 */
      while (i + n < chars.length && /[，。、；：！？」』）]/.test(chars[i + n]!) && n < per + 2)
        n++;
      cols.push(chars.slice(i, i + n).join(''));
      i += n;
    }
  }
  const { fill, family = PICTURE_SERIF, weight } = o;
  return {
    items: cols.flatMap((c, i) =>
      vertical(c, right - size / 2 - i * gap, top + size / 2, size, {
        fill,
        family,
        weight,
        pitch,
      }),
    ),
    width: Math.max(0, cols.length * gap - (gap - size)),
  };
}
/** 關防、公司章：方框裡的字由右到左直排，撐滿格子；中心在 (x, y) */
export function squareSeal(
  t: string,
  x: number,
  y: number,
  size: number,
  color: string,
  rotate = 0,
): Shape[] {
  const chars = [...t.replace(/\s/g, '')];
  if (!chars.length) return [];
  const cols = Math.max(1, Math.round(Math.sqrt(chars.length / 1.05)));
  const rows = Math.ceil(chars.length / cols);
  const inner = size * 0.82;
  const cw = inner / cols;
  const ch = inner / rows;
  const fs = Math.min(cw, ch * 1.6) * 0.96;
  return [
    {
      type: 'group',
      x,
      y,
      rotate,
      opacity: 0.86,
      items: [
        rect(-size / 2, -size / 2, size, size, {
          stroke: color,
          width: size * 0.05,
          radius: size * 0.02,
        }),
        ...chars.map((c, i): Shape => {
          const col = Math.floor(i / rows);
          return {
            type: 'group',
            x: inner / 2 - (col + 0.5) * cw,
            y: -inner / 2 + ((i % rows) + 0.5) * ch,
            stretch: Math.min(1.5, (ch * 0.96) / fs),
            items: [
              text(c, 0, 0, fs, {
                anchor: 'middle',
                weight: 700,
                fill: color,
                family: PICTURE_SERIF,
              }),
            ],
          };
        }),
      ],
    },
  ];
}
/** 圓章：外圈一行字、中間一行（日期）、下面一行 */
export function roundSeal(
  lines: readonly [string, string, string],
  x: number,
  y: number,
  r: number,
  color: string,
  rotate = -8,
): Shape[] {
  const [top, mid, low] = lines;
  const fitted = (t: string, max: number, size: number) =>
    Math.min(size, (max / Math.max(1, [...t].length)) * 1.05);
  return [
    {
      type: 'group',
      x,
      y,
      rotate,
      opacity: 0.84,
      items: [
        circle(0, 0, r, { stroke: color, width: r * 0.06 }),
        circle(0, 0, r * 0.88, { stroke: color, width: r * 0.02 }),
        line(-r * 0.84, -r * 0.24, r * 0.84, -r * 0.24, { stroke: color, width: r * 0.03 }),
        line(-r * 0.84, r * 0.24, r * 0.84, r * 0.24, { stroke: color, width: r * 0.03 }),
        text(top, 0, -r * 0.5, fitted(top, r * 1.25, r * 0.32), {
          anchor: 'middle',
          weight: 700,
          fill: color,
        }),
        text(mid, 0, 0, Math.min(r * 0.34, (r * 2.7) / Math.max(1, mid.length)), {
          anchor: 'middle',
          weight: 700,
          fill: color,
        }),
        text(low, 0, r * 0.5, fitted(low, r * 1.25, r * 0.32), {
          anchor: 'middle',
          weight: 700,
          fill: color,
        }),
      ],
    },
  ];
}
/** 簽名：手寫字加一撇；(x, y) 是中間 */
export function signature(
  name: string,
  x: number,
  y: number,
  size: number,
  color: string,
  seed: string | number = name,
): Shape[] {
  const t = name.trim();
  if (!t) return [];
  const r = createRandom(`sign-${seed}`);
  const w = [...t].reduce((a, c) => a + ((c.codePointAt(0) ?? 0) > 0x2e7f ? size : size * 0.5), 0);
  const p = [
    [x - w * 0.42, y + size * 0.62],
    [x + w * 0.1, y + size * r.range(0.5, 0.72)],
    [x + w * 0.52, y + size * r.range(0.26, 0.46)],
    [x + w * 0.4, y + size * 0.74],
    [x + w * 0.6, y + size * 0.62],
  ] as const;
  return [
    {
      type: 'group',
      x,
      y,
      rotate: -r.range(3, 7),
      items: [text(t, 0, 0, size, { anchor: 'middle', fill: color, family: HAND })],
    },
    path(smooth(p), { stroke: color, width: size * 0.045, cap: 'round', opacity: 0.9 }),
  ];
}
/** 指印：一圈圈的紋路；中心在 (x, y)，h 是高度 */
export function fingerprint(
  x: number,
  y: number,
  h: number,
  color: string,
  seed: string | number = 1,
): Shape[] {
  const r = createRandom(`finger-${seed}`);
  const w = h * 0.68;
  let d = '';
  for (let i = 1; i <= 9; i++) {
    const k = i / 9.4;
    const rx = (w / 2) * k;
    const ry = (h / 2) * k;
    const cy = h * 0.1 * (1 - k);
    /* 每一圈斷在不同的地方 */
    let a = r.range(0, Math.PI * 2);
    const end = a + Math.PI * 2;
    while (a < end) {
      const b = Math.min(end, a + r.range(0.7, 2.4));
      const p = (q: number) =>
        `${(Math.cos(q) * rx).toFixed(1)} ${(cy + Math.sin(q) * ry).toFixed(1)}`;
      d += `M${p(a)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`;
      a = b + r.range(0.05, 0.28);
    }
  }
  const oval = `M${-w / 2} 0A${w / 2} ${h / 2} 0 1 0 ${w / 2} 0A${w / 2} ${h / 2} 0 1 0 ${-w / 2} 0Z`;
  return [
    {
      type: 'group',
      x,
      y,
      rotate: r.range(-24, 24),
      items: [
        path(oval, { fill: color, opacity: 0.2 }),
        {
          type: 'group',
          clip: oval,
          items: [path(d, { stroke: color, width: h * 0.033, cap: 'round', opacity: 0.85 })],
        },
      ],
    },
  ];
}
/** 手印：中心在 (x, y)，s 是手掌的寬；drag 是往下拖的長度 */
export function handprint(
  x: number,
  y: number,
  s: number,
  color: string,
  seed: string | number = 1,
  o: { drag?: number; left?: boolean; rotate?: number } = {},
): Shape[] {
  const r = createRandom(`hand-${seed}`);
  const drag = o.drag ?? 0;
  const items: Shape[] = [];
  const blob = (cx: number, cy: number, rx: number, ry: number, rot: number, opacity = 0.9) => {
    const pts = Array.from({ length: 12 }, (_, i): Pt => {
      const a = (i / 12) * Math.PI * 2;
      const k = r.range(0.88, 1.08);
      const [px, py] = [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
      const c = Math.cos(rot);
      const z = Math.sin(rot);
      return [cx + px * c - py * z, cy + px * z + py * c];
    });
    items.push(path(smooth(pts, true), { fill: color, opacity }));
  };
  const fingers: [number, number, number, number][] = [
    /* 指根 x、指根 y、長度、角度 */
    [-0.38, -0.34, 0.68, -0.2],
    [-0.13, -0.44, 0.82, -0.05],
    [0.13, -0.42, 0.76, 0.08],
    [0.37, -0.3, 0.58, 0.24],
    [-0.52, 0.16, 0.62, -0.95],
  ];
  if (drag)
    for (const [fx, fy] of [...fingers.slice(0, 4), [0, 0.2], [-0.25, 0.3], [0.25, 0.3]] as [
      number,
      number,
    ][]) {
      const w = s * r.range(0.07, 0.16);
      const x0 = fx * s + r.signed() * s * 0.03;
      const len = drag * r.range(0.55, 1);
      items.push(
        path(
          `M${x0 - w} ${fy * s}L${x0 + w} ${fy * s}L${x0 + w * 0.5} ${fy * s + len}L${x0 - w * 0.3} ${fy * s + len * 0.94}Z`,
          { fill: linear(0, fy * s, 0, fy * s + len, [0, `${color}b0`], [1, `${color}08`]) },
        ),
      );
    }
  blob(0, 0.12 * s, 0.45 * s, 0.44 * s, 0.1, 0.72);
  blob(-0.2 * s, 0.24 * s, 0.22 * s, 0.27 * s, 0.4, 0.55);
  blob(0.24 * s, 0.2 * s, 0.18 * s, 0.28 * s, -0.2, 0.55);
  for (const [fx, fy, len, a] of fingers) {
    const [ux, uy] = [Math.sin(a), -Math.cos(a)];
    for (const [t, l, k] of [
      [0.2, 0.17, 0.088],
      [0.53, 0.14, 0.084],
      [0.84, 0.13, 0.092],
    ] as const)
      blob((fx + ux * len * t) * s, (fy + uy * len * t) * s, k * s, l * len * s * 1.05, a, 0.86);
  }
  for (let i = 0; i < 26; i++) {
    const a = r.range(0, Math.PI * 2);
    const q = r.range(0.35, 1.25) * s;
    items.push(
      circle(Math.cos(a) * q, Math.sin(a) * q - 0.1 * s, r.range(0.004, 0.02) * s, {
        fill: color,
        opacity: 0.8,
      }),
    );
  }
  return [{ type: 'group', x, y, rotate: o.rotate ?? 0, mirror: !!o.left, items }];
}
/** 假的風景照：山、霧、一個人影（網頁道具、日曆、書封共用） */
export function mistyPhoto(
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  tint: string,
): Shape[] {
  const r = createRandom(`photo-${seed}`);
  const ridge = (base: number, amp: number) => {
    let p = `M0 ${h}`;
    for (let i = 0; i <= 12; i++) p += `L${(i / 12) * w} ${base - r.next() * amp}`;
    return `${p}L${w} ${h}Z`;
  };
  const px = w * r.range(0.3, 0.7);
  const s = h * 0.2;
  return [
    {
      type: 'group',
      x,
      y,
      clip: `M0 0H${w}V${h}H0Z`,
      items: [
        rect(0, 0, w, h, {
          fill: linear(
            0,
            0,
            0,
            h,
            [0, mix('#5c666e', tint, 0.12)],
            [0.62, '#b9c0c0'],
            [1, '#59625f'],
          ),
        }),
        path(ridge(h * 0.6, h * 0.26), { fill: '#7b868a' }),
        path(ridge(h * 0.72, h * 0.2), { fill: '#59646a' }),
        path(ridge(h * 0.84, h * 0.1), { fill: '#3b4447' }),
        rect(0, h * 0.8, w, h * 0.2, { fill: '#2b3231' }),
        circle(px, h * 0.8 - s * 0.88, s * 0.12, { fill: '#14181a' }),
        path(
          `M${px - s * 0.13} ${h * 0.8}L${px - s * 0.17} ${h * 0.8 - s * 0.62}Q${px} ${h * 0.8 - s * 0.86} ${px + s * 0.17} ${h * 0.8 - s * 0.62}L${px + s * 0.13} ${h * 0.8}Z`,
          { fill: '#14181a' },
        ),
        rect(0, h * 0.5, w, h * 0.34, {
          fill: linear(
            0,
            h * 0.5,
            0,
            h * 0.84,
            [0, '#ffffff00'],
            [0.5, '#e8ecec66'],
            [1, '#ffffff00'],
          ),
        }),
      ],
    },
  ];
}
