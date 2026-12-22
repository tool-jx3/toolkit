/**
 * 紋章的圖：盾（底、分割、毛皮、條帶、圖案）＋盾外（冠冕、桂冠或交叉的劍、寫著格言的飾帶）。
 * 盾的座標是 400 × 480 的框；全部是向量圖元（core/vector）。
 */
import { fontFamilyCss } from '@/core/fonts';
import { num, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import type { ChargeDef, CrestDoc, Partition, Place, Solid, Tincture } from './model';

/** 盾形：輪廓、分割與圖案的中心高度、圖案離中心的倍率（尖的、圓的盾要往內收） */
const SHIELD: Record<CrestDoc['shield'], [string, number, number?]> = {
  heater: ['M10 10H390V205C390 335 300 420 200 470C100 420 10 335 10 205Z', 210],
  french: [
    'M10 10H390V395Q390 440 345 440H250Q210 440 200 470Q190 440 150 440H55Q10 440 10 395Z',
    225,
  ],
  spanish: ['M10 10H390V280A190 190 0 0 1 10 280Z', 225],
  swiss: [
    'M10 34Q62 8 108 26Q158 44 200 12Q242 44 292 26Q338 8 390 34V205C390 335 300 420 200 470C100 420 10 335 10 205Z',
    215,
  ],
  kite: [
    'M200 10C322 10 388 66 382 152C372 292 284 402 200 472C116 402 28 292 18 152C12 66 78 10 200 10Z',
    195,
    0.9,
  ],
  horse: [
    'M92 10Q200 34 308 10Q322 54 386 74Q352 150 384 246C392 372 268 418 200 470C132 418 8 372 16 246Q48 150 14 74Q78 54 92 10Z',
    220,
  ],
  oval: ['M200 10A182 230 0 0 1 200 470A182 230 0 0 1 200 10Z', 240, 0.88],
  lozenge: ['M200 6L388 240L200 474L12 240Z', 240, 0.68],
  banner: ['M10 10H390V450H10Z', 230],
};

export const COLOR: Record<CrestDoc['palette'], Record<Solid, string>> = {
  classic: {
    or: '#e3b341',
    argent: '#f1efe8',
    gules: '#b3262e',
    azure: '#23509a',
    sable: '#26262b',
    vert: '#2c7446',
    purpure: '#6c3a80',
    tenne: '#b8662b',
    sanguine: '#75202f',
  },
  muted: {
    or: '#c9a55c',
    argent: '#dcd6c6',
    gules: '#8f3a37',
    azure: '#3f5675',
    sable: '#33312f',
    vert: '#4d6650',
    purpure: '#5d4867',
    tenne: '#96623f',
    sanguine: '#5f2b33',
  },
  bright: {
    or: '#ffd23e',
    argent: '#ffffff',
    gules: '#e02b34',
    azure: '#1d6be0',
    sable: '#17171a',
    vert: '#139b4c',
    purpure: '#8a3cc0',
    tenne: '#f08025',
    sanguine: '#9c1734',
  },
};
const DARK = '#1c1a1d';
const isFur = (t: Tincture): t is 'ermine' | 'vair' => t === 'ermine' || t === 'vair';

const ALL = 'M-20 -20H420V500H-20Z';
const poly = (...p: number[]): string => {
  let d = '';
  for (let i = 0; i < p.length; i += 2)
    d += `${i ? 'L' : 'M'}${num(p[i] as number)} ${num(p[i + 1] as number)}`;
  return `${d}Z`;
};

/** 毛皮：白貂（白底黑尾）、松鼠（藍白鐘形交錯） */
function fur(kind: 'ermine' | 'vair', c: Record<Solid, string>): Shape[] {
  const out: Shape[] = [{ type: 'path', d: ALL, fill: c.argent }];
  if (kind === 'ermine') {
    let d = '';
    for (let r = 0; r < 11; r++)
      for (let i = 0; i < 9; i++) {
        const x = i * 50 + (r % 2 ? 25 : 0);
        const y = r * 46 + 4;
        d += `M${x} ${y}Q${x + 4} ${y + 14} ${x + 9} ${y + 24}Q${x + 3} ${y + 21} ${x} ${y + 27}Q${x - 3} ${y + 21} ${x - 9} ${y + 24}Q${x - 4} ${y + 14} ${x} ${y}Z`;
        for (const [a, b] of [
          [0, -5],
          [-6, 0],
          [6, 0],
        ] as const)
          d += `M${x + a - 2.6} ${y + b}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z`;
      }
    out.push({ type: 'path', d, fill: c.sable });
  } else {
    let d = '';
    for (let r = 0; r < 9; r++)
      for (let i = -1; i < 8; i++) {
        const x = i * 60 + (r % 2 ? 30 : 0);
        const y = r * 56;
        d += `M${x} ${y + 56}Q${x + 14} ${y + 44} ${x + 14} ${y + 24}Q${x + 16} ${y + 8} ${x + 30} ${y}Q${x + 44} ${y + 8} ${x + 46} ${y + 24}Q${x + 46} ${y + 44} ${x + 60} ${y + 56}Z`;
      }
    out.push({ type: 'path', d, fill: c.azure });
  }
  return out;
}

const paint = (d: string, t: Tincture, c: Record<Solid, string>): Shape =>
  isFur(t) ? { type: 'group', clip: d, items: fur(t, c) } : { type: 'path', d, fill: c[t] };

/** 分割：第二個顏色蓋住的部分（第一個顏色先鋪滿） */
export function partitionPath(p: Partition, cy: number, n: number): string {
  const [L, R, T, B] = [-20, 420, -20, 500];
  const x = 200;
  /* 斜線走 45 度，經過中心 */
  const far = 520;
  switch (p) {
    case 'plain':
      return '';
    case 'perPale':
      return poly(x, T, R, T, R, B, x, B);
    case 'perFess':
      return poly(L, cy, R, cy, R, B, L, B);
    case 'perBend':
      return poly(x - far, cy - far, x + far, cy + far, x - far, cy + far);
    case 'perBendSinister':
      return poly(x + far, cy - far, x + far, cy + far, x - far, cy + far);
    case 'perChevron':
      return poly(x, cy - 40, x + far, cy - 40 + far, x - far, cy - 40 + far);
    case 'perSaltire':
      return (
        poly(x, cy, x - far, cy - far, x - far, cy + far) +
        poly(x, cy, x + far, cy - far, x + far, cy + far)
      );
    case 'quarterly':
      return poly(x, T, R, T, R, cy, x, cy) + poly(L, cy, x, cy, x, B, L, B);
    case 'gyronny': {
      let d = '';
      for (let i = 0; i < 8; i += 2) {
        const a = ((i * 45 - 90) * Math.PI) / 180;
        const b = (((i + 1) * 45 - 90) * Math.PI) / 180;
        d += poly(
          x,
          cy,
          x + Math.cos(a) * 900,
          cy + Math.sin(a) * 900,
          x + Math.cos(b) * 900,
          cy + Math.sin(b) * 900,
        );
      }
      return d;
    }
    case 'paly': {
      const w = 380 / n;
      let d = '';
      for (let i = 1; i < n; i += 2)
        d += poly(10 + w * i, T, 10 + w * (i + 1), T, 10 + w * (i + 1), B, 10 + w * i, B);
      return d;
    }
    case 'barry': {
      const h = 460 / n;
      let d = '';
      for (let i = 1; i < n; i += 2)
        d += poly(L, 10 + h * i, R, 10 + h * i, R, 10 + h * (i + 1), L, 10 + h * (i + 1));
      return d;
    }
    case 'bendy': {
      const w = 840 / n;
      let d = '';
      for (let i = 1; i < n; i += 2) {
        /* 左上到右下的條：x - y 是常數 */
        const s = -460 + w * i;
        d += poly(s, 0, s + w, 0, s + w + 500, 500, s + 500, 500);
      }
      return d;
    }
    case 'chequy': {
      const w = 380 / n;
      let d = '';
      for (let r = 0; r * w < 470; r++)
        for (let i = r % 2 ? 0 : 1; i < n; i += 2)
          d += poly(
            10 + w * i,
            10 + w * r,
            10 + w * (i + 1),
            10 + w * r,
            10 + w * (i + 1),
            10 + w * (r + 1),
            10 + w * i,
            10 + w * (r + 1),
          );
      return d;
    }
    case 'lozengy': {
      const w = 380 / n;
      const h = w * 1.5;
      let d = '';
      for (let r = -1; r * h < 480; r++)
        for (let i = 0; i <= n; i++)
          d += poly(
            10 + w * i,
            10 + h * r,
            10 + w * (i + 0.5),
            10 + h * (r + 0.5),
            10 + w * i,
            10 + h * (r + 1),
            10 + w * (i - 0.5),
            10 + h * (r + 0.5),
          );
      return d;
    }
  }
}

function ordinaryPath(d: CrestDoc, cy: number): string {
  const w = (104 * d.ordinaryWidth) / 100;
  const h = w / 2;
  const s = h * Math.SQRT2;
  const [x, f] = [200, 520];
  const bend = poly(x - f + s, cy - f, x + f + s, cy + f, x + f - s, cy + f, x - f - s, cy - f);
  const sinister = poly(x + f - s, cy - f, x - f - s, cy + f, x - f + s, cy + f, x + f + s, cy - f);
  switch (d.ordinary) {
    case 'pale':
      return poly(x - h, -20, x + h, -20, x + h, 500, x - h, 500);
    case 'fess':
      return poly(-20, cy - h, 420, cy - h, 420, cy + h, -20, cy + h);
    case 'bend':
      return bend;
    case 'bendSinister':
      return sinister;
    case 'chevron': {
      const top = cy - 70;
      return poly(
        x,
        top,
        x + f,
        top + f,
        x + f,
        top + f + w * 1.25,
        x,
        top + w * 1.25,
        x - f,
        top + f + w * 1.25,
        x - f,
        top + f,
      );
    }
    case 'cross':
      return poly(
        x - h,
        -20,
        x + h,
        -20,
        x + h,
        cy - h,
        420,
        cy - h,
        420,
        cy + h,
        x + h,
        cy + h,
        x + h,
        500,
        x - h,
        500,
        x - h,
        cy + h,
        -20,
        cy + h,
        -20,
        cy - h,
        x - h,
        cy - h,
      );
    case 'saltire':
      return poly(
        x,
        cy - s,
        x + f,
        cy - s - f,
        x + f + s,
        cy - f,
        x + s,
        cy,
        x + f + s,
        cy + f,
        x + f,
        cy + s + f,
        x,
        cy + s,
        x - f,
        cy + s + f,
        x - f - s,
        cy + f,
        x - s,
        cy,
        x - f - s,
        cy - f,
        x - f,
        cy - s - f,
      );
    case 'chief':
      return poly(-20, -20, 420, -20, 420, 10 + w * 1.25, -20, 10 + w * 1.25);
    case 'base':
      return poly(-20, 470 - w * 1.5, 420, 470 - w * 1.5, 420, 500, -20, 500);
    case 'pile':
      return poly(x - w * 1.25, -20, x + w * 1.25, -20, x, cy + 190);
    case 'canton':
      return poly(-20, -20, 10 + w * 1.3, -20, 10 + w * 1.3, 10 + w * 1.3, -20, 10 + w * 1.3);
    default:
      return '';
  }
}

/** 圖案的中心與大小 */
export function spots(
  place: Place,
  count: number,
  cy: number,
  k = 1,
): { x: number; y: number; s: number }[] {
  return rawSpots(place, count, cy).map((p) => ({
    x: 200 + (p.x - 200) * k,
    y: cy + (p.y - cy) * k,
    s: p.s * k,
  }));
}

function rawSpots(place: Place, count: number, cy: number): { x: number; y: number; s: number }[] {
  const grid: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [
      [-86, 0],
      [86, 0],
    ],
    3: [
      [-98, -92],
      [98, -92],
      [0, 112],
    ],
    4: [
      [-92, -92],
      [92, -92],
      [-76, 86],
      [76, 86],
    ],
    5: [
      [-98, -98],
      [98, -98],
      [0, 0],
      [-82, 96],
      [82, 96],
    ],
    6: [
      [-116, -108],
      [0, -108],
      [116, -108],
      [-62, 6],
      [62, 6],
      [0, 124],
    ],
    7: [
      [-116, -108],
      [0, -108],
      [116, -108],
      [-110, 8],
      [0, 8],
      [110, 8],
      [0, 126],
    ],
    8: [
      [-116, -108],
      [0, -108],
      [116, -108],
      [-110, 8],
      [0, 8],
      [110, 8],
      [-56, 122],
      [56, 122],
    ],
  };
  const size = [0, 230, 150, 138, 128, 108, 98, 94, 92][count] ?? 90;
  if (place === 'around')
    return Array.from({ length: count }, (_, i) => {
      const a = ((i / count) * 360 - 90) * (Math.PI / 180);
      return {
        x: 200 + Math.cos(a) * 142,
        y: cy + Math.sin(a) * (a > 0 && a < Math.PI ? 168 : 158),
        s: 66,
      };
    });
  if (place === 'chief') {
    const s = Math.min(92, 330 / count);
    const gap = Math.min(110, 330 / count);
    return Array.from({ length: count }, (_, i) => ({
      x: 200 + (i - (count - 1) / 2) * gap,
      y: 74,
      s,
    }));
  }
  const at: Record<string, [number, number, number]> = {
    center: [200, cy, 1],
    base: [200, cy + 142, 0.44],
    dexter: [96, cy, 0.5],
    sinister: [304, cy, 0.5],
    canton: [74, 74, 0.42],
    q1: [104, (cy + 10) / 2 + 4, 0.6],
    q2: [296, (cy + 10) / 2 + 4, 0.6],
    q3: [116, cy + 86, 0.55],
    q4: [284, cy + 86, 0.55],
  };
  const [x, y, k] = at[place] as [number, number, number];
  return (grid[count] ?? (grid[1] as [number, number][])).map(([a, b]) => ({
    x: x + a * k,
    y: y + b * k,
    s: size * k,
  }));
}

function chargeShapes(c: ChargeDef, cy: number, k: number, colors: Record<Solid, string>): Shape[] {
  const dark = c.tincture === 'sable' || c.tincture === 'sanguine' || c.tincture === 'purpure';
  return spots(c.place, c.count, cy, k).map(({ x, y, s }) => ({
    type: 'group',
    x,
    y,
    mirror: c.mirror,
    items: [
      emblem(c.emblem, 0, 0, (s * c.size) / 100, {
        fill: colors[c.tincture],
        outline: DARK,
        outlineWidth: 2.6,
        line: dark ? colors.argent : DARK,
        lineWidth: 2,
      }),
    ],
  }));
}

export function shieldShapes(d: CrestDoc): Shape[] {
  const [path, cy, near = 1] = SHIELD[d.shield];
  const c = COLOR[d.palette];
  const thin = d.outline > 0 ? 1.6 : 0;
  const inside: Shape[] = [paint(ALL, d.field, c)];
  const part = partitionPath(d.partition, cy, d.stripes);
  if (part) inside.push(paint(part, d.field2, c));
  if (part && thin) inside.push({ type: 'path', d: part, stroke: DARK, width: thin });
  const solid = isFur(d.ordinaryTincture) ? c.argent : c[d.ordinaryTincture];
  const w = (44 * d.ordinaryWidth) / 100;
  if (d.ordinary === 'bordure') {
    if (thin) inside.push({ type: 'path', d: path, stroke: DARK, width: w * 2 + thin * 2 });
    inside.push({ type: 'path', d: path, stroke: solid, width: w * 2 });
  } else if (d.ordinary === 'orle') {
    const k = 0.74;
    const inner = (stroke: string, width: number): Shape => ({
      type: 'group',
      x: 200 * (1 - k),
      y: 236 * (1 - k),
      scale: k,
      items: [{ type: 'path', d: path, stroke, width: width / k }],
    });
    if (thin) inside.push(inner(DARK, w * 0.55 + thin * 2));
    inside.push(inner(solid, w * 0.55));
  } else {
    const o = ordinaryPath(d, cy);
    if (o) {
      inside.push(paint(o, d.ordinaryTincture, c));
      if (thin) inside.push({ type: 'path', d: o, stroke: DARK, width: thin });
    }
  }
  for (const x of d.charges) inside.push(...chargeShapes(x, cy, near, c));
  if (d.shine)
    inside.push(
      { type: 'path', d: 'M-20 -20H200V500H-20Z', fill: '#ffffff', opacity: 0.09 },
      { type: 'path', d: path, stroke: '#ffffff', width: 16, opacity: 0.2 },
    );
  const out: Shape[] = [{ type: 'group', clip: path, items: inside }];
  if (d.outline) out.push({ type: 'path', d: path, stroke: DARK, width: d.outline, join: 'round' });
  return out;
}

/* ---------- 盾外 ---------- */

function crown(kind: CrestDoc['crown'], c: Record<Solid, string>): Shape[] {
  const line = { stroke: DARK, width: 3, join: 'round' as const };
  if (kind === 'none') return [];
  if (kind === 'mural') {
    const stone = '#b9b2a4';
    const bricks =
      'M80 -46H320M80 -22H320M120 -46V-22M168 -46V-22M232 -46V-22M280 -46V-22M100 -22V0M148 -22V0M252 -22V0M300 -22V0';
    return [
      {
        type: 'path',
        d: 'M72 0V-104H112V-84H140V-104H180V-84H220V-104H260V-84H288V-104H328V0Z',
        fill: stone,
        ...line,
      },
      { type: 'path', d: bricks, stroke: DARK, width: 1.6, opacity: 0.55 },
      { type: 'path', d: 'M186 0V-34A14 14 0 0 1 214 -34V0Z', fill: DARK },
    ];
  }
  const gems: Shape[] = [116, 158, 200, 242, 284].map((x, i) => ({
    type: 'circle',
    x,
    y: -17,
    r: 7,
    fill: [c.gules, c.azure, c.vert, c.azure, c.gules][i],
    stroke: DARK,
    width: 1.6,
  }));
  const band: Shape = {
    type: 'path',
    d: 'M80 0Q200 14 320 0L324 -34Q200 -20 76 -34Z',
    fill: c.or,
    ...line,
  };
  if (kind === 'coronet') {
    const tips = [66, 133, 200, 267, 334];
    return [
      {
        type: 'path',
        d: 'M78 -30L66 -104L106 -62L133 -116L166 -62L200 -124L234 -62L267 -116L294 -62L334 -104L322 -30Q200 -16 78 -30Z',
        fill: c.or,
        ...line,
      },
      ...tips.map(
        (x, i): Shape => ({
          type: 'circle',
          x,
          y: [-110, -122, -132, -122, -110][i] as number,
          r: 9,
          fill: c.argent,
          stroke: DARK,
          width: 2.4,
        }),
      ),
      band,
      ...gems,
    ];
  }
  return [
    {
      type: 'path',
      d: 'M84 -30C60 -150 160 -150 200 -118C240 -150 340 -150 316 -30Q200 -16 84 -30Z',
      fill: c.gules,
      ...line,
    },
    {
      type: 'path',
      d: 'M78 -32C46 -160 150 -160 200 -122C250 -160 354 -160 322 -32L304 -32C328 -132 254 -140 208 -104V-26H192V-104C146 -140 72 -132 96 -32Z',
      fill: c.or,
      ...line,
    },
    { type: 'circle', x: 200, y: -134, r: 14, fill: c.or, stroke: DARK, width: 3 },
    {
      type: 'path',
      d: 'M196 -148V-156H186V-164H196V-174H204V-164H214V-156H204V-148Z',
      fill: c.or,
      stroke: DARK,
      width: 2.4,
      join: 'round',
    },
    band,
    ...gems,
  ];
}

/** 左右各一枝桂葉 */
function laurel(c: Record<Solid, string>): Shape[] {
  const out: Shape[] = [];
  for (const m of [-1, 1]) {
    const at = (t: number): [number, number, number] => {
      /* 從底下中間往外、往上繞 */
      const a = ((90 - m * (12 + t * 118)) * Math.PI) / 180;
      return [200 + Math.cos(a) * 262, 226 + Math.sin(a) * 284, a];
    };
    let d = '';
    for (let i = 0; i <= 20; i++) {
      const [x, y] = at(i / 20);
      d += `${i ? 'L' : 'M'}${num(x)} ${num(y)}`;
    }
    out.push(
      { type: 'path', d, stroke: DARK, width: 7, cap: 'round' },
      { type: 'path', d, stroke: c.tenne, width: 3.4, cap: 'round' },
    );
    for (let i = 0; i < 13; i++) {
      const [x, y, a] = at((i + 0.6) / 13);
      const along = (a * 180) / Math.PI + (m > 0 ? -90 : 90);
      for (const side of [-1, 1])
        out.push({
          type: 'group',
          x,
          y,
          rotate: along + side * 34,
          items: [
            {
              type: 'path',
              d: 'M0 0Q20 -15 52 0Q20 15 0 0Z',
              fill: c.vert,
              stroke: DARK,
              width: 2,
              join: 'round',
            },
            { type: 'path', d: 'M6 0H40', stroke: DARK, width: 1.2, opacity: 0.6 },
          ],
        });
    }
  }
  return out;
}

/** 盾後面交叉的兩把長劍，劍尖朝上 */
function swords(c: Record<Solid, string>): Shape[] {
  const line = { stroke: DARK, width: 3, join: 'round' as const };
  const one = (angle: number): Shape => ({
    type: 'group',
    x: 200,
    y: 226,
    rotate: angle,
    items: [
      { type: 'path', d: 'M-15 214V-310L0 -346L15 -310V214Z', fill: c.argent, ...line },
      { type: 'path', d: 'M0 206V-318', stroke: DARK, width: 1.8, opacity: 0.45 },
      { type: 'path', d: 'M-9 226H9V296H-9Z', fill: c.sanguine, ...line },
      { type: 'path', d: 'M-9 244L9 254M-9 262L9 272', stroke: c.or, width: 3 },
      { type: 'path', d: 'M-66 206Q0 220 66 206V224Q0 238 -66 224Z', fill: c.or, ...line },
      { type: 'circle', x: 0, y: 308, r: 15, fill: c.or, ...line },
    ],
  });
  return [one(41), one(-41)];
}

const charWidth = (ch: string) =>
  (ch.codePointAt(0) ?? 0) > 0x2e7f ? 1 : /[A-Z]/.test(ch) ? 0.68 : ch === ' ' ? 0.3 : 0.54;

/** 飾帶：中間的帶子往下彎，兩端折到後面 */
function ribbon(d: CrestDoc, y0: number): Shape[] {
  const text = d.motto.trim();
  if (!text) return [];
  const line = { stroke: DARK, width: 3, join: 'round' as const };
  const fill = d.mottoColor;
  const [half, deep, h] = [196, 34, 54];
  /** 中間那條的上緣 */
  const y = (x: number) => y0 + deep * (1 - (x / half) ** 2);
  let top = '';
  let low = '';
  for (let i = 0; i <= 24; i++) {
    const x = -half + (half * 2 * i) / 24;
    top += `${i ? 'L' : 'M'}${num(200 + x)} ${num(y(x))}`;
    low = `L${num(200 + x)} ${num(y(x) + h)}${low}`;
  }
  const tail = (m: number): Shape[] => {
    const X = (v: number) => num(200 + m * v);
    return [
      {
        type: 'path',
        d: `M${X(150)} ${num(y0 - 4)}L${X(258)} ${num(y0 - 34)}L${X(238)} ${num(y0 - 4)}L${X(262)} ${num(y0 + 22)}L${X(150)} ${num(y0 + 50)}Z`,
        fill,
        ...line,
      },
      {
        type: 'path',
        d: `M${X(150)} ${num(y0 - 4)}L${X(258)} ${num(y0 - 34)}L${X(238)} ${num(y0 - 4)}L${X(262)} ${num(y0 + 22)}L${X(150)} ${num(y0 + 50)}Z`,
        fill: '#000000',
        opacity: 0.16,
      },
      {
        type: 'path',
        d: `M${X(half)} ${num(y0 + h)}L${X(150)} ${num(y0 + 50)}L${X(152)} ${num(y(152) + h)}Z`,
        fill: DARK,
      },
    ];
  };
  const out: Shape[] = [
    ...tail(-1),
    ...tail(1),
    { type: 'path', d: `${top}${low}Z`, fill, ...line },
  ];
  const chars = [...text];
  const raw = chars.reduce((n, ch) => n + charWidth(ch), 0);
  const size = Math.min(34, (half * 2 - 44) / (raw + Math.max(0, chars.length - 1) * 0.08));
  const gap =
    chars.length > 1 ? Math.min(size * 0.5, (half * 2 - 44 - raw * size) / (chars.length - 1)) : 0;
  let at = -(raw * size + gap * (chars.length - 1)) / 2;
  for (const ch of chars) {
    const w = charWidth(ch) * size;
    const x = at + w / 2;
    at += w + gap;
    out.push({
      type: 'text',
      text: ch,
      x: 200 + x,
      y: y(x) + h / 2 + 1,
      size,
      weight: d.mottoFont.weight,
      family: fontFamilyCss(d.mottoFont.family),
      anchor: 'middle',
      fill: DARK,
      rotate: (Math.atan((-2 * deep * x) / half ** 2) * 180) / Math.PI,
    });
  }
  return out;
}

export function crestPicture(d: CrestDoc): Picture {
  const c = COLOR[d.palette];
  const top = Math.max(
    { none: 0, coronet: 150, imperial: 184, mural: 116 }[d.crown],
    d.side === 'swords' ? 46 : 0,
  );
  const motto = !!d.motto.trim();
  const wide = Math.max({ none: 8, laurel: 122, swords: 48 }[d.side], motto ? 72 : 8);
  const under = motto ? 118 : d.side === 'laurel' ? 60 : d.side === 'swords' ? 20 : 8;
  const M = 20;
  const items: Shape[] = [];
  if (d.side === 'laurel') items.push(...laurel(c));
  if (d.side === 'swords') items.push(...swords(c));
  items.push(...shieldShapes(d));
  if (d.crown !== 'none')
    items.push({
      type: 'group',
      y: d.shield === 'oval' || d.shield === 'kite' || d.shield === 'lozenge' ? 16 : 6,
      items: crown(d.crown, c),
    });
  items.push(...ribbon(d, 478));
  return {
    width: 400 + (wide + M) * 2,
    height: 480 + top + under + M * 2,
    items: [{ type: 'group', x: wide + M, y: top + M, items }],
  };
}
