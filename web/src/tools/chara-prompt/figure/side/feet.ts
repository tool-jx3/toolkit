/** 側面的腳、襪子、鞋子（規格 3.8）：腳尖朝左，腳踝在 x＝0。鞋子的側面差很多，不從正面轉，照打版另外畫。 */
import { num, type Shape } from '@/core/vector';
import type { Pt } from '@/core/vector/kit';
import {
  cloth,
  type Depth,
  dark,
  fabric,
  fillOnly,
  fold,
  INK,
  type Pen,
  poly,
  seam,
  Y,
} from '../body';
import type { ShoeSpec } from '../sew';

/** 腿的一段：從 y0 到 y1，前後各多 `ease` */
export function shin(d: Depth, y0: number, y1: number, ease: number): string {
  const n = Math.max(2, Math.ceil((y1 - y0) / 16));
  const ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
  const front = ys.map((y): Pt => [-d.front(y) - ease, y]);
  const back = ys.map((y): Pt => [d.back(y) + ease, y]).reverse();
  return `M${poly(front)}L${poly(back)}Z`;
}
/** 腳；`heel` ＝穿高跟鞋，腳跟抬起來 */
export function footSide(d: Depth, grow = 0, heel = false): string {
  const a = -d.front(920) - grow;
  const b = d.back(920) + grow;
  return heel
    ? `M${num(a)} 916C${num(a - 2)} 936 -22 954 -44 970Q-52 978 -40 981L-18 981Q0 972 ${num(b + 2)} 956Q${num(b + 5)} 938 ${num(b)} 916Z`
    : `M${num(a)} 916C${num(a - 2)} 940 -26 950 -43 964Q${num(-53 - grow)} 974 -44 982H${num(b)}Q${num(b + 7 + grow)} 976 ${num(b + 4)} 956Q${num(b + 1)} 938 ${num(b)} 916Z`;
}
/** 接在腳踝上，蓋掉中間那條線 */
export const ankle = (d: Depth, fill: string, ease = 0): Shape =>
  fillOnly(
    `M${num(-d.front(922) - ease + 1.3)} 908H${num(d.back(922) + ease - 1.3)}V928H${num(-d.front(922) - ease + 1.3)}Z`,
    fill,
  );

export function sideSock(
  k: Pen,
  d: Depth,
  y: number,
  ease: number,
  top?: 'rib' | 'lace' | 'stripe',
  sheer = false,
): Shape[] {
  const put = (p: string): Shape[] =>
    sheer ? [{ ...cloth(p, k.c), opacity: 0.82 }] : fabric(k, p);
  const a = -d.front(y) - ease;
  const b = d.back(y) + ease;
  const out: Shape[] = [
    ...put(footSide(d, ease)),
    ...put(shin(d, Math.max(490, y), 922, ease)),
    ...(sheer || k.pattern !== 'plain' ? [] : [ankle(d, k.c, ease)]),
  ];
  if (top === 'rib')
    out.push(cloth(`M${num(a - 1.5)} ${y}H${num(b + 1.5)}V${y + 13}H${num(a - 1.5)}Z`, k.c));
  if (top === 'stripe')
    for (const i of [10, 20]) out.push(seam(`M${num(a)} ${y + i}H${num(b)}`, k.c2, 5));
  if (top === 'lace') {
    let e = `M${num(a - 1)} ${y + 10}L${num(a - 3)} ${y - 5}`;
    for (let i = 0; i < 5; i++) e += `q${num((b - a + 6) / 10)} -9 ${num((b - a + 6) / 5)} 0`;
    out.push(cloth(`${e}L${num(b + 1)} ${y + 10}Z`, k.c2));
  }
  return out;
}

export function sideShoe(k: Pen, d: Depth, s: ShoeSpec): Shape[] {
  const { c } = k;
  const sole = s.sole ?? 5;
  const g = 2.5 + (s.shaft ? (s.ease ?? 4) * 0.5 : 0);
  const b = d.back(925) + g;
  const a = -d.front(925) - g;
  const toe = { round: -54, point: -62, chunky: -59, square: -56 }[s.toe ?? 'round'];
  const high = { round: 21, point: 12, chunky: 27, square: 20 }[s.toe ?? 'round'];
  const y1 = Y.sole - sole;
  const solid = s.soleColor ?? dark(c, 0.35);
  const out: Shape[] = [];
  if (s.shaft) out.push(...fabric(k, shin(d, s.shaft, 930, s.ease ?? 4)));
  /* 鞋口：有鞋筒的接上去，低筒的從腳踝後面斜到腳背 */
  const back = s.shaft ? 924 : 934;
  const throat: Pt = s.shaft
    ? [a, 926]
    : [a - 7 - (s.mouth ?? 0) * 1.6, 946 + (s.mouth ?? 0) * 0.6];
  if (s.heel) {
    out.push(
      cloth(`M${num(b - 12)} 958L${num(b - 5)} 985H${num(b + 2)}L${num(b + 5)} 950Z`, dark(c, 0.2)),
      ...fabric(
        k,
        `M${num(b)} ${back}Q${num(b + 6)} 944 ${num(b + 4)} 958Q${num(b - 8)} 966 -14 982L-40 985Q${toe - 2} 985 ${toe} 978Q${toe + 14} 966 ${num(throat[0] - 10)} ${num(throat[1] + 6)}L${num(throat[0])} ${num(throat[1])}${s.shaft ? '' : `Q${num(a + 4)} 962 ${num(b)} ${back}`}Z`,
      ),
    );
  } else {
    out.push(
      ...(sole > 0
        ? [
            cloth(
              `M${toe} ${y1 - 6}Q${toe - 4} ${Y.sole} ${toe + 9} ${Y.sole + 1}H${num(b + 3)}Q${num(b + 7)} ${Y.sole + 1} ${num(b + 5)} ${y1 - 6}Z`,
              solid,
            ),
          ]
        : []),
      ...fabric(
        k,
        `M${num(b)} ${back}Q${num(b + 6)} 948 ${num(b + 4)} ${y1}H${toe + 6}C${toe - 3} ${y1} ${toe - 3} ${y1 - high * 0.72} ${toe + 13} ${y1 - high}C${toe + 26} ${y1 - high - 5} ${num(throat[0] - 7)} ${num(throat[1] + 4)} ${num(throat[0])} ${num(throat[1])}${s.shaft ? '' : `Q${num(a + 6)} ${num(throat[1] + 4)} ${num(b)} ${back}`}Z`,
      ),
    );
  }
  if (s.shaft && k.pattern === 'plain')
    out.push(fillOnly(`M${num(a + 1.4)} 917H${num(b - 1.4)}V933H${num(a + 1.4)}Z`, c));
  return [...out, ...(s.profile?.(k, d) ?? [])];
}

/* ---------- 側面的細節 ---------- */

/** 沿著鞋筒前面往腳背下去的鞋帶 */
export const sideLaces =
  (from: number, to = 958) =>
  (k: Pen, d: Depth): Shape[] => {
    let p = '';
    for (let y = from; y < to; y += 8) {
      const x = y < 928 ? -d.front(y) - 3 : -d.front(928) - 6 - (y - 928) * 0.75;
      p += `M${num(x)} ${y}l10 ${y < 928 ? 4 : 7}`;
    }
    return [seam(p, k.c2, 1.9)];
  };
/** 繞著腿的一圈 */
export const cuff = (d: Depth, y: number, h: number, ease: number, c: string): Shape =>
  cloth(
    `M${num(-d.front(y) - ease)} ${y}Q0 ${y + 6} ${num(d.back(y) + ease)} ${y}L${num(d.back(y + h) + ease)} ${y + h}Q0 ${y + h + 7} ${num(-d.front(y + h) - ease)} ${y + h}Z`,
    c,
  );
export const strapOver = (c: string, y = 944): Shape[] => [
  seam(`M-22 ${y + 8}L11 ${y - 2}`, INK, 8),
  seam(`M-22 ${y + 8}L11 ${y - 2}`, c, 5),
];
export const creases = (k: Pen, d: Depth): Shape =>
  fold(
    `M${num(-d.front(912) - 4)} 912Q-2 922 9 914M${num(-d.front(926) - 4)} 928Q-2 936 9 928`,
    k.c,
  );
