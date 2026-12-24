/**
 * 衣服的打版（規格 3.2）：領子、袖子、上衣、裙子、褲子、外套，都是「身體的寬度＋鬆份」算出來的。
 * 款式表（`tops.ts`、`bottoms.ts`、`outers.ts`…）只寫參數，特別的細節才另外畫。純資料。
 */
import { num, type Shape } from '@/core/vector';
import { circle, type Pt, path, rect } from '@/core/vector/kit';
import {
  armOf,
  band,
  bodyAt,
  cloth,
  type Depth,
  dark,
  fabric,
  fillOnly,
  fold,
  half,
  INK,
  joint,
  LINE,
  type Limb,
  legOf,
  legT,
  light,
  oval,
  type Pen,
  pair,
  panel,
  poly,
  ribbon,
  type Side,
  seam,
  seamColor,
  slope,
  torso,
  Y,
} from './body';
import { sideShoe, sideSock } from './side/feet';

const p2 = (x: number, y: number) => `${num(x)} ${num(y)}`;

/* ---------- 領子 ---------- */

export type Neck =
  | 'crew'
  | 'scoop'
  | 'v'
  | 'deepv'
  | 'square'
  | 'heart'
  | 'strap'
  | 'strapless'
  | 'off'
  | 'halter'
  | 'turtle'
  | 'mock'
  | 'shirt'
  | 'wing'
  | 'camp'
  | 'polo'
  | 'round'
  | 'sailor'
  | 'mandarin'
  | 'frill'
  | 'jabot'
  | 'bow'
  | 'cross'
  | 'roman'
  | 'hood'
  | 'wide';
interface NeckShape {
  x: number;
  dip: number;
  curve?: 'round' | 'v' | 'square' | 'heart' | 'flat';
}
const NECKS: Partial<Record<Neck, NeckShape>> = {
  crew: { x: 9, dip: 20 },
  scoop: { x: 20, dip: 46 },
  v: { x: 10, dip: 62, curve: 'v' },
  deepv: { x: 12, dip: 88, curve: 'v' },
  square: { x: 26, dip: 46, curve: 'square' },
  heart: { x: 26, dip: 54, curve: 'heart' },
  halter: { x: 6, dip: 14 },
  camp: { x: 9, dip: 52, curve: 'v' },
  polo: { x: 7, dip: 22, curve: 'v' },
  sailor: { x: 12, dip: 66, curve: 'v' },
  cross: { x: 9, dip: 66, curve: 'v' },
  wide: { x: 34, dip: 18, curve: 'flat' },
  hood: { x: 12, dip: 24 },
};
export const neckOf = (k: Pen, n: Neck): NeckShape => {
  const v = NECKS[n] ?? { x: 5, dip: 12 };
  return k.rear ? { x: k.f.neck + v.x, dip: n === 'wide' ? 10 : 5 } : { ...v, x: k.f.neck + v.x };
};
const low = (n: Neck) => n === 'strap' || n === 'strapless' || n === 'off';

/** 領子（畫在衣服上面） */
export function collar(k: Pen, n: Neck, c = k.c, c2 = k.c2): Shape[] {
  const { f, rear } = k;
  const w = f.neck;
  const tube = (top: number, fill: string, bottom = 180): Shape =>
    cloth(
      `M${p2(-w - 3, top)}Q0 ${top + 7} ${p2(w + 3, top)}L${p2(w + 8, bottom)}Q0 ${bottom + 14} ${p2(-w - 8, bottom)}Z`,
      fill,
    );
  const flaps = (deep: number, wide: number, fill: string, top = 160): Shape[] =>
    rear
      ? [
          cloth(
            `M${p2(-w - 5, top + 2)}Q0 ${top - 5} ${p2(w + 5, top + 2)}L${p2(w + 15, 184)}Q0 195 ${p2(-w - 15, 184)}Z`,
            fill,
          ),
        ]
      : [
          cloth(
            `M${p2(-w - 2, top)}Q0 ${top + 9} ${p2(w + 2, top)}L${p2(w, 182)}Q0 194 ${p2(-w, 182)}Z`,
            dark(fill, 0.14),
          ),
          ...pair([
            cloth(
              `M${p2(w + 3, top - 1)}L${p2(w + 13, 181)}L${p2(wide, 176 + deep)}L${p2(1, 187)}Q${p2(w * 0.7, 180)} ${p2(w + 3, top - 1)}Z`,
              fill,
            ),
          ]),
        ];
  switch (n) {
    case 'crew':
    case 'scoop': {
      const s = neckOf(k, n);
      const y = slope(f, s.x);
      const line = (d: number, x: number) =>
        `M${p2(-x, y - 1)}C${p2(-x * 0.95, y + s.dip + d)} ${p2(x * 0.95, y + s.dip + d)} ${p2(x, y - 1)}`;
      return [fold(line(7, s.x + 6), c, 0.6)];
    }
    case 'turtle':
      return [tube(143, c, 178), fold(`M${p2(-w - 5, 161)}Q0 169 ${p2(w + 5, 161)}`, c, 0.6)];
    case 'mock':
      return [tube(156, c, 178)];
    case 'shirt':
      return flaps(30, w + 6, c);
    case 'polo':
      return flaps(24, w + 10, c2, 164);
    case 'wing':
      return rear
        ? [tube(158, c)]
        : [
            tube(156, c),
            ...pair([
              cloth(`M${p2(3, 164)}L${p2(w + 2, 158)}L${p2(w * 0.75, 178)}Z`, light(c, 0.2)),
            ]),
          ];
    case 'camp':
      return rear
        ? flaps(20, w, c)
        : pair([
            cloth(
              `M${p2(w + 4, 166)}L${p2(w + 22, 182)}L${p2(w + 20, 206)}L${p2(0, 228)}Q${p2(w * 0.75, 196)} ${p2(w + 4, 166)}Z`,
              c,
            ),
          ]);
    case 'round':
      return rear
        ? [
            cloth(
              `M${p2(-w - 6, 166)}Q0 158 ${p2(w + 6, 166)}C${p2(w + 34, 178)} ${p2(w + 26, 206)} ${p2(2, 206)}L-2 206C${p2(-w - 26, 206)} ${p2(-w - 34, 178)} ${p2(-w - 6, 166)}Z`,
              c2,
            ),
            fold('M0 163V206', c2, 0.6),
          ]
        : pair([
            cloth(
              `M${p2(w + 3, 164)}C${p2(w + 32, 176)} ${p2(w + 30, 212)} ${p2(w * 0.8, 214)}C${p2(4, 214)} 0 200 0 188Q${p2(w * 0.8, 184)} ${p2(w + 3, 164)}Z`,
              c2,
            ),
          ]);
    case 'sailor':
      return rear
        ? [
            cloth(
              `M${p2(-w - 8, 166)}Q0 158 ${p2(w + 8, 166)}L${p2(f.shoulder * 0.66, 190)}L${p2(f.shoulder * 0.62, 268)}Q0 278 ${p2(-f.shoulder * 0.62, 268)}L${p2(-f.shoulder * 0.66, 190)}Z`,
              c2,
            ),
            ...[0, 7].map((d) =>
              seam(
                `M${p2(-f.shoulder * 0.66 + 9 + d, 194)}L${p2(-f.shoulder * 0.62 + 9 + d, 258 - d)}Q0 ${268 - d} ${p2(f.shoulder * 0.62 - 9 - d, 258 - d)}L${p2(f.shoulder * 0.66 - 9 - d, 194)}`,
                '#ffffff',
                2,
              ),
            ),
          ]
        : pair([
            cloth(
              `M${p2(w + 4, 166)}Q${p2(w + 30, 174)} ${p2(f.shoulder * 0.7, 190)}C${p2(f.shoulder * 0.62, 218)} ${p2(26, 236)} ${p2(0, 250)}L0 240Q${p2(w * 0.9, 204)} ${p2(w + 4, 166)}Z`,
              c2,
            ),
            seam(
              `M${p2(f.shoulder * 0.7 - 9, 194)}C${p2(f.shoulder * 0.55, 214)} ${p2(26, 228)} ${p2(5, 240)}`,
              '#ffffff',
              2,
            ),
          ]);
    case 'mandarin':
      return [
        tube(154, c, 180),
        ...(rear ? [] : [fold('M0 161V188', c, 0.9)]),
        seam(`M${p2(-w - 3, 154)}Q0 161 ${p2(w + 3, 154)}`, c2, 3),
      ];
    case 'frill': {
      let d = `M${p2(-w - 6, 154)}`;
      for (let i = 0; i < 7; i++)
        d += `q${num((w + 6) / 7)} ${i % 2 ? 6 : -7} ${num(((w + 6) * 2) / 7)} 0`;
      return [cloth(`${d}L${p2(w + 7, 180)}Q0 194 ${p2(-w - 7, 180)}Z`, c2)];
    }
    case 'jabot':
      return rear
        ? [tube(156, c2)]
        : [
            cloth(
              'M0 184L-20 206L-13 212L-26 236L-14 240L-22 268L0 258L22 268L14 240L26 236L13 212L20 206Z',
              c2,
            ),
            fold('M0 190V254M-8 212L-13 238M8 212L13 238', c2, 0.5),
            tube(156, c2),
          ];
    case 'bow':
      return rear
        ? [tube(158, c2)]
        : [
            tube(158, c2),
            ...pair([
              cloth('M4 186C18 170 40 172 42 188C43 202 20 206 4 192Z', c2),
              cloth('M2 192L22 252L6 262L-2 196Z', c2),
            ]),
            cloth(oval(0, 189, 7, 8), dark(c2, 0.1)),
          ];
    case 'roman':
      return [
        tube(156, c, 180),
        ...(rear ? [] : [cloth('M-11 162Q0 166 11 162L11 181Q0 185 -11 181Z', '#ffffff')]),
      ];
    case 'cross': {
      if (rear)
        return [
          cloth(
            `M${p2(-w - 8, 172)}Q0 158 ${p2(w + 8, 172)}L${p2(w + 12, 184)}Q0 178 ${p2(-w - 12, 184)}Z`,
            c2,
          ),
        ];
      /* 左襟（自己的左邊）在上 */
      return [
        cloth(`M${p2(-w - 5, 168)}L${p2(-w - 15, 178)}L${p2(8, 252)}L${p2(14, 236)}Z`, c2),
        cloth(
          `M${p2(w + 5, 168)}L${p2(w + 15, 178)}L${p2(-half(f, 330) * 0.7, 330)}L${p2(-half(f, 316) * 0.78, 312)}Z`,
          c2,
        ),
      ];
    }
    case 'hood':
      return rear
        ? [
            cloth(
              `M${p2(-w - 22, 176)}C${p2(-w - 30, 150)} ${p2(w + 30, 150)} ${p2(w + 22, 176)}C${p2(w + 34, 214)} ${p2(26, 262)} 0 264C-26 262 ${p2(-w - 34, 214)} ${p2(-w - 22, 176)}Z`,
              c,
            ),
            fold('M0 172V256', c, 0.6),
          ]
        : [
            ...pair([
              cloth(
                `M${p2(w + 1, 150)}C${p2(w + 24, 148)} ${p2(w + 34, 172)} ${p2(w + 22, 196)}C${p2(w + 6, 210)} ${p2(10, 210)} ${p2(0, 206)}Q${p2(w - 1, 190)} ${p2(w + 1, 150)}Z`,
                c,
              ),
              seam('M9 206V250', c2, 3),
            ]),
          ];
    default:
      return [];
  }
}

/* ---------- 袖子 ---------- */

export interface Sleeve {
  /** 到手臂的哪裡（0＝沒有、1＝手腕） */
  to: number;
  ease?: number;
  /** 袖口的鬆份（不寫＝同 ease） */
  end?: number;
  kind?: 'set' | 'puff' | 'bell' | 'kimono' | 'cap' | 'bishop';
  cuff?: 'band' | 'button' | 'rib' | 'lace' | 'roll' | 'fur';
  /** 袖子另一種顏色（棒球外套） */
  contrast?: boolean;
}
export function sleeves(k: Pen, s: Sleeve): Shape[] {
  if (s.to <= 0) return [];
  const { f } = k;
  const a = armOf(f);
  const ease = s.ease ?? 6;
  const end = s.end ?? ease;
  const pen = s.contrast ? { ...k, c: k.c2, c2: k.c, pattern: 'plain' as const } : k;
  const c = pen.c;
  if (s.kind === 'kimono') {
    const [x0, y0] = a.at(0);
    const [x1, y1] = a.at(0.96);
    const w0 = a.skin(0) + ease;
    const deep = 60 + end * 2.4;
    const d = `M${p2(x0 - w0 * 0.6, y0 - w0 * 0.55)}Q${p2(x0 + w0 * 0.9, y0 - w0)} ${p2(x0 + w0 + 6, y0 + 20)}L${p2(x1 + 21, y1 - 4)}Q${p2(x1 + 26, y1 + deep * 0.5)} ${p2(x1 + 16, y1 + deep)}Q${p2(x1 - 26, y1 + deep + 12)} ${p2(x1 - 48, y1 + deep - 4)}L${p2(x0 - 6, y0 + 96)}Z`;
    return pair([
      ...fabric(pen, d),
      fold(`M${p2(x1 + 3, y1 + 10)}Q${p2(x1 - 6, y1 + deep * 0.6)} ${p2(x1 - 14, y1 + deep)}`, c),
      seam(
        `M${p2(x1 + 20, y1)}Q${p2(x1 + 24, y1 + deep * 0.5)} ${p2(x1 + 15, y1 + deep - 2)}`,
        k.c2,
        5,
      ),
    ]);
  }
  const w = (t: number): number => {
    const u = t / s.to;
    const base = a.skin(t);
    if (s.kind === 'puff')
      return base + 3 + ease * Math.sin(Math.min(1, u * 0.86 + 0.1) * Math.PI) ** 0.7;
    if (s.kind === 'bishop') return base + 5 + ease * Math.sin(u ** 1.6 * Math.PI * 0.92) ** 1.1;
    if (s.kind === 'bell') return base + ease + end * u ** 3.2;
    /* 肩頭不要鼓起來，往下才放寬 */
    return base + (ease + (end - ease) * u) * Math.min(1, 0.25 + t * 5);
  };
  const cap = s.kind !== 'cap';
  const body = ribbon(a, s.kind === 'cap' ? 0.02 : 0, s.to, w, cap);
  const [mx, my] = a.at(s.to * 0.62);
  const r = w(s.to * 0.62);
  const out: Shape[] = [...fabric(pen, body)];
  if (s.to > 0.62 && s.kind !== 'puff') {
    const [ex, ey] = a.at(0.52);
    const h = w(0.52);
    out.push(
      fold(
        `M${p2(ex - h * 0.9, ey - 6)}Q${p2(ex, ey + 3)} ${p2(ex + h * 0.3, ey - 3)}M${p2(ex - h * 0.85, ey + 8)}Q${p2(ex - 2, ey + 13)} ${p2(ex + 2, ey + 9)}`,
        c,
      ),
    );
  } else if (s.to > 0.2 && s.kind !== 'puff')
    out.push(fold(`M${p2(mx - r * 0.85, my)}Q${p2(mx - r * 0.2, my + 6)} ${p2(mx, my + 2)}`, c));
  if (s.kind === 'puff' || s.kind === 'bishop') {
    const [x1, y1] = a.at(s.to);
    const h = w(s.to);
    out.push(
      fold(
        `M${p2(x1 - h * 0.6, y1 - 5)}l-4 -20M${p2(x1, y1 - 5)}l-1 -26M${p2(x1 + h * 0.6, y1 - 6)}l5 -19`,
        c,
      ),
    );
    if (s.kind === 'puff') out.push(cloth(band(a, s.to, a.skin(s.to) + 5, 10), k.c2));
  }
  if (s.kind === 'cap') return pair(out);
  const at = s.to - 0.025;
  const cw = w(s.to);
  switch (s.cuff) {
    case 'band':
      out.push(cloth(band(a, at, cw + 2, 15), k.c2));
      break;
    case 'button': {
      out.push(cloth(band(a, s.to - 0.045, cw + 1.5, 25), c));
      const [x, y] = a.at(s.to - 0.045);
      out.push(
        circle(x + cw * 0.5, y, 2.4, {
          fill: k.c2 === c ? light(c, 0.6) : k.c2,
          stroke: INK,
          width: 1,
        }),
      );
      break;
    }
    case 'rib': {
      const g = ribbon(a, s.to - 0.075, s.to, () => cw - Math.min(4, end * 0.4));
      const q = s.contrast ? k.c : k.c2;
      out.push(cloth(g, q));
      for (const u of [-0.5, 0, 0.5]) {
        const [x0, y0] = a.at(s.to - 0.07);
        const [x1, y1] = a.at(s.to - 0.008);
        out.push(fold(`M${p2(x0 + u * cw, y0)}L${p2(x1 + u * cw, y1)}`, q, 0.5, 1.6));
      }
      break;
    }
    case 'lace': {
      const [x, y] = a.at(s.to);
      const h = cw + 5;
      let d = `M${p2(x - h, y - 7)}L${p2(x + h, y - 9)}L${p2(x + h + 3, y + 9)}`;
      for (let i = 0; i < 4; i++) d += `q${num(-h / 4)} 11 ${num((-h - 3) / 2)} 0`;
      out.push(cloth(`${d}Z`, k.c2));
      break;
    }
    case 'roll':
      out.push(
        cloth(band(a, at, cw + 3.5, 19), light(c, 0.12)),
        fold(band(a, at, cw + 1, 3), c, 0.3, 1.4),
      );
      break;
    case 'fur':
      out.push(...fur(a.at(s.to - 0.03), cw + 6, 13, k.c2));
      break;
    default:
      if (s.to > 0.15) {
        const g = s.to - 0.035;
        const [x, y] = a.at(g);
        out.push(fold(`M${p2(x - w(g), y + 1)}L${p2(x + w(g), y - 2)}`, c, 0.5, 1.6));
      }
  }
  return pair(out);
}
/** 一團毛邊（橢圓的一圈小弧） */
export function fur([x, y]: Pt, a: number, b: number, c: string): Shape[] {
  const n = Math.max(7, Math.round((a + b) / 4.2));
  let d = '';
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const u = ((i + 1) / n) * Math.PI * 2;
    const m = (t + u) / 2;
    if (!i) d += `M${p2(x + Math.cos(t) * a, y + Math.sin(t) * b)}`;
    d += `Q${p2(x + Math.cos(m) * (a + 7), y + Math.sin(m) * (b + 7))} ${p2(x + Math.cos(u) * a, y + Math.sin(u) * b)}`;
  }
  return [cloth(`${d}Z`, c)];
}

/* ---------- 上衣 ---------- */

export type Close = 'button' | 'zip' | 'double' | 'frog' | 'lace' | 'slant' | 'henley' | 'half';
export interface TopSpec {
  neck: Neck;
  sleeve: Sleeve;
  hem: number;
  ease?: number;
  fit?: number;
  flare?: number;
  /** 塞進裙子、褲子裡 */
  tuck?: boolean;
  close?: Close;
  /** 下襬的羅紋、荷葉 */
  hemline?: 'rib' | 'frill' | 'curve';
  /** 另外畫的：`k` 是畫筆，`s` 是側邊 */
  extra?: (k: Pen, s: Side) => Shape[];
  /** 領子用什麼顏色（預設同衣服） */
  collar?: 'main' | 'sub';
}
export const sideOf = (k: Pen, t: TopSpec): Side => ({
  neckX: neckOf(k, t.neck).x,
  ease: t.ease ?? 5,
  bottom: t.hem,
  flare: t.flare,
  fit: t.fit,
  cut: t.sleeve.to <= 0 && !low(t.neck) ? (t.neck === 'halter' ? 34 : 15) : 0,
});
/** 平口以下的上半身（細肩帶、平口、露肩） */
function lowTop(k: Pen, s: Side, n: Neck): Shape[] {
  const { f, rear } = k;
  const y0 = n === 'off' ? 222 : 228;
  const pts: Pt[] = [];
  for (let y = y0; y < s.bottom; y += 14) pts.push([bodyAt(f, Math.max(y, 230), s), y]);
  pts.push([bodyAt(f, s.bottom, s), s.bottom]);
  const [x] = pts[0]!;
  const top =
    n === 'strapless' && !rear
      ? `C${p2(-x * 0.7, y0 - 20)} ${p2(-x * 0.2, y0 - 12)} ${p2(0, y0 + 10)}C${p2(x * 0.2, y0 - 12)} ${p2(x * 0.7, y0 - 20)} ${p2(x, y0)}`
      : rear
        ? `L${p2(x, y0)}`
        : `Q${p2(-x * 0.5, y0 - 10)} ${p2(0, y0 + 7)}Q${p2(x * 0.5, y0 - 10)} ${p2(x, y0)}`;
  const b = pts.at(-1)!;
  const left = pts.map(([a, y]) => [-a, y] as Pt).reverse();
  const d = `M${p2(-x, y0)}${top}L${poly(pts.slice(1))}Q${p2(0, b[1] + 14)} ${p2(-b[0], b[1])}L${poly(left.slice(1))}Z`;
  const strap = f.chest * 0.56;
  return [
    ...(n === 'strap'
      ? pair([
          seam(`M${p2(strap, y0 + 1)}L${p2(f.neck + 15, slope(f, f.neck + 15) - 1)}`, INK, 6.5),
          seam(`M${p2(strap, y0 + 2)}L${p2(f.neck + 15, slope(f, f.neck + 15))}`, k.c, 3),
        ])
      : []),
    ...fabric(k, d),
  ];
}
function offBand(k: Pen): Shape[] {
  const { f } = k;
  const x = f.shoulder + 9;
  let d = `M${p2(-x + 6, 206)}Q0 238 ${p2(x - 6, 206)}L${p2(x, 244)}`;
  const n = 9;
  for (let i = 0; i < n; i++)
    d += `q${num(-x / n)} ${num(15 - Math.abs(i - 4))} ${num((-2 * x) / n)} ${num((i < 4 ? 1 : i > 4 ? -1 : 0) * 4.5)}`;
  return [
    cloth(`${d}Z`, k.c2),
    fold('M-50 232l-4 24M-24 238l-2 22M0 240v22M24 238l2 22M50 232l4 24', k.c2),
  ];
}
export const button = (x: number, y: number, c: string, r = 2.8): Shape =>
  circle(x, y, r, { fill: c, stroke: INK, width: 1.1 });
const buttonsColor = (k: Pen) => (k.c2 === k.c ? light(k.c, 0.55) : k.c2);
/** 前面怎麼開 */
export function closing(k: Pen, kind: Close, y0: number, y1: number): Shape[] {
  if (k.rear) return [];
  const { c, c2 } = k;
  const col = buttonsColor(k);
  const out: Shape[] = [];
  const n = Math.max(2, Math.round((y1 - y0) / 34));
  const each = (draw: (y: number) => Shape[]) => {
    for (let i = 0; i < n; i++)
      out.push(...draw(y0 + 12 + ((y1 - y0 - 20) * i) / Math.max(1, n - 1)));
  };
  switch (kind) {
    case 'button':
      out.push(fold(`M-7 ${y0}V${y1}M7 ${y0}V${y1}`, c, 0.35, 1.5));
      each((y) => [button(0, y, col)]);
      break;
    case 'zip':
      out.push(
        seam(`M0 ${y0}V${y1}`, INK, 5),
        path(`M0 ${y0}V${y1}`, { stroke: '#c9ccd2', width: 2.6, dash: [3, 2] }),
        rect(-2.5, y0 + 8, 5, 12, { fill: '#c9ccd2', stroke: INK, width: 1 }),
      );
      break;
    case 'double':
      out.push(fold(`M-21 ${y0}V${y1}`, c, 0.6));
      each((y) => [button(-11, y, col, 3.6), button(13, y, col, 3.6)]);
      break;
    case 'frog':
      out.push(fold(`M0 ${y0}V${y1}`, c, 0.7));
      each((y) => [
        seam(`M-15 ${num(y)}H15`, c2, 3.4),
        circle(0, y, 3.4, { fill: c2, stroke: INK, width: 1 }),
      ]);
      break;
    case 'slant':
      /* 斜襟：從領口斜到右腋下再往下 */
      out.push(
        seam(`M0 187Q18 218 ${num(k.f.chest * 0.92)} 236V${num(Math.min(y1, 330))}`, c2, 3.4),
        ...[
          [6, 200],
          [k.f.chest * 0.5, 226],
          [k.f.chest * 0.92, 246],
          [k.f.chest * 0.9, 290],
        ].map(([x, y]) => circle(x!, y!, 3.2, { fill: c2, stroke: INK, width: 1 })),
      );
      break;
    case 'lace':
      for (let y = y0 + 4; y < y1 - 12; y += 17)
        out.push(seam(`M-10 ${num(y)}L10 ${num(y + 13)}M10 ${num(y)}L-10 ${num(y + 13)}`, c2, 2.6));
      out.push(fold(`M-12 ${y0}V${y1}M12 ${y0}V${y1}`, c, 0.7));
      break;
    case 'henley':
    case 'half':
      if (kind === 'half') out.push(...closing(k, 'zip', y0, y0 + 62));
      else {
        out.push(fold(`M-6 ${y0}V${y0 + 52}H6V${y0}`, c, 0.6, 1.6));
        for (const y of [8, 25, 42]) out.push(button(0, y0 + y, col));
      }
  }
  return out;
}
export function drawTop(k: Pen, t: TopSpec): { arms: Shape[]; items: Shape[] } {
  const { f, rear } = k;
  const s = sideOf(k, t);
  const neck = neckOf(k, t.neck);
  const items: Shape[] = low(t.neck)
    ? lowTop(k, s, t.neck)
    : fabric(k, torso(f, s, neck, t.hemline === 'curve' ? 20 : 8));
  const b = bodyAt(f, t.hem, s);
  const w = bodyAt(f, Y.waist, s);
  /* 布的皺褶：腰側、腋下 */
  items.push(
    fold(
      `M${p2(w - 2, 338)}Q${p2(w - 15, 342)} ${p2(w - 22, 334)}M${p2(-w + 2, 330)}Q${p2(-w + 14, 336)} ${p2(-w + 20, 328)}M${p2(f.chest - 1, 246)}Q${p2(f.chest - 13, 258)} ${p2(f.chest - 16, 270)}M${p2(-f.chest + 1, 246)}Q${p2(-f.chest + 13, 258)} ${p2(-f.chest + 16, 270)}`,
      k.c,
      0.34,
    ),
  );
  if (t.hemline === 'rib')
    items.push(
      cloth(
        `M${p2(-b - 1, t.hem - 13)}Q0 ${t.hem} ${p2(b + 1, t.hem - 13)}L${p2(b - 2, t.hem + 5)}Q0 ${t.hem + 18} ${p2(-b + 2, t.hem + 5)}Z`,
        t.sleeve.contrast ? k.c : k.c2,
      ),
    );
  else if (t.hemline === 'frill') {
    const n = 8;
    let d = `M${p2(-b, t.hem - 8)}Q0 ${t.hem + 6} ${p2(b, t.hem - 8)}L${p2(b + 9, t.hem + 13)}`;
    for (let i = 0; i < n; i++) d += `q${num(-(b + 9) / n)} 12 ${num((-2 * (b + 9)) / n)} 0`;
    items.push(cloth(`${d}Z`, k.c2));
  } else if (!t.tuck) {
    const y = t.hem - 7;
    const x = bodyAt(f, y, s);
    items.push(
      fold(`M${p2(-x, y)}Q0 ${y + (t.hemline === 'curve' ? 38 : 14)} ${p2(x, y)}`, k.c, 0.45, 1.6),
    );
  }
  if (t.close)
    items.push(...closing(k, t.close, rear ? 180 : slope(f, neck.x) + neck.dip, t.hem + 4));
  items.push(...(t.extra?.(k, s) ?? []));
  items.push(...collar(k, t.neck, t.collar === 'sub' ? k.c2 : k.c));
  if (t.neck === 'off') items.push(...offBand(k));
  return { arms: sleeves(k, t.sleeve), items };
}

/* ---------- 裙子 ---------- */

export interface SkirtSpec {
  kind:
    | 'pleat'
    | 'flare'
    | 'pencil'
    | 'tier'
    | 'gather'
    | 'tulle'
    | 'wrap'
    | 'box'
    | 'mamian'
    | 'petal';
  /** 下襬的高度、下襬的半寬（1＝和臀同寬） */
  to: number;
  wide: number;
  from?: number;
  /** 腰頭的高度，0＝沒有 */
  band?: number;
  slit?: boolean;
  extra?: (k: Pen, x: (y: number) => number) => Shape[];
}
export const skirtX = (k: Pen, s: SkirtSpec): ((y: number) => number) => {
  const y0 = s.from ?? 344;
  const { f } = k;
  const w = f.hip * s.wide;
  const a = half(f, y0) + 5;
  return (y) => {
    const t = Math.max(0, Math.min(1, (y - y0) / (s.to - y0)));
    const flare =
      s.kind === 'pencil'
        ? a + (w - a) * t
        : a + (w - a) * (t ** 0.82 * 0.55 + Math.sin((t * Math.PI) / 2) * 0.45);
    return Math.max(flare, half(f, Math.min(y, Y.crotch)) + (s.kind === 'pencil' ? 4 : 6));
  };
};
export function drawSkirt(k: Pen, s: SkirtSpec): Shape[] {
  const y0 = s.from ?? 344;
  const x = skirtX(k, s);
  const { c, c2 } = k;
  const out: Shape[] = [];
  const outline = (top: number, to: number, grow = 0): Pt[] => {
    const pts: Pt[] = [];
    const n = Math.max(3, Math.ceil((to - top) / 16));
    for (let i = 0; i <= n; i++) {
      const y = top + ((to - top) * i) / n;
      pts.push([x(y) + grow * (i / n), y]);
    }
    return pts;
  };
  const shape = (top: number, to: number, hem: (w: number) => string, grow = 0): string => {
    const r = outline(top, to, grow);
    const left = r.map(([a, y]) => [-a, y] as Pt).reverse();
    return `M${p2(-r[0]![0], top)}Q0 ${top + 9} ${p2(r[0]![0], top)}L${poly(r.slice(1))}${hem(r.at(-1)![0])}L${poly(left.slice(1))}Z`;
  };
  const arc = (w: number): string =>
    `Q${p2(0, s.to + Math.min(30, w * 0.17) * 2 - (s.kind === 'pencil' ? 14 : 0))} ${p2(-w, s.to)}`;
  const sag = (u: number, w: number) => (1 - u * u) * Math.min(30, w * 0.17);
  const wave = (n: number, deep: number) => (w: number) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = 1 - (2 * i) / n;
      const b = 1 - (2 * (i + 1)) / n;
      const m = (a + b) / 2;
      d += `Q${p2(m * w * 1.02, s.to + sag(m, w) + (i % 2 ? -deep * 0.4 : deep * 1.7))} ${p2(b * w, s.to + sag(b, w))}`;
    }
    return d;
  };
  const drape = (us: readonly number[], from = 0.12, o = 0.42): Shape => {
    let d = '';
    const w0 = x(y0);
    const w1 = x(s.to);
    for (const u of us) {
      const a = y0 + (s.to - y0) * from;
      d += `M${p2(u * (w0 + (x(a) - w0) * 0.7), a)}Q${p2(u * x((a + s.to) / 2) * 0.96, (a + s.to) / 2)} ${p2(u * w1, s.to + sag(u, w1) - 4)}`;
    }
    return fold(d, c, o);
  };
  const w1 = x(s.to);
  switch (s.kind) {
    case 'pleat':
    case 'box': {
      const n = s.kind === 'box' ? 7 : 13;
      const zig = (w: number) => {
        let d = '';
        for (let i = 0; i < n; i++) {
          const b = 1 - (2 * (i + 1)) / n;
          const m = b + 0.35 / n;
          d += `L${p2(m * w, s.to + sag(m, w) + 5)}L${p2(b * w, s.to + sag(b, w) - 1)}`;
        }
        return d;
      };
      out.push(...fabric(k, shape(y0, s.to, zig)));
      const us = Array.from({ length: n - 1 }, (_, i) => 1 - (2 * (i + 1)) / n);
      let shadow = '';
      for (const u of us)
        shadow += `M${p2(u * x(y0), y0 + 14)}L${p2(u * w1, s.to + sag(u, w1))}L${p2((u + 0.5 / n) * w1, s.to + sag(u, w1) + 4)}Z`;
      out.push(fillOnly(shadow, dark(c, 0.55), 0.28), drape(us, 0.04, 0.6));
      break;
    }
    case 'flare':
      out.push(...fabric(k, shape(y0, s.to, wave(6, 5))), drape([-0.68, -0.34, 0.02, 0.36, 0.7]));
      break;
    case 'gather':
      out.push(
        ...fabric(k, shape(y0, s.to, wave(10, 6))),
        drape([-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8], 0.02),
      );
      break;
    case 'pencil':
      out.push(...fabric(k, shape(y0, s.to, arc)));
      if (s.slit)
        out.push(
          k.rear
            ? fold(`M0 ${s.to - 70}V${s.to + 6}`, c, 0.9)
            : cloth(
                `M${p2(w1 * 0.42, s.to + 9)}L${p2(w1 * 0.55, s.to - 110)}L${p2(w1 * 0.68, s.to + 7)}Z`,
                dark(c, 0.5),
              ),
        );
      break;
    case 'wrap':
      out.push(...fabric(k, shape(y0, s.to, wave(5, 5))));
      if (!k.rear)
        out.push(
          fold(
            `M${p2(-x(y0) * 0.6, y0 + 6)}Q${p2(-w1 * 0.1, (y0 + s.to) / 2)} ${p2(w1 * 0.25, s.to + 14)}`,
            c,
            0.9,
            2.6,
          ),
          drape([-0.6, -0.2, 0.62]),
        );
      else out.push(drape([-0.5, 0, 0.5]));
      break;
    case 'tier': {
      const n = 3;
      for (let i = n; i >= 1; i--) {
        const to = y0 + ((s.to - y0) * i) / n;
        const w = x(to) + 5;
        let hem = '';
        const m = 7 + i * 2;
        for (let j = 0; j < m; j++) hem += `q${num(-w / m)} 13 ${num((-2 * w) / m)} 0`;
        const r = outline(y0, to, 5);
        const left = r.map(([a, y]) => [-a, y] as Pt).reverse();
        const d = `M${p2(-r[0]![0], y0)}H${num(r[0]![0])}L${poly(r.slice(1))}${hem}L${poly(left.slice(1))}Z`;
        out.push(...(i % 2 ? fabric(k, d) : [cloth(d, c2)]));
        let g = '';
        for (let j = 1; j < m; j++)
          g += `M${num(-w + (2 * w * j) / m)} ${num(to - 1)}l${num(((m / 2 - j) / m) * 8)} -22`;
        out.push(fold(g, c, 0.34));
      }
      break;
    }
    case 'tulle': {
      for (const [grow, o] of [
        [16, 0.55],
        [7, 0.75],
      ] as const)
        out.push({
          type: 'group',
          opacity: o,
          items: [cloth(shape(y0, s.to + grow * 0.3, wave(12, 7), grow), light(c, grow / 40))],
        });
      out.push({
        type: 'group',
        opacity: 0.85,
        items: [cloth(shape(y0, s.to - 20, wave(9, 6), -6), c)],
      });
      out.push(drape([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75], 0.02, 0.3));
      break;
    }
    case 'mamian': {
      out.push(...fabric(k, shape(y0, s.to, arc)));
      const m = 0.4;
      const y1 = s.to + sag(m, w1);
      const panelD = `M${p2(-m * x(y0) * 1.25, y0)}L${p2(m * x(y0) * 1.25, y0)}L${p2(m * w1, y1)}Q0 ${num(s.to + sag(0, w1) + 5)} ${p2(-m * w1, y1)}Z`;
      const us = [0.5, 0.6, 0.7, 0.8, 0.9];
      out.push(drape([...us, ...us.map((u) => -u)], 0.04, 0.55), cloth(panelD, c));
      out.push(
        seam(
          `M${p2(-m * w1 * 0.97, y1 - 44)}Q0 ${num(s.to - 32)} ${p2(m * w1 * 0.97, y1 - 44)}`,
          c2,
          5,
        ),
        seam(
          `M${p2(-m * w1, y1 - 12)}Q0 ${num(s.to + sag(0, w1) - 6)} ${p2(m * w1, y1 - 12)}`,
          c2,
          13,
        ),
      );
      break;
    }
    case 'petal': {
      const leaf = (u: number, fill: string, to: number) => {
        const a = x(y0) * u * 0.7;
        const b = w1 * u;
        return cloth(
          `M${p2(a - 24, y0)}L${p2(a + 24, y0)}C${p2(b + 48, y0 + 60)} ${p2(b + 44, to - 40)} ${p2(b, to)}C${p2(b - 44, to - 40)} ${p2(b - 48, y0 + 60)} ${p2(a - 24, y0)}Z`,
          fill,
        );
      };
      for (const u of [-0.78, 0.78]) out.push(leaf(u, c2, s.to - 6));
      for (const u of [-0.4, 0.4]) out.push(leaf(u, c, s.to + 4));
      out.push(leaf(0, light(c, 0.12), s.to + 10));
    }
  }
  if (s.band !== 0) {
    const h = s.band ?? 13;
    const w = x(y0);
    out.push(
      cloth(
        `M${p2(-w, y0 - 3)}Q0 ${y0 + 5} ${p2(w, y0 - 3)}L${p2(w + 1.5, y0 + h - 3)}Q0 ${y0 + h + 6} ${p2(-w - 1.5, y0 + h - 3)}Z`,
        s.kind === 'mamian' ? '#f3efe4' : c,
      ),
    );
  }
  out.push(...(s.extra?.(k, x) ?? []));
  return out;
}

/* ---------- 褲子 ---------- */

export interface PantsSpec {
  /** 褲腳的高度 */
  to: number;
  /** 大腿、膝蓋、褲腳的鬆份 */
  ease: readonly [number, number, number];
  detail?:
    | 'crease'
    | 'jeans'
    | 'cargo'
    | 'gather'
    | 'side'
    | 'plain'
    | 'cuff'
    | 'hakama'
    | 'leather';
  from?: number;
  band?: number;
  extra?: (k: Pen, w: (y: number) => readonly [number, number]) => Shape[];
}
/** 某個高度褲管的內緣、外緣（右腿） */
export const pantX = (k: Pen, s: PantsSpec): ((y: number) => readonly [number, number]) => {
  const l = legOf(k.f);
  const [a, b, c] = s.ease;
  return (y) => {
    const t = Math.max(0, legT(y));
    const [x] = l.at(Math.min(1, t));
    const e = t < 0.5 ? a + (b - a) * (t / 0.5) : b + (c - b) * ((t - 0.5) / 0.5);
    const w = l.skin(Math.min(1, t));
    const out = x + w + e;
    return [
      Math.max(1.5, x - w - e * 0.8),
      Math.max(out, y < Y.crotch ? half(k.f, y) + Math.min(a, 7) : 0),
    ];
  };
};
export function drawPants(k: Pen, s: PantsSpec): Shape[] {
  const y0 = s.from ?? 346;
  const x = pantX(k, s);
  const { c, c2, rear } = k;
  const pts: Pt[] = [];
  const top = Math.min(s.to, 452);
  for (let y = y0; y < top; y += 12)
    pts.push([half(k.f, y) + 3 + Math.min(s.ease[0], 7) * Math.min(1, (y - y0) / 60), y]);
  for (let y = 452; y < s.to; y += 14) pts.push([x(y)[1], y]);
  const [inX, outX] = x(s.to);
  pts.push([outX, s.to]);
  const inner: Pt[] = [];
  const cy = Y.crotch + Math.min(12, s.ease[0] * 0.5);
  for (let y = s.to; y > cy + 8; y -= 14) inner.push([x(y)[0], y]);
  const left = pts.map(([a, y]) => [-a, y] as Pt).reverse();
  const innerL = inner.map(([a, y]) => [-a, y] as Pt).reverse();
  const d = `M${p2(-pts[0]![0], y0)}Q0 ${y0 + 8} ${p2(pts[0]![0], y0)}L${poly(pts)}Q${p2((inX + outX) / 2, s.to + 7)} ${poly(inner)}L0 ${cy}L${poly(innerL)}Q${p2(-(inX + outX) / 2, s.to + 7)} ${poly(left)}Z`;
  const out: Shape[] = [...fabric(k, d)];
  const mid = (y: number) => (x(y)[0] + x(y)[1]) / 2;
  const long = s.to > 760;
  out.push(
    fold(
      `M0 ${y0 + 12}V${cy}M4 ${cy + 1}Q${p2(16, cy - 4)} ${p2(26, cy - 14)}M-4 ${cy + 1}Q-16 ${cy - 4} -26 ${cy - 14}`,
      c,
      0.7,
    ),
  );
  if (long && s.detail !== 'hakama')
    out.push(
      ...pair([
        fold(
          `M${p2(x(696)[1] - 1, 696)}Q${p2(mid(700), 703)} ${p2(x(692)[0] + 7, 692)}M${p2(x(712)[0] + 1, 712)}Q${p2(mid(716), 720)} ${p2(mid(712) + 8, 713)}M${p2(x(s.to - 26)[1] - 1, s.to - 28)}Q${p2(mid(s.to - 20), s.to - 18)} ${p2(x(s.to - 28)[0] + 5, s.to - 25)}`,
          c,
        ),
      ]),
    );
  const pocket = rear
    ? pair([
        fold(
          `M${p2(half(k.f, 400) * 0.28, 398)}h${num(half(k.f, 400) * 0.44)}v26l${num(-half(k.f, 400) * 0.22)} 9l${num(-half(k.f, 400) * 0.22)} -9Z`,
          c,
          0.6,
        ),
      ])
    : pair([
        fold(
          `M${p2(half(k.f, 362) * 0.56, 362)}Q${p2(half(k.f, 390) * 0.62, 390)} ${p2(half(k.f, 404) + 3, 398)}`,
          c,
          0.7,
        ),
      ]);
  switch (s.detail) {
    case 'crease':
      out.push(
        ...pocket,
        ...pair([
          fold(
            `M${p2(mid(500), 440)}${s.to > 700 ? `L${p2(mid(700), 700)}` : ''}L${p2(mid(s.to), s.to)}`,
            c,
            0.5,
          ),
        ]),
      );
      break;
    case 'jeans': {
      const st = (d2: string) => path(d2, { stroke: '#d9a35b', width: 1.6, dash: [4, 3] });
      out.push(...pocket);
      if (!rear) out.push(st('M8 360V416Q8 432 0 436'));
      out.push(
        ...pair([
          st(
            `M${p2(x(500)[1] - 5, 470)}${s.to > 700 ? `L${p2(x(700)[1] - 5, 700)}` : ''}L${p2(outX - 5, s.to - 8)}`,
          ),
          st(`M${p2(inX + 1, s.to - 9)}H${num(outX - 1)}`),
        ]),
      );
      break;
    }
    case 'cargo':
      out.push(
        ...pocket,
        ...pair([
          cloth(
            `M${p2(mid(600) - 1, 566)}L${p2(x(566)[1] + 5, 564)}L${p2(x(630)[1] + 5, 632)}L${p2(mid(630) - 1, 634)}Z`,
            c,
          ),
          cloth(
            `M${p2(mid(600) - 3, 562)}L${p2(x(562)[1] + 7, 560)}L${p2(x(580)[1] + 7, 580)}L${p2(mid(580) - 3, 582)}Z`,
            dark(c, 0.1),
          ),
        ]),
      );
      break;
    case 'gather':
      out.push(
        ...pocket,
        ...pair([
          cloth(
            `M${p2(inX - 1, s.to - 14)}L${p2(outX + 1, s.to - 15)}L${p2(outX - 1, s.to + 3)}L${p2(inX + 1, s.to + 3)}Z`,
            c2,
          ),
        ]),
      );
      break;
    case 'cuff':
      out.push(
        ...pocket,
        ...pair([
          cloth(
            `M${p2(inX - 2, s.to - 17)}L${p2(outX + 2, s.to - 17)}L${p2(outX + 2, s.to + 2)}Q${p2(mid(s.to), s.to + 8)} ${p2(inX - 2, s.to + 2)}Z`,
            light(c, 0.16),
          ),
        ]),
      );
      break;
    case 'side':
      out.push(
        ...pair([
          seam(
            `M${p2(half(k.f, 370) + 1, 366)}L${p2(x(470)[1] - 5, 470)}L${p2(x(700)[1] - 5, 700)}L${p2(outX - 5, s.to - 1)}`,
            c2,
            6,
          ),
        ]),
      );
      break;
    case 'leather':
      out.push(
        ...pocket,
        ...pair([
          path(
            `M${p2(mid(560) + 8, 520)}Q${p2(mid(620) + 12, 600)} ${p2(mid(680) + 6, 676)}M${p2(mid(760) + 6, 740)}Q${p2(mid(820) + 8, 800)} ${p2(mid(860) + 4, 860)}`,
            { stroke: '#ffffff', width: 4, opacity: 0.35, cap: 'round' },
          ),
        ]),
      );
      break;
    case 'hakama': {
      const us = [0.16, 0.38, 0.6, 0.82];
      out.push(
        ...pair([
          fold(
            us
              .map((u) => `M${p2(half(k.f, 360) * u, 362)}L${p2(inX + (outX - inX) * u, s.to + 3)}`)
              .join(''),
            c,
            0.7,
          ),
        ]),
      );
    }
  }
  if (s.band !== 0) {
    const w = pts[0]![0] + 1;
    const h = s.band ?? 14;
    out.push(
      cloth(
        `M${p2(-w, y0 - 3)}Q0 ${y0 + 5} ${p2(w, y0 - 3)}L${p2(w + 1.5, y0 + h - 3)}Q0 ${y0 + h + 6} ${p2(-w - 1.5, y0 + h - 3)}Z`,
        c,
      ),
    );
    if (!rear && s.detail !== 'hakama' && s.detail !== 'gather')
      out.push(button(0, y0 + h / 2 + 2, light(c, 0.5), 3));
  }
  out.push(...(s.extra?.(k, x) ?? []));
  return out;
}

/* ---------- 外套 ---------- */

export type Lapel =
  | 'notch'
  | 'peak'
  | 'shawl'
  | 'stand'
  | 'hood'
  | 'flat'
  | 'none'
  | 'fur'
  | 'biker'
  | 'haori'
  | 'cape';
export interface CoatSpec {
  hem: number;
  ease?: number;
  fit?: number;
  flare?: number;
  sleeve: Sleeve;
  lapel: Lapel;
  /** 前襟：下襬那裡離中心多遠（0＝扣起來） */
  open: number;
  close?: Close;
  belt?: boolean;
  /** 背後的開衩 */
  vent?: boolean;
  pockets?: 'flap' | 'patch' | 'slant' | 'chest' | 'none';
  hemline?: 'rib';
  extra?: (k: Pen, s: Side) => Shape[];
}
const LAPEL_END: Record<Lapel, number> = {
  notch: 292,
  peak: 300,
  shawl: 316,
  stand: 184,
  hood: 196,
  flat: 200,
  none: 190,
  fur: 230,
  biker: 262,
  haori: 0,
  cape: 200,
};
export function drawCoat(k: Pen, t: CoatSpec): { arms: Shape[]; items: Shape[] } {
  const { f, rear, c, c2 } = k;
  const s: Side = {
    neckX: f.neck + 8,
    ease: t.ease ?? 12,
    bottom: t.hem,
    flare: t.flare,
    fit: t.fit ?? 0.6,
  };
  const items: Shape[] = [];
  const b = (y: number) => bodyAt(f, y, s);
  if (rear) {
    items.push(...fabric(k, torso(f, s, { dip: 5 }, 8)));
    items.push(fold(`M0 190V${t.vent ? t.hem - 90 : t.hem + 6}`, c, 0.45, 1.8));
    if (t.vent)
      items.push(fold(`M0 ${t.hem - 90}L7 ${t.hem + 7}M0 ${t.hem - 90}V${t.hem + 7}`, c, 0.9, 2.4));
  } else if (t.open > 0) {
    const top = LAPEL_END[t.lapel];
    const x0 =
      t.lapel === 'haori' ||
      t.lapel === 'none' ||
      t.lapel === 'flat' ||
      t.lapel === 'hood' ||
      t.lapel === 'stand'
        ? f.neck + 1
        : 6;
    const d = panel(f, s, x0, t.open, 6, top > 250 ? -6 : 0);
    items.push(...pair(fabric(k, d)));
    items.push(
      ...pair([
        fold(
          `M${p2(b(Y.waist) - 1, 340)}Q${p2(b(Y.waist) - 14, 346)} ${p2(b(Y.waist) - 21, 338)}`,
          c,
        ),
      ]),
    );
  } else items.push(...fabric(k, torso(f, s, { dip: 18, curve: 'v' }, 8)));
  const edge = (y: number) => {
    /* 前襟在這個高度離中心多遠（和 panel 的弧線大致相同） */
    const u = (y - 206) / (t.hem - 206);
    return t.open > 0 ? f.neck * 0.5 * (1 - u) + t.open * u : 0;
  };
  /* 口袋 */
  const py = t.hem > 520 ? 412 : 376;
  const pw = Math.max(20, (b(py) - Math.max(edge(py), 6)) * 0.52);
  const px = (b(py) + Math.max(edge(py), 6)) / 2;
  if (!rear)
    switch (t.pockets) {
      case 'flap':
        items.push(
          ...pair([
            cloth(
              `M${p2(px - pw / 2, py)}L${p2(px + pw / 2, py - 3)}L${p2(px + pw / 2, py + 10)}L${p2(px - pw / 2, py + 13)}Z`,
              c,
            ),
          ]),
        );
        break;
      case 'patch':
        items.push(
          ...pair([
            cloth(
              `M${p2(px - pw / 2, py)}H${num(px + pw / 2)}V${num(py + 38)}Q${p2(px, py + 46)} ${p2(px - pw / 2, py + 38)}Z`,
              c,
            ),
            fold(`M${p2(px - pw / 2, py + 8)}H${num(px + pw / 2)}`, c, 0.6),
          ]),
        );
        break;
      case 'slant':
        items.push(...pair([fold(`M${p2(px - 5, py - 14)}L${p2(px + 9, py + 18)}`, c, 0.95, 4)]));
        break;
      case 'chest':
        items.push(
          ...pair([
            cloth(
              `M${p2(f.chest * 0.32, 262)}H${num(f.chest * 0.82)}V286H${num(f.chest * 0.32)}Z`,
              c,
            ),
            cloth(
              `M${p2(f.chest * 0.28, 256)}H${num(f.chest * 0.86)}V266H${num(f.chest * 0.28)}Z`,
              dark(c, 0.08),
            ),
          ]),
        );
    }
  if (t.close && !rear) {
    if (t.open > 0) {
      const col = buttonsColor(k);
      const y1 = Math.min(t.hem - 16, 430);
      const from = Math.max(LAPEL_END[t.lapel], 214) + 8;
      if (t.close === 'zip')
        items.push(
          ...pair([
            seam(`M${p2(edge(230) + 4, 214)}L${p2(edge(t.hem - 6) + 2, t.hem)}`, '#c9ccd2', 3),
          ]),
        );
      else
        for (let i = 0; i < 3; i++) {
          const y = from + ((y1 - from) * i) / 2;
          items.push(button(edge(y) + 7, y, col, 3.6));
          if (t.close === 'double') items.push(button(-edge(y) - 7, y, col, 3.6));
        }
    } else
      items.push(...closing(k, t.close, 200, Math.min(t.hem, t.close === 'double' ? 430 : 900)));
  }
  if (t.hemline === 'rib') {
    const w = b(t.hem);
    const g = Math.max(0, t.open);
    items.push(
      ...(rear || !g
        ? [
            cloth(
              `M${p2(-w, t.hem - 12)}Q0 ${t.hem + 1} ${p2(w, t.hem - 12)}L${p2(w - 5, t.hem + 8)}Q0 ${t.hem + 20} ${p2(-w + 5, t.hem + 8)}Z`,
              c2,
            ),
          ]
        : pair([
            cloth(
              `M${p2(w, t.hem - 12)}L${p2(w - 5, t.hem + 8)}L${p2(g, t.hem + 13)}L${p2(g, t.hem - 6)}Z`,
              c2,
            ),
          ])),
    );
  }
  if (t.belt) {
    const w = b(Y.waist) + 2;
    const g = Math.max(0, edge(350));
    const y = 344;
    items.push(
      ...(rear || !t.open
        ? [
            cloth(
              `M${p2(-w, y)}Q0 ${y + 9} ${p2(w, y)}L${p2(w, y + 16)}Q0 ${y + 25} ${p2(-w, y + 16)}Z`,
              dark(c, 0.08),
            ),
          ]
        : pair([
            cloth(`M${p2(w, y)}L${p2(g, y + 4)}L${p2(g, y + 20)}L${p2(w, y + 16)}Z`, dark(c, 0.08)),
          ])),
    );
    if (!rear && !t.open)
      items.push(rect(-11, 346, 22, 21, { stroke: '#8d7a5c', width: 4, radius: 3 }));
  }
  items.push(...(t.extra?.(k, s) ?? []));
  items.push(...lapels(k, t.lapel, t.open));
  return { arms: sleeves(k, t.sleeve), items };
}
export function lapels(k: Pen, n: Lapel, open = 10): Shape[] {
  const { f, rear, c, c2 } = k;
  const w = f.neck;
  const y1 = LAPEL_END[n];
  const back = (deep: number, fill = c): Shape =>
    cloth(
      `M${p2(-w - 8, 164)}Q0 153 ${p2(w + 8, 164)}L${p2(w + 18, 180 + deep)}Q0 ${190 + deep} ${p2(-w - 18, 180 + deep)}Z`,
      fill,
    );
  switch (n) {
    case 'notch':
    case 'peak':
      if (rear) return [back(8)];
      return pair([
        /* 下片 */
        cloth(
          n === 'notch'
            ? `M${p2(w + 9, 190)}L${p2(w + 29, 211)}L${p2(w + 24, 222)}L${p2(Math.max(3, open * 0.35), y1)}L${p2(w * 0.42, 236)}Z`
            : `M${p2(w + 9, 190)}L${p2(w + 38, 204)}L${p2(w + 24, 232)}L${p2(Math.max(3, open * 0.35), y1)}L${p2(w * 0.42, 236)}Z`,
          c2 === c ? light(c, 0.06) : c2,
        ),
        /* 上領 */
        cloth(
          `M${p2(w + 3, 160)}L${p2(w + 16, 174)}L${p2(w + 31, 200)}L${p2(w + 24, 209)}L${p2(w * 0.62, 214)}Q${p2(w + 4, 190)} ${p2(w + 3, 160)}Z`,
          c,
        ),
      ]);
    case 'shawl':
      return rear
        ? [back(10, c2)]
        : pair([
            cloth(
              `M${p2(w + 3, 160)}C${p2(w + 34, 178)} ${p2(w + 36, 232)} ${p2(Math.max(3, open * 0.35), y1)}Q${p2(w * 0.3, 240)} ${p2(w + 3, 160)}Z`,
              c2,
            ),
          ]);
    case 'haori':
      return rear
        ? [back(2, c2)]
        : pair([
            cloth(
              `M${p2(w + 2, 162)}L${p2(w + 14, 174)}Q${p2(open + 16, 330)} ${p2(open + 13, 540)}L${p2(open - 2, 540)}Q${p2(open - 4, 330)} ${p2(w - 3, 186)}Z`,
              c2,
            ),
          ]);
    case 'stand':
      return rear
        ? [
            cloth(
              `M${p2(-w - 8, 146)}Q0 139 ${p2(w + 8, 146)}L${p2(w + 13, 184)}Q0 195 ${p2(-w - 13, 184)}Z`,
              c,
            ),
          ]
        : pair([
            cloth(
              `M${p2(w + 6, 146)}L${p2(w + 13, 183)}L${p2(Math.max(open > 0 ? w * 0.7 : 1, 1), 192)}L${p2(open > 0 ? w * 0.9 : 3, 160)}Q${p2(w, 156)} ${p2(w + 6, 146)}Z`,
              c,
            ),
          ]);
    case 'flat':
      return collar(k, 'shirt', c2 === c ? c : c2).slice(rear ? 0 : 1);
    case 'biker':
      return rear
        ? [back(8)]
        : pair([
            cloth(
              `M${p2(w + 6, 184)}L${p2(w + 38, 196)}L${p2(w + 30, 236)}L${p2(4, y1)}L${p2(w * 0.4, 224)}Z`,
              light(c, 0.08),
            ),
            cloth(
              `M${p2(w + 3, 158)}L${p2(w + 20, 178)}L${p2(w + 22, 200)}L${p2(w * 0.6, 206)}Q${p2(w + 4, 186)} ${p2(w + 3, 158)}Z`,
              c,
            ),
            button(w + 28, 202, '#d5d8de', 2.6),
          ]);
    case 'hood':
      return collar({ ...k, c2: c }, 'hood', c, c2);
    case 'fur':
      return rear ? fur([0, 180], w + 32, 22, c2) : pair(fur([w + 20, 196], 17, 34, c2));
    default:
      return [];
  }
}

/* ---------- 腿與鞋 ---------- */

/** 襪子：從 y 到腳 */
export function sock(
  k: Pen,
  y: number,
  ease: number,
  top?: 'rib' | 'lace' | 'stripe',
  sheer = false,
): Shape[] {
  if (k.side) return sideSock(k, k.side, y, ease, top, sheer);
  const l = legOf(k.f);
  const w = (t: number) => l.skin(t) + ease;
  const t0 = Math.max(0.03, legT(y));
  const d = ribbon(l, t0, 1, w);
  const foot = footShape(l, 0);
  const items: Shape[] = [];
  const put = (path1: string) =>
    sheer ? [{ ...cloth(path1, k.c), opacity: 0.82 }] : fabric(k, path1);
  items.push(
    ...put(foot),
    ...put(d),
    ...(sheer || k.pattern !== 'plain' ? [] : [joint(l, k.c, ease)]),
  );
  const h = w(t0);
  const [x, y1] = l.at(t0);
  if (top === 'rib') items.push(cloth(band(l, t0 + 0.012, h + 1.5, 13), k.c));
  if (top === 'stripe')
    for (const i of [10, 20]) items.push(seam(`M${p2(x - h, y1 + i)}H${num(x + h)}`, k.c2, 5));
  if (top === 'lace') {
    let e = `M${p2(x - h - 1, y1 + 10)}L${p2(x - h - 3, y1 - 5)}`;
    for (let i = 0; i < 5; i++) e += `q${num((h + 3) / 5)} -9 ${num(((h + 3) * 2) / 5)} 0`;
    items.push(cloth(`${e}L${p2(x + h + 1, y1 + 10)}Z`, k.c2));
  }
  return pair(items);
}
/** 腳（正面） */
export const footShape = (l: Limb, grow = 0): string => {
  const [x] = l.at(1);
  const w = l.skin(1) + grow;
  return `M${p2(x - w, 920)}C${p2(x - w - 1, 946)} ${p2(x - w - 4, 960)} ${p2(x - w - 3, 974)}Q${p2(x + 3, 991)} ${p2(x + w + 9, 974)}C${p2(x + w + 9, 958)} ${p2(x + w + 1, 944)} ${p2(x + w, 920)}Z`;
};
export interface ShoeSpec {
  /** 鞋筒的高度（y）；沒有＝低筒 */
  shaft?: number;
  ease?: number;
  toe?: 'round' | 'point' | 'chunky' | 'square';
  /** 鞋底多厚、什麼顏色 */
  sole?: number;
  soleColor?: string;
  /** 鞋口的深度：低筒鞋露出腳背多少 */
  mouth?: number;
  heel?: boolean;
  extra?: (k: Pen, x: number, w: number, l: Limb) => Shape[];
  /** 側面的細節 */
  profile?: (k: Pen, d: Depth) => Shape[];
}
export function drawShoe(k: Pen, s: ShoeSpec): Shape[] {
  if (k.side) return sideShoe(k, k.side, s);
  const l = legOf(k.f);
  const [x] = l.at(1);
  const w = 13.5 * Math.max(0.94, k.f.leg);
  const { c, rear } = k;
  const items: Shape[] = [];
  const sole = s.sole ?? 5;
  const bottom = Y.sole - (s.heel ? 0 : 0);
  if (s.shaft) {
    const e = s.ease ?? 4;
    const top = legT(s.shaft);
    items.push(
      ...fabric(
        k,
        ribbon(l, top, 1, (t) => l.skin(t) + e + (t > 0.93 ? (t - 0.93) * 34 : 0)),
      ),
    );
  }
  const wide = { round: 7, point: 1, chunky: 11, square: 6 }[s.toe ?? 'round'];
  const mouth = s.shaft ? 932 : 940 + (s.mouth ?? 0);
  if (rear) {
    const h = w + 2;
    items.push(
      cloth(
        `M${p2(x - h + 1, mouth - 10)}Q${p2(x, mouth - 15)} ${p2(x + h - 1, mouth - 10)}L${p2(x + h + 2, bottom - sole)}H${num(x - h - 2)}Z`,
        c,
      ),
    );
    items.push(
      s.heel
        ? cloth(
            `M${p2(x - 6, bottom - sole - 4)}H${num(x + 6)}L${p2(x + 4, bottom + 2)}H${num(x - 4)}Z`,
            dark(c, 0.2),
          )
        : cloth(
            `M${p2(x - h - 3, bottom - sole)}H${num(x + h + 3)}V${num(bottom + 1)}H${num(x - h - 3)}Z`,
            s.soleColor ?? dark(c, 0.35),
          ),
    );
    return pair([...items, ...(s.extra?.(k, x, h, l) ?? [])]);
  }
  const a = x - w - wide * 0.35;
  const b = x + w + wide + 2;
  const mid = x + 3;
  const y1 = bottom - sole;
  const dip = s.shaft ? 0 : 12 + (s.mouth ?? 0);
  const tip =
    s.toe === 'point'
      ? `C${p2(b, y1 - 2)} ${p2(mid + 9, y1 + 5)} ${p2(mid, y1 + 5)}C${p2(mid - 9, y1 + 5)} ${p2(a, y1 - 2)} ${p2(a, y1 - 13)}`
      : `C${p2(b + 1, y1 + 5)} ${p2(mid + 8, y1 + 5)} ${p2(mid, y1 + 5)}C${p2(mid - 8, y1 + 5)} ${p2(a - 1, y1 + 5)} ${p2(a, y1 - 13)}`;
  items.push(
    ...(sole > 0
      ? [
          cloth(
            `M${p2(a - 1, y1 - 7)}L${p2(a, bottom - 2)}Q${p2(mid, bottom + 7)} ${p2(b, bottom - 2)}L${p2(b + 1, y1 - 7)}Z`,
            s.soleColor ?? dark(c, 0.35),
          ),
        ]
      : []),
    ...fabric(
      k,
      `M${p2(x - w + 1, mouth - 12)}Q${p2(x, mouth - 12 + dip * 2)} ${p2(x + w - 1, mouth - 13)}C${p2(x + w + 3, mouth + 6)} ${p2(b, y1 - 26)} ${p2(b, y1 - 13)}${tip}C${p2(a, y1 - 26)} ${p2(x - w - 1, mouth + 6)} ${p2(x - w + 1, mouth - 12)}Z`,
    ),
    ...(s.extra?.(k, x + 2, w, l) ?? []),
  );
  return pair(items);
}
export const outlineWidth = LINE;
export { seamColor };
