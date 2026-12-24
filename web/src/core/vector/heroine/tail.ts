/**
 * 垂在後面的一束頭髮（2026-12-25）：一條中線決定走向，綁的地方收緊、中段鼓起來、往下收成一個主要的髮尾；
 * 邊緣再長出幾撮長短不一的髮梢，裡面用由粗到細的髮絲線與陰影分出前後，畫法和瀏海相同。
 * 座標都沿著中線：t＝從綁的地方到髮尾 0～1，u＝離中線多遠（-1 左邊緣、1 右邊緣，可以超過）。
 */
import type { Gradient, Shape } from '../index';
import { type Pt, path } from '../kit';
import { band, bandSide, group, spine } from './kit';

export interface TailTone {
  ink: string;
  shade: string;
  deep: string;
  light: string;
  flow: Gradient;
}
/** 從 (u0, t0) 長到 (u1, t1) 的一撮 */
export interface Flick {
  u: readonly [number, number];
  t: readonly [number, number];
  /** 最寬的地方的半寬（和整束比，0～1） */
  w: number;
  /** 在整束的後面（暗的） */
  back?: boolean;
}
export interface TailSpec {
  pts: readonly Pt[];
  /** 最寬的地方的半寬 */
  w: number;
  /** 綁的地方多寬（和最寬的比） */
  root?: number;
  /** 最寬的地方在哪裡 */
  at?: number;
  /** 收得多快：大＝比較晚才收 */
  taper?: number;
  flicks: readonly Flick[];
  /** 髮絲線：[u, 從 t, 到 t] */
  strands: readonly (readonly [u: number, from: number, to: number])[];
  /** 亮光在哪裡（不給＝沒有） */
  gloss?: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function mirrorTail(s: TailSpec): TailSpec {
  return {
    ...s,
    pts: s.pts.map(([x, y]): Pt => [-x, y]),
    flicks: s.flicks.map((f) => ({ ...f, u: [-f.u[0], -f.u[1]] })),
    strands: s.strands.map(([u, a, b]) => [-u, a, b]),
  };
}

/** 一束畫成的東西；ink＝外框的粗細 */
export function tailShapes(s: TailSpec, tone: TailTone, ink = 1.5, extra = ''): Shape[] {
  const { root = 0.34, at = 0.4, taper = 1.7 } = s;
  const wide = (t: number): number =>
    s.w *
    (t < at
      ? root + (1 - root) * Math.sin((t / at) * (Math.PI / 2)) ** 1.2
      : 1 - ((t - at) / (1 - at)) ** taper);
  const knots = spine(s.pts, 8);
  /** 中線上的一點往旁邊移；髮尾已經收窄的地方也留一點寬度，髮梢才散得開 */
  const point = (u: number, t: number): Pt => {
    const x = clamp(t) * (knots.length - 1);
    const i = Math.min(knots.length - 2, Math.floor(x));
    const [a, b] = [knots[i]!, knots[i + 1]!];
    const f = x - i;
    const off = u * Math.max(wide(clamp(t)), t > at ? s.w * 0.5 : 0);
    return [
      a.p[0] + (b.p[0] - a.p[0]) * f + (a.n[0] + (b.n[0] - a.n[0]) * f) * off,
      a.p[1] + (b.p[1] - a.p[1]) * f + (a.n[1] + (b.n[1] - a.n[1]) * f) * off,
    ];
  };
  const body = band(s.pts, wide, 6);
  const locks = s.flicks.map((f) => {
    const pts = Array.from({ length: 6 }, (_, i): Pt => {
      const k = i / 5;
      return point(f.u[0] + (f.u[1] - f.u[0]) * k ** 1.7, f.t[0] + (f.t[1] - f.t[0]) * k);
    });
    const w = (k: number): number =>
      f.w *
      s.w *
      (k < 0.45 ? Math.sin(((k / 0.45) * Math.PI) / 2) : 1 - ((k - 0.45) / 0.55) ** 1.8);
    return { f, pts, w, d: band(pts, w, 3) };
  });
  const back = locks.filter((l) => l.f.back);
  const front = locks.filter((l) => !l.f.back);
  const all = body + locks.map((l) => l.d).join('');
  const line = (pts: readonly Pt[], w: number): Shape =>
    path(
      band(pts, (k) => w * Math.sin(Math.PI * Math.min(1, 0.06 + k * 0.9)) ** 0.7, 4),
      { fill: tone.ink, opacity: 0.8 },
    );
  const along = (u: number, a: number, b: number): Pt[] =>
    [0, 0.25, 0.5, 0.75, 1].map((k) => point(u, a + (b - a) * k));
  return [
    path(all + extra, { stroke: tone.ink, width: ink * 2, join: 'round' }),
    ...back.flatMap((l): Shape[] => [
      path(l.d, { fill: tone.shade }),
      group([path(bandSide(l.pts, l.w, -1, 0.1, 3), { fill: tone.deep, opacity: 0.6 })], {
        clip: l.d,
      }),
    ]),
    /* 後面那幾撮和前面的整束之間的線 */
    ...(back.length > 0 ? [path(body, { stroke: tone.ink, width: ink * 0.9 })] : []),
    path(body, { fill: tone.flow }),
    group(
      [
        /* 光從左上來：右邊一長條暗的，綁的地方也暗 */
        path(bandSide(s.pts, wide, 0.42, 1.1, 6), { fill: tone.shade, opacity: 0.85 }),
        path(
          bandSide(s.pts, (t) => wide(t) * Math.max(0, 1 - t / 0.16), -1.1, 1.1, 10),
          { fill: tone.shade },
        ),
        ...s.strands.map(([u, a, b]) =>
          path(
            band(along(u, a, b), (k) => s.w * 0.13 * Math.sin(Math.PI * k) ** 0.8, 4),
            { fill: tone.shade, opacity: 0.8 },
          ),
        ),
        ...(s.gloss === undefined
          ? []
          : (
              [
                [-0.62, 0.1],
                [-0.3, 0.15],
                [0.02, 0.09],
                [0.3, 0.05],
              ] as const
            ).map(([u, half]) =>
              path(
                band(
                  along(u, s.gloss! - half, s.gloss! + half * 0.8),
                  (k) => s.w * 0.14 * Math.sin(Math.PI * k) ** 0.8,
                  4,
                ),
                { fill: tone.light, opacity: 0.75 },
              ),
            )),
        ...s.strands.map(([u, a, b]) => line(along(u, a, b), ink * 0.36)),
      ],
      { clip: body },
    ),
    ...front.flatMap(({ f, pts, w, d }): Shape[] => {
      const out = (Math.sign(f.u[1] - f.u[0]) || 1) as 1 | -1;
      return [
        /* 這一撮壓在整束上的影子 */
        group(
          [
            path(
              bandSide(pts, (k) => w(k) + s.w * 0.12, -out * 1.15, 0, 3),
              { fill: tone.shade },
            ),
          ],
          { clip: all },
        ),
        path(d, { fill: tone.flow }),
        path(bandSide(pts, w, 0.3, 1, 3), { fill: tone.shade, opacity: out > 0 ? 0.75 : 0.35 }),
        /* 靠裡面的那一邊：從根部慢慢出現的線 */
        path(
          bandSide(pts, (k) => w(k) + ink * 0.35 * clamp((k - 0.12) / 0.3), -out, -out * 0.999, 3),
          { stroke: tone.ink, width: ink * 0.5, opacity: 0.75, join: 'round' },
        ),
      ];
    }),
  ];
}
