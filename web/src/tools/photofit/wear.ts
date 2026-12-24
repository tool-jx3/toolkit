/** 眼鏡、帽子、衣服 */
import type { Shape } from '@/core/vector';
import type { Pt, Random } from '@/core/vector/kit';
import type { Spots } from './features';
import { blob, curve, FACE_H, type Line, lerp, type Op, oval, poly, thick } from './geometry';
import type { Face } from './model';

export function glasses(
  f: Face,
  ops: Op[],
  {
    X,
    Y,
    ey,
    gap,
    a,
    W,
  }: {
    X: (x: number) => number;
    Y: (y: number) => number;
    ey: number;
    gap: number;
    a: number;
    W: number;
  },
) {
  if (f.glasses === 'none') return;
  const cx = X(0);
  const [rx, ry] = [
    Math.min(a * 1.42, X(gap) - cx - 9),
    a * (f.glasses === 'square' ? 0.95 : f.glasses === 'half' ? 0.8 : 1.22),
  ];
  const y = ey + a * 0.18;
  const lens = (s: number): Pt[] => {
    const x = X(gap * s) + s * 2;
    /* 指數越大越方 */
    const p =
      f.glasses === 'square' || f.glasses === 'half' ? 0.42 : f.glasses === 'sun' ? 0.66 : 1;
    return Array.from({ length: 41 }, (_, i): Pt => {
      const g = (i / 40) * Math.PI * 2;
      const [c, n] = [Math.cos(g), Math.sin(g)];
      return [
        x + Math.sign(c) * Math.abs(c) ** p * rx,
        y + Math.sign(n) * Math.abs(n) ** p * ry * (f.glasses === 'sun' && n > 0 ? 1.12 : 1),
      ];
    });
  };
  const lines: Line[] = [];
  if (f.glasses === 'patch') {
    const x = X(gap);
    const d = [
      ...curve([
        [x - a * 1.25, ey - a * 0.72],
        [x - a * 0.4, ey - a * 1.02],
        [x + a * 0.6, ey - a * 1.02],
        [x + a * 1.35, ey - a * 0.66],
      ]),
      ...curve([
        [x + a * 1.35, ey - a * 0.66],
        [x + a * 1.1, ey + a * 1.25],
        [x - a * 0.8, ey + a * 1.3],
        [x - a * 1.25, ey - a * 0.72],
      ]),
    ];
    ops.push(
      { op: 'set', shapes: [blob(poly(d), 1)], tone: 0.84 },
      {
        op: 'light',
        blur: 9,
        inside: poly(d),
        shapes: [oval(x - a * 0.4, ey - a * 0.2, a * 0.4, a * 0.26, 0.34)],
      },
    );
    ops.push({
      op: 'lines',
      lines: [
        { pts: d, w: 3.6, d: 1 },
        ...[0, 5].flatMap((q): Line[] => [
          {
            pts: curve([
              [x - a * 1.2, ey - a * 0.72 + q],
              [X(-0.3), Y(-0.42) + q],
              [X(-0.7), Y(-0.6) + q],
              [X(-0.94), Y(-0.66) + q],
            ]),
            w: 3.2,
            d: 0.9,
          },
          {
            pts: [
              [x + a * 1.32, ey - a * 0.64 + q],
              [X(1.0), ey - a * 0.78 + q],
            ],
            w: 3.2,
            d: 0.9,
          },
        ]),
      ],
    });
    return;
  }
  const sides = f.glasses === 'monocle' ? [1] : [-1, 1];
  for (const s of sides) {
    const pts = lens(s);
    if (f.glasses === 'sun') {
      ops.push({ op: 'set', shapes: [blob(poly(pts), 1)], tone: 0.88 });
      ops.push({
        op: 'light',
        blur: 8,
        inside: poly(pts),
        shapes: [oval(X(gap * s) - rx * 0.4, y - ry * 0.36, rx * 0.44, ry * 0.2, 0.5, -24)],
      });
    } else {
      ops.push({
        op: 'light',
        blur: 4,
        inside: poly(pts),
        shapes: [
          thick(
            [
              [X(gap * s) - rx * 0.5, y + ry * 0.3],
              [X(gap * s) - rx * 0.05, y - ry * 0.6],
            ],
            9,
            0.45,
          ),
        ],
      });
      ops.push({
        op: 'dark',
        blur: 7,
        shapes: [
          thick(
            pts.slice(0, 21).map(([p, q]) => [p + 3, q + 8] as Pt),
            6,
            0.24,
          ),
        ],
      });
    }
    const rim = f.glasses === 'half' ? pts.slice(20) : pts;
    lines.push({ pts: rim, w: f.glasses === 'round' || f.glasses === 'monocle' ? 4.4 : 7, d: 1 });
    if (f.glasses === 'half') lines.push({ pts: pts.slice(0, 21), w: 1.6, d: 0.45 });
    if (f.glasses !== 'monocle')
      lines.push({
        pts: [
          [X(gap * s) + s * (rx + 2), y - ry * 0.35],
          [X(1.03 * s), y - ry * 0.5],
        ],
        w: 5.4,
        d: 0.95,
      });
  }
  if (f.glasses === 'monocle')
    lines.push({
      pts: curve(
        [
          [X(gap) + rx, y + ry * 0.3],
          [X(0.95), Y(0.4)],
          [X(1.0), Y(0.8)],
          [X(0.85), Y(1.5)],
        ],
        30,
      ),
      w: 2,
      d: 0.7,
    });
  else
    lines.push({
      pts: curve([
        [X(-gap) + rx - 1, y - ry * 0.2],
        [cx - 9, y - ry * 0.52],
        [cx + 9, y - ry * 0.52],
        [X(gap) - rx + 1, y - ry * 0.2],
      ]),
      w: 4.8,
      d: 1,
    });
  void W;
  ops.push({ op: 'lines', lines });
}
/* ---------- 帽子與衣服 ---------- */
export function hat(f: Face, ops: Op[], { X, Y, cx, W, r }: Spots & { r: Random }) {
  const put = (pts: Pt[], tone: number, blurDark: Shape[], lines: Line[], edge = 3.6) => {
    const d = poly(pts);
    ops.push({ op: 'set', shapes: [blob(d, 1)], tone });
    if (blurDark.length) ops.push({ op: 'dark', shapes: blurDark, blur: 16, inside: d });
    ops.push(
      { op: 'lines', lines, inside: d },
      { op: 'lines', lines: [{ pts: [...pts, pts[0]!], w: edge, d: 0.95 }] },
    );
  };
  if (f.hat === 'none') return;
  if (f.hat === 'fedora') {
    ops.push({ op: 'dark', blur: 16, shapes: [oval(cx, Y(-0.38), W * 1.0, 40, 0.55)] });
    const crown: Pt[] = [
      ...curve(
        [
          [X(-0.98), Y(-0.62)],
          [X(-0.96), Y(-1.2)],
          [X(-0.72), Y(-1.62)],
          [X(-0.3), Y(-1.52)],
        ],
        14,
      ),
      ...curve(
        [
          [X(-0.3), Y(-1.52)],
          [X(-0.1), Y(-1.42)],
          [X(0.1), Y(-1.42)],
          [X(0.3), Y(-1.52)],
        ],
        8,
      ),
      ...curve(
        [
          [X(0.3), Y(-1.52)],
          [X(0.72), Y(-1.62)],
          [X(0.96), Y(-1.2)],
          [X(0.98), Y(-0.62)],
        ],
        14,
      ),
    ];
    put(
      crown,
      0.5,
      [oval(X(0.62), Y(-1.05), W * 0.4, 130, 0.6), oval(cx, Y(-1.45), W * 0.22, 26, 0.5)],
      [],
    );
    const ribbon: Pt[] = [
      ...curve([
        [X(-0.99), Y(-0.84)],
        [X(-0.4), Y(-0.98)],
        [X(0.4), Y(-0.98)],
        [X(0.99), Y(-0.84)],
      ]),
      ...curve([
        [X(1.0), Y(-0.6)],
        [X(0.4), Y(-0.74)],
        [X(-0.4), Y(-0.74)],
        [X(-1.0), Y(-0.6)],
      ]),
    ];
    put(ribbon, 0.86, [], []);
    const brim: Pt[] = [
      ...curve(
        [
          [X(-1.72), Y(-0.6)],
          [X(-0.9), Y(-0.86)],
          [X(0.9), Y(-0.86)],
          [X(1.72), Y(-0.6)],
        ],
        20,
      ),
      ...curve(
        [
          [X(1.72), Y(-0.6)],
          [X(1.0), Y(-0.34)],
          [X(-1.0), Y(-0.34)],
          [X(-1.72), Y(-0.6)],
        ],
        20,
      ),
    ];
    put(brim, 0.55, [oval(X(0.6), Y(-0.45), W * 1.0, 26, 0.55)], []);
  } else if (f.hat === 'cap') {
    ops.push({ op: 'dark', blur: 15, shapes: [oval(cx, Y(-0.3), W * 0.9, 36, 0.5)] });
    const dome: Pt[] = [
      ...curve(
        [
          [X(-1.06), Y(-0.46)],
          [X(-1.1), Y(-1.28)],
          [X(-0.6), Y(-1.4)],
          [cx, Y(-1.4)],
        ],
        18,
      ),
      ...curve(
        [
          [cx, Y(-1.4)],
          [X(0.6), Y(-1.4)],
          [X(1.1), Y(-1.28)],
          [X(1.06), Y(-0.46)],
        ],
        18,
      ),
      ...curve(
        [
          [X(1.06), Y(-0.46)],
          [X(0.5), Y(-0.66)],
          [X(-0.5), Y(-0.66)],
          [X(-1.06), Y(-0.46)],
        ],
        14,
      ),
    ];
    put(
      dome,
      0.4,
      [oval(X(0.72), Y(-0.95), W * 0.4, 110, 0.6)],
      [
        {
          pts: curve([
            [cx, Y(-1.4)],
            [X(-0.34), Y(-1.2)],
            [X(-0.42), Y(-0.9)],
            [X(-0.42), Y(-0.6)],
          ]),
          w: 2.2,
          d: 0.6,
        },
        {
          pts: curve([
            [cx, Y(-1.4)],
            [X(0.34), Y(-1.2)],
            [X(0.42), Y(-0.9)],
            [X(0.42), Y(-0.6)],
          ]),
          w: 2.2,
          d: 0.65,
        },
      ],
    );
    const bill: Pt[] = [
      ...curve(
        [
          [X(-0.96), Y(-0.5)],
          [X(-0.5), Y(-0.7)],
          [X(0.5), Y(-0.7)],
          [X(0.96), Y(-0.5)],
        ],
        18,
      ),
      ...curve(
        [
          [X(0.96), Y(-0.5)],
          [X(0.86), Y(-0.2)],
          [X(-0.86), Y(-0.2)],
          [X(-0.96), Y(-0.5)],
        ],
        18,
      ),
    ];
    put(
      bill,
      0.62,
      [oval(cx, Y(-0.3), W * 0.8, 14, 0.5)],
      [
        {
          pts: curve([
            [X(-0.86), Y(-0.46)],
            [X(-0.6), Y(-0.26)],
            [X(0.6), Y(-0.26)],
            [X(0.86), Y(-0.46)],
          ]),
          w: 1.8,
          d: 0.6,
        },
      ],
    );
  } else if (f.hat === 'beanie') {
    const dome: Pt[] = [
      ...curve(
        [
          [X(-1.08), Y(-0.5)],
          [X(-1.14), Y(-1.3)],
          [X(-0.55), Y(-1.5)],
          [cx, Y(-1.5)],
        ],
        18,
      ),
      ...curve(
        [
          [cx, Y(-1.5)],
          [X(0.55), Y(-1.5)],
          [X(1.14), Y(-1.3)],
          [X(1.08), Y(-0.5)],
        ],
        18,
      ),
    ];
    const knit = (y0: number, y1: number, n: number, d: number): Line[] =>
      Array.from({ length: n }, (_, i) => {
        const x = lerp(-1.08, 1.08, (i + 0.5) / n);
        return {
          pts: curve([
            [X(x), Y(y1)],
            [X(x * 1.02), Y(lerp(y1, y0, 0.4))],
            [X(x * 0.82), Y(lerp(y1, y0, 0.8))],
            [X(x * 0.45), Y(y0)],
          ]),
          w: 3,
          d: d * r.range(0.75, 1.1),
        };
      });
    put(dome, 0.42, [oval(X(0.75), Y(-0.95), W * 0.42, 120, 0.6)], knit(-1.48, -0.5, 25, 0.62));
    const cuff: Pt[] = [
      ...curve([
        [X(-1.12), Y(-0.72)],
        [X(-0.4), Y(-0.86)],
        [X(0.4), Y(-0.86)],
        [X(1.12), Y(-0.72)],
      ]),
      ...curve([
        [X(1.1), Y(-0.36)],
        [X(0.4), Y(-0.5)],
        [X(-0.4), Y(-0.5)],
        [X(-1.1), Y(-0.36)],
      ]),
    ];
    put(
      cuff,
      0.36,
      [oval(X(0.8), Y(-0.6), W * 0.4, 50, 0.5)],
      Array.from({ length: 31 }, (_, i): Line => {
        const x = lerp(-1.1, 1.1, (i + 0.5) / 31);
        return {
          pts: [
            [X(x), Y(-0.88)],
            [X(x), Y(-0.32)],
          ],
          w: 3,
          d: 0.55,
        };
      }),
    );
  } else if (f.hat === 'hood') {
    const outer = [
      ...curve(
        [
          [X(-1.75), FACE_H + 14],
          [X(-1.62), Y(-0.6)],
          [X(-1.1), Y(-1.62)],
          [cx, Y(-1.62)],
        ],
        24,
      ),
      ...curve(
        [
          [cx, Y(-1.62)],
          [X(1.1), Y(-1.62)],
          [X(1.62), Y(-0.6)],
          [X(1.75), FACE_H + 14],
        ],
        24,
      ),
    ];
    const inner = [
      ...curve(
        [
          [X(0.6), FACE_H + 14],
          [X(1.2), Y(0.5)],
          [X(1.16), Y(-1.06)],
          [cx, Y(-1.08)],
        ],
        24,
      ),
      ...curve(
        [
          [cx, Y(-1.08)],
          [X(-1.16), Y(-1.06)],
          [X(-1.2), Y(0.5)],
          [X(-0.6), FACE_H + 14],
        ],
        24,
      ),
    ];
    ops.push({ op: 'dark', blur: 22, shapes: [thick(inner, 84, 0.62)] });
    const pts = [...outer, ...inner];
    put(
      pts,
      0.4,
      [oval(X(1.3), Y(-0.1), W * 0.4, 300, 0.55), thick(inner, 26, 0.4)],
      [
        ...[0.35, 0.7].map(
          (q): Line => ({
            pts: outer.map((p, i) => {
              const g = inner[inner.length - 1 - i]!;
              return [lerp(p[0], g[0], q), lerp(p[1], g[1], q)] as Pt;
            }),
            w: 2.4,
            d: 0.5,
          }),
        ),
      ],
    );
  } else {
    const d: Pt[] = [
      ...curve([
        [X(-1.05), Y(-0.44)],
        [X(-0.5), Y(-0.66)],
        [X(0.5), Y(-0.66)],
        [X(1.05), Y(-0.44)],
      ]),
      ...curve([
        [X(1.05), Y(-0.72)],
        [X(0.5), Y(-0.94)],
        [X(-0.5), Y(-0.94)],
        [X(-1.05), Y(-0.72)],
      ]),
    ];
    put(
      d,
      0.6,
      [oval(X(0.7), Y(-0.7), W * 0.4, 40, 0.4)],
      Array.from(
        { length: 5 },
        (_, i): Line => ({
          pts: curve([
            [X(-1.05), Y(-0.48 - i * 0.05)],
            [X(-0.5), Y(-0.68 - i * 0.055) + r.signed() * 8],
            [X(0.5), Y(-0.68 - i * 0.055) + r.signed() * 8],
            [X(1.05), Y(-0.48 - i * 0.05)],
          ]),
          w: 1.8,
          d: 0.6,
        }),
      ),
    );
  }
}
export function clothes(
  f: Face,
  ops: Op[],
  { cx, nw, shoulder, r }: { cx: number; nw: number; shoulder: number; r: Random },
) {
  const s = shoulder;
  const body = (dip: number, w = 1.42): Pt[] => [
    ...curve(
      [
        [cx - 372, FACE_H + 4],
        [cx - 360, s + 34],
        [cx - 250, s + 6],
        [cx - nw * w, s - 36],
      ],
      16,
    ),
    ...curve(
      [
        [cx - nw * w, s - 36],
        [cx - nw, s + dip],
        [cx + nw, s + dip],
        [cx + nw * w, s - 36],
      ],
      16,
    ),
    ...curve(
      [
        [cx + nw * w, s - 36],
        [cx + 250, s + 6],
        [cx + 360, s + 34],
        [cx + 372, FACE_H + 4],
      ],
      16,
    ),
  ];
  const put = (pts: Pt[], tone: number, lines: Line[], shade = true) => {
    const d = poly(pts);
    ops.push({ op: 'set', shapes: [blob(d, 1)], tone });
    if (shade)
      ops.push({
        op: 'dark',
        blur: 22,
        inside: d,
        shapes: [oval(cx + 230, s + 90, 150, 100, 0.45), oval(cx, s + 10, nw * 1.6, 26, 0.3)],
      });
    ops.push({ op: 'lines', lines: [{ pts: [...pts, pts[0]!], w: 3, d: 0.85 }, ...lines] });
  };
  const fold = (x: number, y: number, dx: number): Line => ({
    pts: curve([
      [x, y],
      [x + dx * 0.3, y + 26],
      [x + dx * 0.8, y + 48],
      [x + dx, FACE_H],
    ]),
    w: 2,
    d: 0.45,
    taper: true,
  });
  const folds = [
    fold(cx - 230, s + 34, -30),
    fold(cx + 240, s + 34, 26),
    fold(cx - 150, s + 40, 20),
  ];
  const lapel = (k2: 1 | -1, reach: number, deep: number): Pt[] => [
    [cx + k2 * nw * 1.42, s - 40],
    [cx + k2 * nw * 1.9, s - 24],
    [cx + k2 * reach, s + 42],
    [cx + k2 * (reach - 34), s + 50],
    [cx + k2 * (reach - 16), s + 70],
    [cx + k2 * 8, s + deep],
    [cx + k2 * nw * 0.9, s + 14],
  ];
  if (f.clothes === 'tee') {
    put(body(60), 0.16, folds);
    ops.push({
      op: 'lines',
      lines: [
        {
          pts: curve([
            [cx - nw * 1.56, s - 32],
            [cx - nw * 1.05, s + 78],
            [cx + nw * 1.05, s + 78],
            [cx + nw * 1.56, s - 32],
          ]),
          w: 2.2,
          d: 0.6,
        },
      ],
    });
  } else if (f.clothes === 'turtle') {
    put(body(10, 1.1), 0.5, folds);
    const tube: Pt[] = [
      [cx - nw * 1.1, s - 92],
      ...curve([
        [cx - nw * 1.1, s - 92],
        [cx - nw * 0.4, s - 64],
        [cx + nw * 0.4, s - 64],
        [cx + nw * 1.1, s - 92],
      ]),
      [cx + nw * 1.3, s - 6],
      ...curve([
        [cx + nw * 1.3, s - 6],
        [cx + nw * 0.4, s + 26],
        [cx - nw * 0.4, s + 26],
        [cx - nw * 1.3, s - 6],
      ]),
    ];
    put(
      tube,
      0.5,
      Array.from({ length: 17 }, (_, i): Line => {
        const x = lerp(-1.05, 1.05, i / 16);
        return {
          pts: [
            [cx + nw * x, s - 88 + (1 - x * x) * 24],
            [cx + nw * x * 1.18, s + (1 - x * x) * 22],
          ],
          w: 2.2,
          d: 0.55,
        };
      }),
      false,
    );
  } else if (f.clothes === 'hoodie') {
    put(body(64), 0.34, folds);
    for (const q of [-1, 1] as const)
      put(
        [
          ...curve([
            [cx + q * nw * 1.05, s - 74],
            [cx + q * nw * 2.1, s - 58],
            [cx + q * nw * 2.2, s + 20],
            [cx + q * 10, s + 74],
          ]),
          ...curve([
            [cx + q * 10, s + 74],
            [cx + q * nw * 0.8, s + 30],
            [cx + q * nw * 1.1, s - 10],
            [cx + q * nw * 1.05, s - 74],
          ]),
        ],
        0.4,
        [],
      );
    ops.push({
      op: 'lines',
      lines: [-1, 1].map((q) => ({
        pts: curve([
          [cx + q * 24, s + 60],
          [cx + q * 30, s + 74],
          [cx + q * 26, FACE_H - 16],
          [cx + q * 30, FACE_H],
        ]),
        w: 5,
        d: 0.85,
      })),
    });
  } else {
    put(body(92), f.clothes === 'shirt' ? 0.08 : 0.06, folds);
    ops.push({
      op: 'lines',
      lines: [
        {
          pts: [
            [cx, s + 44],
            [cx, FACE_H],
          ],
          w: 2.2,
          d: 0.6,
        },
      ],
    });
    if (f.clothes === 'suit')
      put(
        [
          [cx - 17, s + 22],
          [cx + 17, s + 22],
          [cx + 12, s + 44],
          [cx + 24, FACE_H + 4],
          [cx - 24, FACE_H + 4],
          [cx - 12, s + 44],
        ],
        0.74,
        [
          {
            pts: [
              [cx - 12, s + 44],
              [cx + 12, s + 44],
            ],
            w: 2,
            d: 1,
          },
        ],
        false,
      );
    for (const q of [-1, 1] as const)
      put(
        [
          [cx + q * nw * 1.1, s - 66],
          [cx + q * nw * 1.62, s - 30],
          [cx + q * (nw * 0.9 + 14), s + 58],
          [cx + q * 6, s + 24],
        ],
        0.05,
        [],
        false,
      );
    if (f.clothes === 'suit' || f.clothes === 'coat') {
      const tone = f.clothes === 'suit' ? 0.66 : 0.52;
      for (const q of [-1, 1] as const) {
        put(
          [
            ...curve(
              [
                [cx + q * nw * 1.5, s - 40],
                [cx + q * 250, s],
                [cx + q * 364, s + 30],
                [cx + q * 380, FACE_H + 4],
              ],
              14,
            ),
            [cx + q * 40, FACE_H + 4],
            [cx + q * nw * 1.0, s + 36],
          ],
          tone,
          [fold(cx + q * 236, s + 44, q * 26)],
        );
        put(
          f.clothes === 'coat'
            ? [
                [cx + q * nw * 1.24, s - 98],
                [cx + q * nw * 2.05, s - 62],
                [cx + q * nw * 2.5, s + 50],
                [cx + q * nw * 1.5, s + 74],
                [cx + q * 44, FACE_H],
                [cx + q * nw * 1.0, s + 20],
              ]
            : lapel(q, nw * 2.1, 92),
          tone + 0.08,
          [],
        );
      }
    }
  }
  void r;
}
