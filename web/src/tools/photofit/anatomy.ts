/**
 * 一張臉 → 照順序做的步驟：先蓋住（set）、上陰影（dark）、提亮（light）、畫線（lines）。純資料，不碰畫布。
 * 座標是 900 × 1120；x 以半個臉寬、y 以「眼睛到下巴」「眼睛到頭頂」為單位換算。
 */
import { circle, createRandom, type Pt, smooth } from '@/core/vector/kit';
import { beard, brows, eye, marks, mouth, nose, wrinkles } from './features';
import {
  bez,
  blob,
  curve,
  FACE_H,
  FACE_W,
  ink,
  k,
  type Line,
  lerp,
  type Op,
  oval,
  poly,
  thick,
} from './geometry';
import { type Cubic, type Hair, hairOf, type Lock } from './hair';
import type { Face } from './model';
import { clothes, glasses, hat } from './wear';

export interface Anatomy {
  ops: Op[];
  /** 臉的輪廓 */
  face: string;
  /** 條狀拼臉切在哪裡（y） */
  cuts: number[];
  at: { eye: number; nose: number; mouth: number; chin: number; top: number };
}
export function anatomyOf(f: Face, seed: number): Anatomy {
  const r = createRandom(`fit-${seed}`);
  const cx = FACE_W / 2;
  const ey = 545;
  const W = 200 * k(f.faceW, 0.84, 1.16);
  const D = 312 * k(f.faceL, 0.84, 1.16);
  const U = 268;
  const X = (x: number) => cx + x * W;
  const Y = (y: number) => ey + y * (y < 0 ? U : D);
  const P = (x: number, y: number): Pt => [X(x), Y(y)];
  const px = (c: Cubic): Cubic => c.map(([x, y]) => P(x, y)) as unknown as Cubic;
  const ops: Op[] = [];
  const old = f.age / 100;
  const skin = k(f.skin, 0.02, 0.5);
  const dark = k(f.hairTone, 0.12, 0.92);

  /* ---- 輪廓 ---- */
  const jaw = k(f.jaw, 0.6, 0.94);
  const chin = k(f.chin, 0.2, 0.5);
  const right: [number, number][] = [
    [0.34, -0.985],
    [0.68, -0.84],
    [0.92, -0.52],
    [0.99, -0.2],
    [1.0, 0.06],
    [0.985, 0.3],
    [lerp(0.97, jaw, 0.62), 0.54],
    [lerp(jaw, chin, 0.2), 0.77],
    [lerp(jaw, chin, 0.72), 0.925],
    [chin * 0.62, 1.0],
  ];
  const outline: Pt[] = [
    P(0, -1),
    ...right.map(([x, y]) => P(x, y)),
    P(0, 1.01),
    ...[...right].reverse().map(([x, y]) => P(-x, y)),
  ];
  const face = smooth(outline, true);
  const jawLine = (s: 1 | -1): Pt[] => {
    const pts = [[1.0, 0.06], ...right.slice(5), [0, 1.01]].map(([x, y]) => P(x! * s, y!));
    /* 用 smooth 同一種圓滑：在點之間補中間點 */
    return pts.flatMap((p, i) => {
      const q = pts[i + 1];
      if (!q) return [p];
      const [a, b] = [pts[i - 1] ?? p, pts[i + 2] ?? q];
      return Array.from({ length: 6 }, (_, j): Pt => {
        const t = j / 6;
        const c = (i2: 0 | 1) =>
          0.5 *
          (2 * p[i2] +
            (q[i2] - a[i2]) * t +
            (2 * a[i2] - 5 * p[i2] + 4 * q[i2] - b[i2]) * t * t +
            (3 * p[i2] - a[i2] - 3 * q[i2] + b[i2]) * t * t * t);
        return [c(0), c(1)];
      });
    });
  };

  /* ---- 頭髮的工具 ---- */
  const hair = hairOf(f.hair, r);
  const strand = (l: Lock, t: number, jitter: number): Pt[] => {
    const pts = l.a.map((p, i) => {
      const q = l.b[i]!;
      return P(
        lerp(p[0], q[0], t) + r.signed() * jitter,
        lerp(p[1], q[1], t) + r.signed() * jitter * 0.7,
      );
    }) as unknown as Cubic;
    const all = curve(pts, l.curl ? 30 : 13);
    const list = all.slice(0, all.length - (r.next() < 0.3 ? r.int(0, 3) : 0));
    if (!l.curl) return list;
    /* 相鄰的頭髮一起彎，才會變成一束一束的捲 */
    const at = t * 5 + r.signed() * 0.35;
    return list.map(
      ([x, y], i) => [x + Math.sin(i * 0.62 + at) * 13 * Math.min(1, i / 9), y] as Pt,
    );
  };
  const sweep = (l: Lock): string => {
    const wave = (c: Cubic, s: number) =>
      curve(px(c), 26).map(([x, y], i) =>
        l.curl ? ([x + Math.sin(i * 0.72) * 12 * Math.min(1, i / 8) * s, y] as Pt) : ([x, y] as Pt),
      );
    const [a, b] = [wave(l.a, 1), wave(l.b, 0.6)];
    const [p, q] = [a[a.length - 1]!, b[b.length - 1]!];
    /* 長頭髮的尾巴不要剪得一樣齊 */
    const n = Math.max(l.a[3][1], l.b[3][1]) > 0.3 ? Math.round(Math.abs(p[0] - q[0]) / 11) : 0;
    const ends = Array.from({ length: n }, (_, i): Pt => {
      const t = (i + 0.5) / n;
      return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) + Math.sin(i * 2.4) * 13 + (i % 2) * 22 - 8];
    });
    return poly([...a, ...ends, ...b.reverse()]);
  };
  /** 平頭、剃過的兩側：只有短短的髮根，看得到頭皮 */
  const drawShort = (locks: readonly Lock[], tone: number) => {
    if (!locks.length) return;
    const lines: Line[] = [];
    for (const l of locks)
      for (let i = 0; i < l.n; i++) {
        const [t, u] = [r.next(), r.next() * 0.95];
        const c = l.a.map((p, j) => P(lerp(p[0], l.b[j]![0], t), lerp(p[1], l.b[j]![1], t)));
        lines.push({
          pts: [bez(c as unknown as Cubic, u), bez(c as unknown as Cubic, u + 0.035)],
          w: r.range(1.3, 2.1),
          d: tone * r.range(0.6, 1),
        });
      }
    ops.push(
      {
        op: 'dark',
        shapes: [blob(locks.map(sweep).join(''), 0.24 + tone * 0.4)],
        blur: 7,
        inside: face,
      },
      { op: 'lines', lines },
    );
  };
  const drawHair = (locks: readonly Lock[], balls: Hair['backBalls'], tone: number) => {
    if (!locks.length && !balls.length) return;
    ops.push({
      op: 'set',
      shapes: [
        ...locks.map((l) => blob(sweep(l), 1)),
        ...balls.map(([x, y, s]) => circle(X(x), ey + y * U, s * W, { fill: ink })),
      ],
      tone: tone * 0.82,
    });
    const lines: Line[] = [];
    for (const l of locks)
      for (let i = 0; i <= l.n; i++)
        lines.push({
          pts: strand(l, Math.min(1, Math.max(0, i / l.n + r.signed() * 0.012)), 0.016),
          w: r.range(1.2, 2.8),
          d: Math.min(1, tone * r.range(0.62, 1.2)),
          taper: true,
        });
    for (const [x, y, s] of balls)
      for (let i = 0; i < 40 * s + 8; i++) {
        const a = r.next() * 7;
        const m = Math.sqrt(r.next()) * s * W;
        const [bx, by] = [X(x) + Math.cos(a) * m, ey + y * U + Math.sin(a) * m];
        const [size, from] = [r.range(6, 15), r.next() * 6.3];
        lines.push({
          pts: Array.from({ length: 9 }, (_, j): Pt => {
            const g = from + j * 0.5;
            return [bx + Math.cos(g) * size, by + Math.sin(g) * size];
          }),
          w: r.range(1.2, 2.4),
          d: Math.min(1, tone * r.range(0.6, 1.2)),
        });
      }
    ops.push({ op: 'lines', lines });
    /* 光澤：左上亮一塊 */
    ops.push({
      op: 'light',
      shapes: [
        oval(X(-0.42), Y(-0.86), W * 0.42, 26, 0.34, -24),
        oval(X(0.36), Y(-0.93), W * 0.26, 16, 0.2, 18),
      ],
      blur: 14,
      inside: locks.map(sweep).join('') || undefined,
    });
  };

  /* ---- 後面的頭髮、脖子、衣服 ---- */
  /* 戴帽子時，頂在頭上的頭髮不要穿出來 */
  const low = { none: -9, band: -9, fedora: -0.2, cap: -0.2, beanie: 0.3, hood: 0.3 }[f.hat];
  const shows = (l: Lock) => Math.max(l.a[3][1], l.b[3][1]) > low;
  const ballShows = (b: Hair['backBalls'][number]) => low < -1 || (low < 0 && b[1] > -0.7);
  drawHair(hair.back.filter(shows), hair.backBalls.filter(ballShows), dark * 0.95);
  const nw = W * k(f.neck, 0.44, 0.76);
  const shoulder = 1048;
  const neck = `M${cx - nw} ${Y(0.55)}C${cx - nw} ${Y(1.05)} ${cx - nw * 1.02} ${shoulder - 80} ${cx - nw * 1.5} ${shoulder - 34}L${cx - 330} ${shoulder + 40}V${FACE_H}H${cx + 330}V${shoulder + 40}L${cx + nw * 1.5} ${shoulder - 34}C${cx + nw * 1.02} ${shoulder - 80} ${cx + nw} ${Y(1.05)} ${cx + nw} ${Y(0.55)}z`;
  ops.push({ op: 'set', shapes: [blob(neck, 1)], tone: skin + 0.1 });
  ops.push({
    op: 'dark',
    shapes: [
      oval(cx + 14, Y(1.0) + 14, W * 0.82, 66, 0.62),
      blob(
        `M${cx + nw * 0.35} ${Y(0.8)}L${cx + nw * 0.55} ${shoulder}L${cx + nw * 2} ${shoulder}V${Y(0.6)}z`,
        0.4,
      ),
    ],
    blur: 20,
    inside: neck,
  });
  ops.push({
    op: 'lines',
    lines: [
      {
        pts: curve([
          [cx - nw, Y(0.86)],
          [cx - nw, Y(1.05)],
          [cx - nw * 1.02, shoulder - 80],
          [cx - nw * 1.5, shoulder - 34],
        ]),
        w: 2.4,
        d: 0.6,
      },
      {
        pts: curve([
          [cx + nw, Y(0.86)],
          [cx + nw, Y(1.05)],
          [cx + nw * 1.02, shoulder - 80],
          [cx + nw * 1.5, shoulder - 34],
        ]),
        w: 3,
        d: 0.75,
      },
      {
        pts: curve([
          [cx - nw * 0.7, Y(1.18)],
          [cx - nw * 0.5, shoulder - 70],
          [cx - 26, shoulder - 30],
          [cx - 14, shoulder - 8],
        ]),
        w: 1.6,
        d: 0.3,
      },
      {
        pts: curve([
          [cx + nw * 0.7, Y(1.18)],
          [cx + nw * 0.5, shoulder - 70],
          [cx + 26, shoulder - 30],
          [cx + 14, shoulder - 8],
        ]),
        w: 1.6,
        d: 0.35,
      },
    ],
  });
  clothes(f, ops, { cx, nw, shoulder, r });
  if (f.marks.includes('tattoo')) {
    const [tx, ty] = [cx + nw * 0.52, shoulder - 92];
    ops.push({
      op: 'lines',
      lines: [
        ...[0, 1, 2].map(
          (i): Line => ({
            pts: Array.from(
              { length: 15 },
              (_, j) =>
                [
                  tx + Math.cos(j * 0.42 + i * 2.1) * (8 + j * 1.3),
                  ty + Math.sin(j * 0.42 + i * 2.1) * (8 + j * 1.3),
                ] as Pt,
            ),
            w: 3,
            d: 0.85,
          }),
        ),
      ],
    });
  }

  /* ---- 耳朵 ---- */
  const ear = k(f.earSize, 0.76, 1.3);
  const earHidden =
    ['bob', 'long', 'longpart', 'wavy', 'afro'].includes(f.hair) || f.hat === 'hood';
  const rings: Line[] = [];
  for (const s of [-1, 1] as const) {
    const [ex, top, bot] = [X(0.96 * s), Y(-0.16 * ear), Y(0.34 * lerp(1, ear, 0.8))];
    const wide = 40 * ear * s;
    const d = `M${ex} ${top + 22}C${ex + wide * 0.5} ${top - 14} ${ex + wide * 1.25} ${top + 6} ${ex + wide * 1.1} ${lerp(top, bot, 0.42)}C${ex + wide} ${lerp(top, bot, 0.66)} ${ex + wide * 0.72} ${bot} ${ex + wide * 0.2} ${bot - 2}z`;
    if (f.marks.includes('earring') && s < 0)
      rings.push({
        pts: Array.from({ length: 16 }, (_, i): Pt => {
          const g = i * 0.42;
          return [ex + wide * 0.34 + Math.cos(g) * 11, bot + 10 + Math.sin(g) * 11];
        }),
        w: 3.6,
        d: 0.9,
      });
    if (earHidden) continue;
    ops.push({ op: 'set', shapes: [blob(d, 1)], tone: skin + (s > 0 ? 0.14 : 0.05) });
    ops.push({
      op: 'dark',
      shapes: [oval(ex + wide * 0.42, lerp(top, bot, 0.45), 12 * ear, 28 * ear, 0.5, s * 8)],
      blur: 7,
      inside: d,
    });
    ops.push({
      op: 'lines',
      lines: [
        {
          pts: [
            ...curve([
              [ex, top + 22],
              [ex + wide * 0.5, top - 14],
              [ex + wide * 1.25, top + 6],
              [ex + wide * 1.1, lerp(top, bot, 0.42)],
            ]),
            ...curve([
              [ex + wide * 1.1, lerp(top, bot, 0.42)],
              [ex + wide, lerp(top, bot, 0.66)],
              [ex + wide * 0.72, bot],
              [ex + wide * 0.2, bot - 2],
            ]).slice(1),
          ],
          w: 2.8,
          d: 0.75,
        },
        {
          pts: curve([
            [ex + wide * 0.25, top + 30],
            [ex + wide * 0.7, top + 8],
            [ex + wide * 0.95, lerp(top, bot, 0.3)],
            [ex + wide * 0.62, lerp(top, bot, 0.6)],
          ]),
          w: 2,
          d: 0.5,
        },
        {
          pts: curve([
            [ex + wide * 0.2, lerp(top, bot, 0.38)],
            [ex + wide * 0.62, lerp(top, bot, 0.4)],
            [ex + wide * 0.5, lerp(top, bot, 0.66)],
            [ex + wide * 0.22, lerp(top, bot, 0.72)],
          ]),
          w: 2,
          d: 0.55,
        },
      ],
    });
  }
  if (!earHidden) ops.push({ op: 'lines', lines: rings });

  /* ---- 臉 ---- */
  ops.push({ op: 'set', shapes: [blob(face, 1)], tone: skin });
  const hollow = k(f.cheek, 0, 0.56) + old * 0.1;
  const noseY = Y(k(f.noseL, 0.4, 0.58));
  const mouthY = lerp(noseY, Y(1), 0.4);
  const gap = k(f.eyeGap, 0.36, 0.52);
  const eyeR = W * 0.222 * k(f.eyeSize, 0.76, 1.26);
  const browY = ey - k(f.browH, 40, 78) - eyeR * 0.1;
  ops.push({
    op: 'dark',
    inside: face,
    blur: 34,
    shapes: [
      /* 光從左上來：右邊整片暗 */
      blob(
        poly([P(0.62, -1), P(0.78, -0.3), P(0.72, 0.4), P(0.42, 1.05), P(1.4, 1.1), P(1.4, -1)]),
        0.42,
      ),
      blob(poly([P(-0.95, -0.6), P(-0.92, 0.2), P(-0.75, 0.7), P(-1.3, 0.8), P(-1.3, -0.6)]), 0.3),
      oval(X(-0.68), Y(0.52), W * 0.2, D * 0.26, hollow, 20),
      oval(X(0.64), Y(0.52), W * 0.22, D * 0.28, hollow + 0.12, -20),
      oval(cx, Y(1.03), W * 0.5, 24, 0.4),
      oval(cx, Y(-0.96), W * 0.9, 30, 0.2),
    ],
  });
  /* 眼窩、鼻子旁邊、人中、下唇下面 */
  const deep = f.eyes === 'hooded' ? 0.62 : f.eyes === 'round' ? 0.26 : 0.38;
  const noseW =
    W *
    0.2 *
    k(f.noseW, 0.72, 1.36) *
    ({ straight: 1, button: 0.92, hooked: 0.96, broad: 1.28, thin: 0.74, broken: 1.06 } as const)[
      f.nose
    ];
  const bend = f.nose === 'broken' ? 13 : 0;
  ops.push({
    op: 'dark',
    inside: face,
    blur: 13,
    shapes: [
      ...([-1, 1] as const).flatMap((s) => [
        oval(X(gap * s), ey - eyeR * 0.42, eyeR * 1.28, eyeR * 0.6, deep),
        oval(X(gap * s) - s * eyeR * 0.95, ey - eyeR * 0.12, eyeR * 0.42, eyeR * 0.6, deep * 0.9),
        oval(
          X(gap * s),
          ey + eyeR * 0.92,
          eyeR * 0.85,
          eyeR * 0.2,
          0.12 + old * 0.42 + (f.eyes === 'sleepy' ? 0.2 : 0),
        ),
      ]),
      thick(
        [
          [cx + noseW * 0.52, ey - 8],
          [cx + noseW * 0.46 + bend, lerp(ey, noseY, 0.5)],
          [cx + noseW * 0.7, noseY - 26],
        ],
        15,
        0.4,
      ),
      thick(
        [
          [cx - noseW * 0.62, ey - 6],
          [cx - noseW * 0.52 + bend, lerp(ey, noseY, 0.4)],
        ],
        9,
        0.2,
      ),
      oval(cx + 4, noseY + 12, noseW * 0.95, 11, 0.5),
      oval(cx + noseW * 0.95, noseY - 12, noseW * 0.34, 20, 0.35),
      oval(cx, mouthY + 34 + k(f.lipT, 2, 16), W * 0.27, 9, 0.46),
      oval(cx, lerp(noseY, mouthY, 0.55), 8, 15, 0.22),
    ],
  });
  /* 亮的地方：額頭、鼻樑、顴骨、下巴 */
  ops.push({
    op: 'light',
    inside: face,
    blur: 15,
    shapes: [
      oval(X(-0.18), Y(-0.55), W * 0.36, 36, 0.45, -8),
      thick(
        [
          [cx - 5, ey - 4],
          [cx - 5 + bend, lerp(ey, noseY, 0.55)],
          [cx - 6, noseY - 18],
        ],
        9,
        0.7,
      ),
      oval(X(-0.58), Y(0.24), W * 0.17, 17, 0.5, 14),
      oval(X(0.46), Y(0.25), W * 0.12, 12, 0.26, -14),
      oval(cx - 8, Y(0.86), W * 0.17, 13, 0.36),
    ],
  });

  nose(f, ops, { cx, ey, noseY, noseW, bend });
  mouth(f, ops, { cx, y: mouthY, half: W * k(f.mouthW, 0.27, 0.46), skin, face });
  for (const s of [-1, 1] as const) eye(f, ops, { x: X(gap * s), y: ey, s, a: eyeR, r, face });
  brows(f, ops, { X, y: browY, gap, a: eyeR, dark: Math.min(1, dark * 0.75 + 0.3), r });
  wrinkles(ops, old, {
    X,
    Y,
    cx,
    ey,
    gap,
    a: eyeR,
    noseY,
    noseW,
    mouthY,
    half: W * k(f.mouthW, 0.27, 0.46),
    browY,
    W,
  });

  /* 臉的輪廓 */
  ops.push({
    op: 'lines',
    lines: [
      { pts: jawLine(-1), w: 2.8, d: 0.72 },
      { pts: jawLine(1), w: 3.8, d: 0.9 },
      ...(hair.front.length && !hair.short.length
        ? []
        : [
            {
              pts: curve(
                px([
                  [-1, 0.06],
                  [-1.04, -0.72],
                  [-0.62, -1.0],
                  [0, -1.0],
                ]),
                22,
              ),
              w: 2.6,
              d: 0.6,
            },
            {
              pts: curve(
                px([
                  [1, 0.06],
                  [1.04, -0.72],
                  [0.62, -1.0],
                  [0, -1.0],
                ]),
                22,
              ),
              w: 3.2,
              d: 0.72,
            },
          ]),
      {
        pts: curve([
          [cx - 24, Y(0.93)],
          [cx - 10, Y(0.955)],
          [cx + 14, Y(0.955)],
          [cx + 26, Y(0.925)],
        ]),
        w: 1.6,
        d: 0.3,
      },
    ],
  });
  marks(f, ops, { X, Y, cx, ey, gap, a: eyeR, mouthY, browY, face, W, r });
  beard(f, ops, {
    X,
    Y,
    cx,
    noseY,
    noseW,
    mouthY,
    half: W * k(f.mouthW, 0.27, 0.46),
    jaw,
    chin,
    W,
    D,
    dark: Math.max(0.42, dark),
    face,
    r,
  });
  glasses(f, ops, { X, Y, ey, gap, a: eyeR, W });
  if (f.cover === 'mask') {
    const d = `M${X(-0.95)} ${Y(0.3)}C${X(-0.5)} ${Y(0.2)} ${X(-0.2)} ${noseY - 62} ${cx} ${noseY - 64}C${X(0.2)} ${noseY - 62} ${X(0.5)} ${Y(0.2)} ${X(0.95)} ${Y(0.3)}C${X(jaw + 0.03)} ${Y(0.72)} ${X(chin + 0.2)} ${Y(1.02)} ${cx} ${Y(1.05)}C${X(-chin - 0.2)} ${Y(1.02)} ${X(-jaw - 0.03)} ${Y(0.72)} ${X(-0.95)} ${Y(0.3)}z`;
    ops.push({ op: 'set', shapes: [blob(d, 1)], tone: 0.08 });
    ops.push({
      op: 'dark',
      shapes: [
        blob(poly([P(0.3, 0.1), P(0.5, 0.6), P(0.2, 1.1), P(1.2, 1.1), P(1.2, 0.1)]), 0.36),
        oval(cx, Y(0.95), W * 0.5, 20, 0.2),
      ],
      blur: 24,
      inside: d,
    });
    ops.push({
      op: 'lines',
      inside: d,
      lines: [
        ...[0.44, 0.58, 0.72].map(
          (y): Line => ({
            pts: curve(
              px([
                [-0.9, y - 0.05],
                [-0.4, y + 0.05],
                [0.4, y + 0.05],
                [0.9, y - 0.05],
              ]),
            ),
            w: 2,
            d: 0.4,
          }),
        ),
        {
          pts: curve([
            [X(-0.95), Y(0.3)],
            [X(-0.5), Y(0.2)],
            [X(-0.2), noseY - 62],
            [cx, noseY - 64],
          ]),
          w: 3,
          d: 0.75,
        },
        {
          pts: curve([
            [X(0.95), Y(0.3)],
            [X(0.5), Y(0.2)],
            [X(0.2), noseY - 62],
            [cx, noseY - 64],
          ]),
          w: 3,
          d: 0.8,
        },
      ],
    });
    ops.push({
      op: 'lines',
      lines: ([-1, 1] as const).map((s) => ({
        pts: curve(
          px([
            [0.95 * s, 0.32],
            [1.05 * s, 0.24],
            [1.08 * s, 0.12],
            [1.06 * s, 0.02],
          ]),
        ),
        w: 3,
        d: 0.6,
      })),
    });
  } else if (f.cover === 'scarf') {
    const d = `M${X(-1.12)} ${noseY - 6}C${X(-0.5)} ${noseY + 34} ${X(0.5)} ${noseY + 34} ${X(1.12)} ${noseY - 6}L${X(1.4)} ${Y(1.2)}L${X(1.7)} ${shoulder + 30}H${X(-1.7)}L${X(-1.4)} ${Y(1.2)}z`;
    ops.push({ op: 'set', shapes: [blob(d, 1)], tone: 0.34 });
    ops.push({
      op: 'dark',
      shapes: [
        oval(cx, Y(1.02), W * 1.1, 26, 0.5),
        oval(X(0.8), Y(0.85), W * 0.4, D * 0.4, 0.4),
        oval(cx, noseY + 60, W, 12, 0.25),
      ],
      blur: 16,
      inside: d,
    });
    ops.push({
      op: 'lines',
      inside: d,
      lines: Array.from({ length: 15 }, (_, i): Line => {
        const y = lerp(noseY + 6, shoulder, i / 14);
        return {
          pts: curve([
            [X(-1.5), y - r.range(0, 30)],
            [X(-0.5), y + r.range(20, 50)],
            [X(0.5), y + r.range(20, 50)],
            [X(1.5), y - r.range(0, 30)],
          ]),
          w: r.range(1.6, 3.2),
          d: r.range(0.45, 0.85),
        };
      }),
    });
  }

  /* ---- 前面的頭髮、帽子 ---- */
  drawShort(hair.short, dark);
  drawHair(hair.front.filter(shows), hair.frontBalls.filter(ballShows), dark);
  /* 頭髮蓋住耳朵時，耳環從頭髮外面露出來 */
  if (earHidden && f.hat !== 'hood') ops.push({ op: 'lines', lines: rings });
  hat(f, ops, { X, Y, cx, W, r });
  return {
    ops,
    face,
    cuts: [browY - 34, ey + eyeR * 0.95, noseY + 20, mouthY + 44],
    at: { eye: ey, nose: noseY, mouth: mouthY, chin: Y(1), top: Y(-1.1) },
  };
}
