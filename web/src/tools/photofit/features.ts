/** 五官、皺紋、疤痣、鬍子 */
import type { Shape } from '@/core/vector';
import { circle, type Pt, type Random } from '@/core/vector/kit';
import { bez, blob, curve, ink, k, type Line, lerp, type Op, oval, poly, thick } from './geometry';
import type { Cubic } from './hair';
import type { Face } from './model';

/* ---------- 五官 ---------- */
export function eye(
  f: Face,
  ops: Op[],
  { x, y, s, a, r, face }: { x: number; y: number; s: 1 | -1; a: number; r: Random; face: string },
) {
  const open = {
    almond: 0.46,
    round: 0.62,
    narrow: 0.27,
    hooded: 0.38,
    droopy: 0.44,
    single: 0.35,
    sleepy: 0.27,
  }[f.eyes];
  const o = a * open;
  const tilt = a * (k(f.eyeTilt, -0.32, 0.36) + (f.eyes === 'droopy' ? -0.24 : 0));
  const I: Pt = [x - s * a, y + a * 0.07];
  const O: Pt = [x + s * a, y - tilt];
  const up: Cubic = [
    I,
    [x - s * a * 0.5, y - o * 1.32],
    [x + s * a * 0.42, y - o * 1.28 - tilt * 0.4],
    O,
  ];
  const low: Cubic = [
    I,
    [x - s * a * 0.4, y + o * 0.72],
    [x + s * a * 0.5, y + o * 0.86 - tilt * 0.4],
    O,
  ];
  const [u, l] = [curve(up, 18), curve(low, 18)];
  const hole = poly([...u, ...[...l].reverse()]);
  ops.push({ op: 'set', shapes: [blob(hole, 1)], tone: 0.07 });
  const ir = a * 0.49;
  const iy = y - o * 0.27 - tilt * 0.2;
  ops.push({
    op: 'dark',
    blur: 1.2,
    inside: hole,
    shapes: [
      circle(x, iy, ir, { fill: ink, opacity: 0.6 }),
      circle(x, iy, ir * 0.48, { fill: ink, opacity: 1 }),
    ],
  });
  ops.push({ op: 'dark', blur: 5, inside: hole, shapes: [thick(u, o * 0.75, 0.62)] });
  ops.push({
    op: 'lines',
    inside: hole,
    lines: [
      {
        pts: Array.from(
          { length: 22 },
          (_, i) => [x + Math.cos(i * 0.3) * ir, iy + Math.sin(i * 0.3) * ir] as Pt,
        ),
        w: 3,
        d: 0.95,
      },
      ...Array.from({ length: 13 }, (_, i): Line => {
        const g = (i / 13) * Math.PI * 2;
        return {
          pts: [
            [x + Math.cos(g) * ir * 0.5, iy + Math.sin(g) * ir * 0.5],
            [x + Math.cos(g) * ir * 0.92, iy + Math.sin(g) * ir * 0.92],
          ],
          w: 1.4,
          d: 0.5,
        };
      }),
      ...[0, 1, 2, 3].map(
        (i): Line => ({
          pts: Array.from(
            { length: 12 },
            (_, j) =>
              [
                x + Math.cos(j * 0.6) * ir * (0.08 + i * 0.1),
                iy + Math.sin(j * 0.6) * ir * (0.08 + i * 0.1),
              ] as Pt,
          ),
          w: 3,
          d: 1,
        }),
      ),
    ],
  });
  ops.push({
    op: 'light',
    blur: 0.8,
    inside: hole,
    shapes: [circle(x - ir * 0.34, iy - ir * 0.3, ir * 0.2, { fill: ink, opacity: 1 })],
  });
  const lines: Line[] = [
    { pts: u, w: 4.6, d: 1 },
    { pts: u.slice(4).map(([p, q]) => [p, q - 2] as Pt), w: 3.4, d: 0.95 },
    { pts: l.slice(3), w: 1.9, d: 0.5 },
  ];
  /* 雙眼皮的線 */
  const fold = {
    almond: 0.24,
    round: 0.28,
    narrow: 0.17,
    hooded: 0.1,
    droopy: 0.24,
    single: 0,
    sleepy: 0.42,
  }[f.eyes];
  if (fold)
    lines.push({
      pts: curve([
        [I[0] + s * a * 0.12, I[1] - o * 0.8 - a * fold * 0.4],
        [x - s * a * 0.4, y - o * 1.36 - a * fold],
        [x + s * a * 0.5, y - o * 1.3 - a * fold - tilt * 0.4],
        [O[0] + s * a * 0.1, O[1] - a * fold * 0.5],
      ]),
      w: 2.2,
      d: f.eyes === 'hooded' ? 0.85 : 0.6,
    });
  for (let i = 0; i < 9; i++) {
    const [p, q] = u[7 + i]!;
    const g = lerp(0.1, 0.9, i / 8);
    lines.push({
      pts: [
        [p, q],
        [p + s * a * 0.16 * g + s * r.range(0, 2), q - a * r.range(0.1, 0.19)],
      ],
      w: 1.9,
      d: 0.85,
      taper: true,
    });
  }
  ops.push({ op: 'lines', lines, inside: face });
}
export function brows(
  f: Face,
  ops: Op[],
  {
    X,
    y,
    gap,
    a,
    dark,
    r,
  }: { X: (x: number) => number; y: number; gap: number; a: number; dark: number; r: Random },
) {
  const t =
    { natural: 1, straight: 1.02, arched: 0.88, thin: 0.42, bushy: 1.65, joined: 1.35 }[f.brows] *
    k(f.browThick, 0.6, 1.45) *
    13;
  const arch = { natural: 11, straight: 1, arched: 25, thin: 15, bushy: 8, joined: 5 }[f.brows];
  const tilt = k(f.browTilt, -17, 25);
  const lines: Line[] = [];
  const shapes: Shape[] = [];
  for (const s of [-1, 1] as const) {
    const [i, o] = [
      X(gap * s) - s * a * (f.brows === 'joined' ? 1.55 : 1.12),
      X(gap * s) + s * a * 1.42,
    ];
    /* 眉頭低、眉尾高是往上揚 */
    const c: Cubic = [
      [i, y + tilt * 0.75],
      [lerp(i, o, 0.33), y - arch * 0.7 + tilt * 0.2],
      [lerp(i, o, 0.66), y - arch * 1.45 - tilt * 0.5],
      [o, y + 7 - tilt * 0.55],
    ];
    const mid = curve(c, 40);
    const half = (u: number) =>
      t * 0.5 * (u < 0.12 ? 0.6 + u * 3.3 : u > 0.55 ? 1 - ((u - 0.55) / 0.45) * 0.86 : 1);
    shapes.push(
      blob(
        poly([
          ...mid.map(([p, q], n) => [p, q - half(n / 40)] as Pt),
          ...[...mid].reverse().map(([p, q], n) => [p, q + half(1 - n / 40)] as Pt),
        ]),
        dark * 0.6,
      ),
    );
    for (let n = 0; n < 64; n++) {
      const u = r.next() ** 0.9;
      const [p, q] = bez(c, u);
      const h = half(u);
      const from = r.signed() * h;
      lines.push({
        pts: [
          [p, q + from + h * 0.25],
          [p + s * r.range(8, 17), q + from - h * (u < 0.35 ? 0.9 : 0.1) + r.signed() * 2],
        ],
        w: r.range(1.5, 2.7),
        d: Math.min(1, dark * r.range(0.8, 1.1)),
        taper: true,
      });
    }
  }
  ops.push({ op: 'dark', shapes, blur: 3 }, { op: 'lines', lines });
}
export function nose(
  f: Face,
  ops: Op[],
  {
    cx,
    ey,
    noseY,
    noseW,
    bend,
  }: { cx: number; ey: number; noseY: number; noseW: number; bend: number },
) {
  const drop = { straight: 0, button: -9, hooked: 13, broad: 2, thin: 3, broken: 2 }[f.nose];
  const tip = noseY + drop;
  ops.push({
    op: 'dark',
    blur: 2,
    shapes: [
      oval(cx - noseW * 0.44, noseY + 3, noseW * 0.24, 6, 0.85, -12),
      oval(cx + noseW * 0.44, noseY + 3, noseW * 0.24, 6, 0.95, 12),
    ],
  });
  const lines: Line[] = [
    {
      pts: curve([
        [cx - noseW * 0.4, noseY + 2],
        [cx - noseW * 0.2, tip + 11],
        [cx + noseW * 0.2, tip + 11],
        [cx + noseW * 0.4, noseY + 2],
      ]),
      w: 2.6,
      d: 0.72,
    },
  ];
  for (const s of [-1, 1] as const) {
    const w = noseW * s;
    lines.push(
      {
        pts: curve([
          [cx + w * 0.72, noseY + 6],
          [cx + w * 1.12, noseY + 7],
          [cx + w * 1.14, noseY - 21],
          [cx + w * 0.8, noseY - 29],
        ]),
        w: 3,
        d: s > 0 ? 0.85 : 0.7,
      },
      {
        pts: curve([
          [cx + w * 0.26, noseY + 6],
          [cx + w * 0.4, noseY - 5],
          [cx + w * 0.6, noseY - 4],
          [cx + w * 0.68, noseY + 5],
        ]),
        w: 3.2,
        d: 0.95,
      },
    );
  }
  lines.push({
    pts: curve([
      [cx + noseW * 0.6, ey - 22],
      [cx + noseW * 0.34, ey + 20],
      [cx + noseW * 0.42 + bend * 1.6, lerp(ey, noseY, 0.55)],
      [cx + noseW * 0.52, noseY - 40],
    ]),
    w: 1.9,
    d: 0.38,
  });
  if (f.nose === 'hooked')
    lines.push({
      pts: curve([
        [cx + 6, lerp(ey, noseY, 0.3)],
        [cx + 15, lerp(ey, noseY, 0.42)],
        [cx + 13, lerp(ey, noseY, 0.56)],
        [cx + 8, lerp(ey, noseY, 0.7)],
      ]),
      w: 2.4,
      d: 0.6,
    });
  if (f.nose === 'broken')
    lines.push({
      pts: curve([
        [cx - 4, ey + 8],
        [cx + 20, lerp(ey, noseY, 0.4)],
        [cx + 18, lerp(ey, noseY, 0.55)],
        [cx - 6, lerp(ey, noseY, 0.78)],
      ]),
      w: 2.6,
      d: 0.6,
    });
  if (f.nose === 'button')
    lines.push({
      pts: curve([
        [cx - 13, tip - 17],
        [cx - 7, tip - 26],
        [cx + 7, tip - 26],
        [cx + 13, tip - 17],
      ]),
      w: 1.5,
      d: 0.3,
    });
  ops.push({ op: 'lines', lines });
}
export function mouth(
  f: Face,
  ops: Op[],
  { cx, y, half, skin, face }: { cx: number; y: number; half: number; skin: number; face: string },
) {
  const t =
    k(f.lipT, 0.55, 1.5) *
    ({ plain: 1, thin: 0.5, full: 1.45, bow: 1.12, open: 1.05, smirk: 0.86 } as const)[f.mouth];
  const lift = k(f.mouthCurve, 17, -19);
  const [L, R]: [Pt, Pt] = [
    [cx - half, y + lift + (f.mouth === 'smirk' ? 6 : 0)],
    [cx + half * (f.mouth === 'smirk' ? 1.1 : 1), y + lift - (f.mouth === 'smirk' ? 17 : 0)],
  ];
  const bow = f.mouth === 'bow' ? 8 : 4;
  const topH = 12 * t;
  const lowH = 19 * t;
  const gapH = f.mouth === 'open' ? 13 : 0;
  const mid = [
    ...curve([L, [cx - half * 0.5, y - 2], [cx - 14, y + 2], [cx, y + 3]], 10),
    ...curve([[cx, y + 3], [cx + 14, y + 2], [cx + half * 0.5, y - 2], R], 10).slice(1),
  ];
  const upper = [
    ...curve(
      [L, [cx - half * 0.55, y - topH * 0.8], [cx - 20, y - topH - bow], [cx - 11, y - topH - bow]],
      10,
    ),
    ...curve(
      [
        [cx - 11, y - topH - bow],
        [cx - 5, y - topH - bow],
        [cx - 4, y - topH + 1],
        [cx, y - topH + 1],
      ],
      5,
    ).slice(1),
    ...curve(
      [
        [cx, y - topH + 1],
        [cx + 4, y - topH + 1],
        [cx + 5, y - topH - bow],
        [cx + 11, y - topH - bow],
      ],
      5,
    ).slice(1),
    ...curve(
      [[cx + 11, y - topH - bow], [cx + 20, y - topH - bow], [cx + half * 0.55, y - topH * 0.8], R],
      10,
    ).slice(1),
  ];
  const lower = [
    ...curve(
      [
        L,
        [cx - half * 0.55, y + lowH * 0.7 + gapH],
        [cx - half * 0.3, y + lowH + 4 + gapH],
        [cx, y + lowH + 4 + gapH],
      ],
      10,
    ),
    ...curve(
      [
        [cx, y + lowH + 4 + gapH],
        [cx + half * 0.3, y + lowH + 4 + gapH],
        [cx + half * 0.55, y + lowH * 0.7 + gapH],
        R,
      ],
      10,
    ).slice(1),
  ];
  const under = mid.map(
    ([p, q], i) => [p, q + gapH * Math.sin((i / (mid.length - 1)) * Math.PI)] as Pt,
  );
  const top = poly([...upper, ...[...mid].reverse()]);
  const low = poly([...under, ...[...lower].reverse()]);
  ops.push({ op: 'dark', blur: 1.6, inside: face, shapes: [blob(top, 0.42), blob(low, 0.22)] });
  if (gapH) {
    const hole = poly([...mid, ...[...under].reverse()]);
    ops.push({ op: 'set', shapes: [blob(hole, 1)], tone: 0.92 });
    ops.push({ op: 'light', blur: 1, inside: hole, shapes: [oval(cx, y + 3, half * 0.5, 5, 0.8)] });
  }
  ops.push({
    op: 'light',
    blur: 5,
    inside: low,
    shapes: [oval(cx - 8, y + lowH * 0.55 + gapH, half * 0.34, 4 * t, 0.6)],
  });
  void skin;
  ops.push({
    op: 'lines',
    lines: [
      { pts: mid, w: 3.8, d: 1 },
      { pts: mid.slice(3, -3).map(([p, q]) => [p, q + 1.5] as Pt), w: 2.6, d: 0.8 },
      { pts: upper, w: 1.7, d: 0.45 },
      { pts: lower.slice(5, -5), w: 2.2, d: 0.55 },
      {
        pts: [
          [L[0] - 4, L[1] - 3],
          [L[0] + 3, L[1] + 5],
        ],
        w: 3,
        d: 0.75,
      },
      {
        pts: [
          [R[0] + 4, R[1] - 3],
          [R[0] - 3, R[1] + 5],
        ],
        w: 3,
        d: 0.8,
      },
      ...Array.from({ length: 11 }, (_, i): Line => {
        const p = lerp(cx - half * 0.6, cx + half * 0.6, i / 10);
        return {
          pts: [
            [p, y + 5 + gapH],
            [p + (p - cx) * 0.05, y + 5 + gapH + lowH * 0.5],
          ],
          w: 1.2,
          d: 0.35,
          taper: true,
        };
      }),
    ],
  });
}
export interface Spots {
  X: (x: number) => number;
  Y: (y: number) => number;
  cx: number;
  W: number;
}
export function wrinkles(
  ops: Op[],
  old: number,
  o: Spots & {
    ey: number;
    gap: number;
    a: number;
    noseY: number;
    noseW: number;
    mouthY: number;
    half: number;
    browY: number;
  },
) {
  const { X, Y, cx, ey, gap, a, noseY, noseW, mouthY, half, browY } = o;
  if (old < 0.12) return;
  const lines: Line[] = [];
  const add = (c: Cubic, at: number, w = 2, d = 0.7) => {
    const s = Math.min(1, Math.max(0, (old - at) / 0.45));
    if (s > 0) lines.push({ pts: curve(c), w: w * (0.6 + s * 0.6), d: d * s, taper: true });
  };
  for (const s of [-1, 1] as const) {
    /* 法令紋、嘴角、眼袋、魚尾紋、眉間 */
    add(
      [
        [cx + s * noseW * 1.16, noseY - 16],
        [cx + s * (noseW + 30), noseY + 10],
        [cx + s * (half + 14), mouthY - 26],
        [cx + s * (half + 17), mouthY + 4],
      ],
      0.14,
      2.4,
    );
    add(
      [
        [cx + s * (half + 9), mouthY + 12],
        [cx + s * (half + 15), mouthY + 28],
        [cx + s * (half + 10), mouthY + 44],
        [cx + s * (half + 3), mouthY + 58],
      ],
      0.5,
    );
    add(
      [
        [X(gap * s) - s * a * 0.95, ey + a * 0.45],
        [X(gap * s) - s * a * 0.4, ey + a * 0.95],
        [X(gap * s) + s * a * 0.4, ey + a * 0.98],
        [X(gap * s) + s * a * 0.95, ey + a * 0.55],
      ],
      0.26,
      2,
    );
    for (const q of [-0.35, 0, 0.35])
      add(
        [
          [X(gap * s) + s * a * 1.14, ey + a * q * 0.5],
          [X(gap * s) + s * a * 1.3, ey + a * q * 0.8],
          [X(gap * s) + s * a * 1.46, ey + a * q * 1.1],
          [X(gap * s) + s * a * 1.62, ey + a * q * 1.6],
        ],
        0.36,
        1.7,
      );
    add(
      [
        [cx + s * 11, browY + 26],
        [cx + s * 14, browY + 10],
        [cx + s * 11, browY - 6],
        [cx + s * 8, browY - 18],
      ],
      0.4,
      2.3,
    );
    add(
      [
        [X(s * 0.8), Y(0.36)],
        [X(s * 0.78), Y(0.5)],
        [X(s * 0.68), Y(0.62)],
        [X(s * 0.58), Y(0.72)],
      ],
      0.55,
      1.8,
      0.5,
    );
  }
  [-0.42, -0.53, -0.64].forEach((y, i) => {
    add(
      [
        [X(-0.56), Y(y)],
        [X(-0.2), Y(y - 0.05)],
        [X(0.2), Y(y + 0.02)],
        [X(0.56), Y(y - 0.02)],
      ],
      0.3 + i * 0.13,
      2,
      0.62,
    );
  });
  ops.push({ op: 'lines', lines });
}
export function marks(
  f: Face,
  ops: Op[],
  o: Spots & {
    ey: number;
    gap: number;
    a: number;
    mouthY: number;
    browY: number;
    face: string;
    r: Random;
  },
) {
  const { X, Y, cx, ey, gap, a, mouthY, browY, face, r, W } = o;
  const scar = (pts: Pt[], stitch: boolean, w = 7) => {
    ops.push({ op: 'light', blur: 1.5, shapes: [thick(pts, w, 0.85)] });
    const lines: Line[] = [-1, 1].map((s) => ({
      pts: pts.map(([x, y]) => [x + s * w * 0.55, y] as Pt),
      w: 2,
      d: 0.8,
    }));
    if (stitch)
      for (let i = 0; i < pts.length - 1; i += 2) {
        const [p, q] = [pts[i]!, pts[i + 1]!];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const [nx, ny] = [(-(q[1] - p[1]) / len) * 15, ((q[0] - p[0]) / len) * 15];
        lines.push({
          pts: [
            [p[0] - nx, p[1] - ny],
            [p[0] + nx, p[1] + ny],
          ],
          w: 2.6,
          d: 0.95,
        });
      }
    ops.push({ op: 'lines', lines });
  };
  const has = (m: Face['marks'][number]) => f.marks.includes(m);
  if (has('scarBrow'))
    scar(
      curve(
        [
          [X(gap) + a * 0.2, browY - 34],
          [X(gap) + a * 0.3, browY - 10],
          [X(gap) + a * 0.42, browY + 12],
          [X(gap) + a * 0.62, ey - a * 0.55],
        ],
        8,
      ),
      false,
      8,
    );
  if (has('scarCheek'))
    scar(
      curve(
        [
          [X(-0.72), Y(0.22)],
          [X(-0.62), Y(0.36)],
          [X(-0.5), Y(0.46)],
          [X(-0.42), Y(0.66)],
        ],
        12,
      ),
      false,
      8,
    );
  if (has('scarLip'))
    scar(
      curve(
        [
          [cx + 32, mouthY - 34],
          [cx + 28, mouthY - 16],
          [cx + 32, mouthY + 4],
          [cx + 24, mouthY + 28],
        ],
        8,
      ),
      false,
      6,
    );
  if (has('scarHead'))
    scar(
      curve(
        [
          [X(-0.42), Y(-0.62)],
          [X(-0.3), Y(-0.52)],
          [X(-0.16), Y(-0.5)],
          [X(-0.04), Y(-0.36)],
        ],
        10,
      ),
      false,
      7,
    );
  if (has('stitches'))
    scar(
      curve(
        [
          [X(0.36), Y(0.36)],
          [X(0.52), Y(0.44)],
          [X(0.64), Y(0.46)],
          [X(0.8), Y(0.4)],
        ],
        12,
      ),
      true,
      5,
    );
  if (has('burn')) {
    ops.push({
      op: 'dark',
      blur: 6,
      inside: face,
      shapes: Array.from({ length: 16 }, () =>
        oval(
          X(0.66 + r.signed() * 0.26),
          Y(-0.1 + r.next() * 0.62),
          r.range(9, 30),
          r.range(7, 22),
          0.42,
          r.signed() * 90,
        ),
      ),
    });
    ops.push({
      op: 'lines',
      inside: face,
      lines: Array.from({ length: 34 }, (): Line => {
        const [x, y] = [X(0.68 + r.signed() * 0.3), Y(-0.12 + r.next() * 0.68)];
        return {
          pts: Array.from(
            { length: 6 },
            (_, i) => [x + i * 6 * r.range(0.6, 1.2), y + r.signed() * 9] as Pt,
          ),
          w: r.range(1.4, 2.6),
          d: r.range(0.4, 0.8),
        };
      }),
    });
  }
  const mole = (x: number, y: number, s = 5.4) =>
    ops.push(
      { op: 'set', shapes: [circle(x, y, s, { fill: ink })], tone: 0.95 },
      {
        op: 'lines',
        lines: [
          {
            pts: Array.from(
              { length: 12 },
              (_, i) => [x + Math.cos(i * 0.6) * s * 0.5, y + Math.sin(i * 0.6) * s * 0.5] as Pt,
            ),
            w: 5,
            d: 1,
          },
        ],
      },
    );
  if (has('moleEye')) mole(X(gap) + a * 0.3, ey + a * 1.05, 4.4);
  if (has('moleMouth')) mole(cx - W * 0.36, mouthY + 26);
  if (has('moleCheek')) mole(X(0.52), Y(0.36));
  if (has('freckles'))
    ops.push({
      op: 'lines',
      inside: face,
      lines: Array.from({ length: 58 }, (): Line => {
        const s = r.next() < 0.5 ? -1 : 1;
        const [x, y] = [cx + s * r.range(8, W * 0.76), Y(0.13 + r.next() * 0.22)];
        return {
          pts: [
            [x, y],
            [x + 1.6, y + 1.2],
          ],
          w: r.range(2.4, 4.4),
          d: r.range(0.3, 0.6),
        };
      }),
    });
}
export function beard(
  f: Face,
  ops: Op[],
  o: Spots & {
    noseY: number;
    noseW: number;
    mouthY: number;
    half: number;
    jaw: number;
    chin: number;
    D: number;
    dark: number;
    face: string;
    r: Random;
  },
) {
  if (f.beard === 'none') return;
  const { X, Y, cx, noseY, mouthY, half, jaw, chin, W, dark, face, r } = o;
  const kind = f.beard;
  /* 下半臉的範圍：從鬢角沿著下顎，中間挖掉嘴巴 */
  const inner = kind === 'chinstrap' ? 0.2 : kind === 'stubble' ? 0.55 : 0.46;
  const zone = (long: number): Pt[] => [
    ...curve(
      [
        [X(-0.99), Y(0.12)],
        [X(-0.97), Y(0.4)],
        [X(-jaw - 0.03), Y(0.72)],
        [X(-chin), Y(1.0 + long * 0.3)],
      ],
      12,
    ),
    ...curve(
      [
        [X(-chin), Y(1.0 + long * 0.3)],
        [X(-chin * 0.4), Y(1.05 + long)],
        [X(chin * 0.4), Y(1.05 + long)],
        [X(chin), Y(1.0 + long * 0.3)],
      ],
      10,
    ),
    ...curve(
      [
        [X(chin), Y(1.0 + long * 0.3)],
        [X(jaw + 0.03), Y(0.72)],
        [X(0.97), Y(0.4)],
        [X(0.99), Y(0.12)],
      ],
      12,
    ),
    ...curve(
      [
        [X(0.93), Y(0.14)],
        [X(0.93 - inner * 0.4), Y(0.5)],
        [X(0.8 - inner), Y(0.46)],
        [cx + half * 0.5, kind === 'chinstrap' ? Y(0.84) : noseY + 14],
      ],
      12,
    ),
    ...curve(
      [
        [cx - half * 0.5, kind === 'chinstrap' ? Y(0.84) : noseY + 14],
        [X(-0.8 + inner), Y(0.46)],
        [X(-0.93 + inner * 0.4), Y(0.5)],
        [X(-0.93), Y(0.14)],
      ],
      12,
    ),
  ];
  const lip: Pt[] = curve(
    [
      [cx - half * 1.02, mouthY],
      [cx - half * 0.5, mouthY - 25],
      [cx + half * 0.5, mouthY - 25],
      [cx + half * 1.02, mouthY],
    ],
    12,
  ).concat(
    curve(
      [
        [cx + half * 1.02, mouthY],
        [cx + half * 0.5, mouthY + 37],
        [cx - half * 0.5, mouthY + 37],
        [cx - half * 1.02, mouthY],
      ],
      12,
    ),
  );
  const inside = (pts: readonly Pt[], x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [[ax, ay], [bx, by]] = [pts[i]!, pts[j]!];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  };
  const stache = (s: 1 | -1, curl: boolean): Pt[] =>
    curl
      ? [
          ...curve(
            [
              [cx, noseY + 13],
              [cx + s * half * 0.5, noseY + 9],
              [cx + s * half * 1.1, mouthY - 8],
              [cx + s * half * 1.5, mouthY - 38],
            ],
            12,
          ),
          ...curve(
            [
              [cx + s * half * 1.5, mouthY - 38],
              [cx + s * half * 1.25, mouthY + 6],
              [cx + s * half * 0.5, mouthY - 2],
              [cx, mouthY - 13],
            ],
            12,
          ),
        ]
      : [
          ...curve(
            [
              [cx, noseY + 13],
              [cx + s * half * 0.4, noseY + 11],
              [cx + s * half * 0.95, mouthY - 20],
              [cx + s * half * 1.2, mouthY + 19],
            ],
            12,
          ),
          ...curve(
            [
              [cx + s * half * 1.2, mouthY + 19],
              [cx + s * half * 0.8, mouthY - 1],
              [cx + s * half * 0.4, mouthY - 7],
              [cx, mouthY - 11],
            ],
            12,
          ),
        ];
  const areas: Pt[][] = [];
  if (['stubble', 'chinstrap', 'full', 'long'].includes(kind))
    areas.push(zone(kind === 'long' ? 0.95 : kind === 'full' ? 0.13 : 0));
  if (['mustache', 'goatee', 'full', 'long'].includes(kind))
    areas.push(stache(-1, false), stache(1, false));
  if (kind === 'handlebar') areas.push(stache(-1, true), stache(1, true));
  if (kind === 'goatee')
    areas.push([
      ...curve(
        [
          [cx - half * 0.62, mouthY + 26],
          [X(-0.42), Y(0.84)],
          [X(-0.3), Y(1.12)],
          [cx, Y(1.24)],
        ],
        12,
      ),
      ...curve(
        [
          [cx, Y(1.24)],
          [X(0.3), Y(1.12)],
          [X(0.42), Y(0.84)],
          [cx + half * 0.62, mouthY + 26],
        ],
        12,
      ),
    ]);
  const stubble = kind === 'stubble';
  ops.push({
    op: 'dark',
    blur: stubble ? 12 : 5,
    inside: stubble ? face : undefined,
    shapes: areas.map((p) => blob(poly(p), stubble ? 0.24 : dark * 0.62)),
  });
  if (!stubble && kind !== 'chinstrap' && areas.length > 1)
    ops.push({
      op: 'light',
      blur: 4,
      shapes: [
        blob(
          poly(lip.map(([x, y]) => [x, y + 6] as Pt)),
          kind === 'mustache' || kind === 'handlebar' ? 0 : 0.4,
        ),
      ],
    });
  const lines: Line[] = [];
  for (const p of areas) {
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const n = Math.round(((x1 - x0) * (y1 - y0)) / (stubble ? 95 : 52));
    const whisker = p === areas[0] && ['stubble', 'chinstrap', 'full', 'long'].includes(kind);
    for (let i = 0; i < n; i++) {
      const [x, y] = [lerp(x0, x1, r.next()), lerp(y0, y1, r.next())];
      if (!inside(p, x, y)) continue;
      if (whisker && inside(lip, x, y)) continue;
      const s = Math.sign(x - cx) || 1;
      const side = Math.min(1, Math.abs(x - cx) / (W * 0.7));
      const len = stubble
        ? r.range(3, 6)
        : kind === 'long' && y > Y(0.95)
          ? r.range(26, 54)
          : r.range(10, 21);
      /* 上唇的往兩邊、其他往下 */
      const a =
        whisker || kind === 'goatee'
          ? Math.PI / 2 - s * side * 0.45
          : Math.PI / 2 - s * (0.95 + side * 0.2);
      const g = a + r.signed() * 0.3;
      lines.push({
        pts: [
          [x, y],
          [x + Math.cos(g) * len * 0.5 + r.signed(), y + Math.sin(g) * len * 0.5],
          [x + Math.cos(g + r.signed() * 0.3) * len, y + Math.sin(g) * len],
        ],
        w: stubble ? 1.6 : r.range(1.3, 2.4),
        d: Math.min(1, dark * r.range(0.65, 1.15)),
        taper: !stubble,
      });
    }
  }

  ops.push({ op: 'lines', lines });
}
