/**
 * 照片裡的臉（478 個特徵點）→ 五官與臉型的滑桿。
 *
 * 每支滑桿讓皮膚上的特徵點往哪裡移動是已知的，所以找「移動之後最像照片」的滑桿就是解最小平方：
 * 一起解頭轉的角度、大小、位置，還有照片裡的表情（張嘴、笑、閉眼、挑眉），表情才不會被當成長相。
 * 滑桿離中間越遠扣越多分，沒有把握的項目會留在中間。
 */
import type { FacePoint } from '@/core/vision/face';
import SPOTS from './data/landmarks.json';
import { amountsOf, ancestry, type DetailKey, heightAmounts, type RealSizes } from './sizes';
import type { RealTable } from './table';

/** 照片看得出來的滑桿，與可以動多遠（1＝和別的一樣；小的比較保守） */
const SLIDERS: Partial<Record<DetailKey, number>> = {
  headWidth: 1,
  faceFat: 0.8,
  forehead: 0.5,
  temple: 0.6,
  cheekBone: 0.7,
  cheek: 0.7,
  jaw: 1,
  jawDrop: 1,
  chinWidth: 0.9,
  chinHeight: 1,
  chinForward: 0.5,
  browHeight: 0.9,
  browTilt: 0.6,
  eyeSize: 1,
  eyeOpen: 0.9,
  eyeSpacing: 1,
  eyeHeight: 1,
  eyeInner: 0.8,
  eyeOuter: 0.9,
  noseLength: 1,
  noseWidth: 1,
  noseForward: 0.6,
  noseHeight: 1,
  noseBridge: 0.3,
  noseTip: 0.6,
  noseTipWidth: 0.7,
  nostrils: 1,
  mouthWidth: 0.6,
  mouthHeight: 1,
  mouthForward: 0.5,
  upperLip: 0.9,
  lowerLip: 0.9,
  mouthCorner: 0.4,
};
export const MATCHED = Object.keys(SLIDERS) as DetailKey[];
/** 照片裡的表情：只拿來抵銷，不會套上去 */
const MOODS = [
  ['mouth-open'],
  ['mouth-corner-puller'],
  ['mouth-retraction'],
  ['mouth-upward-retraction'],
  ['mouth-pursing'],
  ['eye-left-closure', 'eye-right-closure'],
  ['eyebrows-left-up', 'eyebrows-right-up'],
  ['eyebrows-left-down', 'eyebrows-right-down'],
] as const;

/* 眼睛、眉毛、鼻子、嘴唇、臉的外框比中間的皮膚重要 */
const RING = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148,
  176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];
const EYES = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373,
  374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466,
];
const BROWS = [
  70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276,
];
const NOSE = [1, 2, 4, 5, 6, 98, 327, 168, 197, 195, 48, 278, 64, 294, 129, 358, 94, 97, 326];
const LIPS = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 185, 40, 39, 37, 0, 267, 269, 270, 409, 78, 95,
  88, 178, 87, 14, 317, 402, 318, 324, 308, 191, 80, 81, 82, 13, 312, 311, 310, 415,
];
const WEIGHT = new Float64Array(468).fill(0.25);
for (const [list, w] of [
  [RING, 0.8],
  [BROWS, 0.7],
  [NOSE, 1.1],
  [EYES, 1.1],
  [LIPS, 0.8],
] as const)
  for (const i of list) WEIGHT[i] = w;
/** 前後是猜的，沒有左右上下可靠 */
const DEPTH = 0.35;
/** 滑桿離中間多遠扣多少分 */
const HOLD = 0.002;
/** 表情扣得少：笑開了就先算成笑，不要當成嘴巴很寬 */
const HOLD_MOOD = 0.0002;

type Field = Float64Array;
/** 特徵點在這些變形之後各移動多少 */
function fieldOf(t: RealTable, amounts: Iterable<readonly [string, number]>): Field {
  const all = new Map<number, [number, number, number]>();
  for (const [name, k] of amounts) {
    const m = t.get(name);
    m?.point.forEach((p, i) => {
      const v = all.get(p) ?? [0, 0, 0];
      for (let c = 0; c < 3; c++) v[c] = (v[c] as number) + (m.move[i * 3 + c] as number) * k;
      all.set(p, v);
    });
  }
  return at((p, c) => all.get(p)?.[c] ?? 0);
}
/** 特徵點在皮膚上的位置（測試也用它做假照片） */
export const spotsOn = (points: ArrayLike<number>): Float64Array =>
  at((p, c) => points[p * 3 + c] as number);
function at(value: (point: number, c: number) => number): Field {
  const out = new Float64Array(WEIGHT.length * 3);
  WEIGHT.forEach((_, i) => {
    const [a, b, d, wa, wb] = SPOTS[i] as [number, number, number, number, number];
    for (let c = 0; c < 3; c++)
      out[i * 3 + c] = value(a, c) * wa + value(b, c) * wb + value(d, c) * (1 - wa - wb);
  });
  return out;
}
/** 解 a·x = b（對稱正定；a 會被改掉） */
function solve(a: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    const row = a[i] as Float64Array;
    const d = row[i] || 1e-12;
    for (let j = i + 1; j < n; j++) {
      const r = a[j] as Float64Array;
      const k = (r[i] as number) / d;
      if (!k) continue;
      for (let c = i; c < n; c++) r[c] = (r[c] as number) - (row[c] as number) * k;
      b[j] = (b[j] as number) - (b[i] as number) * k;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    const row = a[i] as Float64Array;
    let v = b[i] as number;
    for (let c = i + 1; c < n; c++) v -= (row[c] as number) * (b[c] as number);
    b[i] = v / (row[i] || 1e-12);
  }
  return b;
}
/** 轉動：先歪頭、再點頭、再轉頭（和 three 的 XYZ 一樣） */
function matrix([x, y, z]: readonly [number, number, number]): number[] {
  const [a, b, c, d, e, f] = [
    Math.cos(x),
    Math.sin(x),
    Math.cos(y),
    Math.sin(y),
    Math.cos(z),
    Math.sin(z),
  ];
  return [
    c * e,
    -c * f,
    d,
    a * f + b * e * d,
    a * e - b * f * d,
    -b * c,
    b * f - a * e * d,
    b * e + a * f * d,
    a * c,
  ];
}

export interface Match {
  sizes: RealSizes;
  /** 照片裡的頭轉的角度（弧度） */
  turn: [number, number, number];
  /** 平均差多少（臉寬的幾分之幾）：越小越像 */
  off: number;
}
/** face＝特徵點；wide、high＝照片的大小；from＝現在的樣子（性別、年齡、長相照它，臉重新對） */
export function matchFace(
  t: RealTable,
  face: readonly FacePoint[],
  wide: number,
  high: number,
  from: RealSizes,
): Match {
  const plain: RealSizes = { ...from, shape: 'none', more: { ...from.more } };
  for (const k of MATCHED) delete plain.more[k];
  const start = spotsOn(t.points);
  /* 高矮只改一點點頭的樣子，照身高估一個份量就好 */
  const tall = heightAmounts(plain, plain.height > 168).map(
    ([n, v]) => [n, v * Math.min(1, Math.abs(plain.height - 168) / 40)] as const,
  );
  const base = fieldOf(t, [...amountsOf(plain), ...tall]);
  for (let i = 0; i < base.length; i++) base[i] = (base[i] as number) + (start[i] as number);
  /* 兩個方向各是一種移動 */
  const pushes = MATCHED.map((k) =>
    [-100, 100].map((v) => {
      const s: RealSizes = { ...plain, more: { [k]: v } };
      const rest = amountsOf({ ...plain, more: {} });
      const own = [...amountsOf(s)].filter(([n]) => !rest.has(n));
      return fieldOf(t, own);
    }),
  ) as [Field, Field][];
  const race = Object.entries(ancestry(plain)).filter(([, v]) => v);
  const moods = MOODS.map((units) =>
    fieldOf(
      t,
      units.flatMap((u) => race.map(([r, v]) => [`expression/units/${r}/${u}`, v] as const)),
    ),
  );

  /* 照片：往上、往鏡頭是正的，臉寬當 1 */
  const goal = new Float64Array(base.length);
  WEIGHT.forEach((_, i) => {
    const p = face[i] as FacePoint;
    goal.set([p.x * wide, -p.y * high, -p.z * wide], i * 3);
  });
  const span = (f: Field, a: number, b: number) =>
    Math.hypot(...[0, 1, 2].map((c) => (f[a * 3 + c] as number) - (f[b * 3 + c] as number)));
  const size = span(goal, 234, 454) || 1;
  for (let i = 0; i < goal.length; i++) goal[i] = (goal[i] as number) / size;
  const middle = (f: Field) =>
    [0, 1, 2].map((c) => {
      let v = 0;
      for (let i = c; i < f.length; i += 3) v += f[i] as number;
      return v / WEIGHT.length;
    }) as [number, number, number];
  const gm = middle(goal);
  const bm = middle(base);

  const S = MATCHED.length;
  const N = 7 + S + MOODS.length;
  /** 轉三個、移三個、大小（對數），然後滑桿（−1～1）、表情（0～1） */
  const x = new Float64Array(N);
  /* 先用兩眼與下巴估頭轉到哪裡 */
  const axis = (a: number, b: number) =>
    [0, 1, 2].map((c) => (goal[b * 3 + c] as number) - (goal[a * 3 + c] as number)) as [
      number,
      number,
      number,
    ];
  const across = axis(33, 263);
  const down = axis(152, 10);
  x[0] = Math.atan2(down[2], down[1]) * 0.8;
  x[1] = -Math.atan2(across[2], Math.hypot(across[0], across[1]));
  x[2] = Math.atan2(across[1], across[0]);
  x[6] = Math.log(1 / (span(base, 234, 454) || 1));
  const shape = new Float64Array(base.length);
  const rebuild = () => {
    shape.set(base);
    for (let j = 0; j < S + MOODS.length; j++) {
      const v = x[7 + j] as number;
      if (!v) continue;
      const f = j < S ? (pushes[j] as [Field, Field])[v < 0 ? 0 : 1] : (moods[j - S] as Field);
      for (let i = 0; i < shape.length; i++)
        shape[i] = (shape[i] as number) + (f[i] as number) * Math.abs(v);
    }
  };
  const place = (r: readonly number[], k: number, f: Field, i: number, m: readonly number[]) => {
    const p = [0, 1, 2].map((c) => (f[i * 3 + c] as number) - (m[c] as number));
    return [0, 1, 2].map(
      (c) =>
        k *
        ((r[c * 3] as number) * (p[0] as number) +
          (r[c * 3 + 1] as number) * (p[1] as number) +
          (r[c * 3 + 2] as number) * (p[2] as number)),
    ) as [number, number, number];
  };
  const zero = [0, 0, 0];
  let off = 0;
  for (let round = 0; round < 24; round++) {
    rebuild();
    const angles = [x[0], x[1], x[2]] as [number, number, number];
    const k = Math.exp(x[6] as number);
    const r = matrix(angles);
    const near = [0, 1, 2].map((a) =>
      matrix(angles.map((v, i) => (i === a ? v + 1e-4 : v)) as [number, number, number]),
    );
    const a = Array.from({ length: N }, () => new Float64Array(N));
    const b = new Float64Array(N);
    const row = new Float64Array(N);
    off = 0;
    let total = 0;
    WEIGHT.forEach((weight, i) => {
      const p = place(r, k, shape, i, bm);
      const turned = near.map((m) => place(m, k, shape, i, bm));
      const moved = Array.from({ length: S + MOODS.length }, (_, j) => {
        if (j >= S) return place(r, k, moods[j - S] as Field, i, zero);
        const v = x[7 + j] as number;
        const [less, more] = pushes[j] as [Field, Field];
        /* 停在中間時兩邊平均；往負的方向時，移動是反過來的 */
        if (v > 0) return place(r, k, more, i, zero);
        const n = place(r, k, less, i, zero).map((q) => -q);
        if (v < 0) return n;
        return place(r, k, more, i, zero).map((q, c) => (q + (n[c] as number)) / 2);
      });
      const d = [0, 1, 2].map(
        (c) =>
          (goal[i * 3 + c] as number) - (gm[c] as number) - (p[c] as number) - (x[3 + c] as number),
      );
      const far = Math.hypot(d[0] as number, d[1] as number);
      off += far * weight;
      total += weight;
      /* 差很多的點（被頭髮、手擋住）少信一點 */
      const trust = weight / (1 + (far / 0.05) ** 2);
      for (let c = 0; c < 3; c++) {
        const w = trust * (c === 2 ? DEPTH * DEPTH : 1);
        for (let q = 0; q < 3; q++) {
          row[q] = ((turned[q]?.[c] as number) - (p[c] as number)) / 1e-4;
          row[3 + q] = q === c ? 1 : 0;
        }
        row[6] = p[c] as number;
        moved.forEach((m, j) => {
          row[7 + j] = m[c] as number;
        });
        for (let q = 0; q < N; q++) {
          const v = (row[q] as number) * w;
          if (!v) continue;
          b[q] = (b[q] as number) + v * (d[c] as number);
          const line = a[q] as Float64Array;
          for (let u = 0; u < N; u++) line[u] = (line[u] as number) + v * (row[u] as number);
        }
      }
    });
    off /= total;
    MATCHED.forEach((key, j) => {
      const h = HOLD / (SLIDERS[key] as number) ** 2;
      (a[7 + j] as Float64Array)[7 + j] = ((a[7 + j] as Float64Array)[7 + j] as number) + h;
      b[7 + j] = (b[7 + j] as number) - h * (x[7 + j] as number);
    });
    for (let j = 7 + S; j < N; j++) {
      (a[j] as Float64Array)[j] = ((a[j] as Float64Array)[j] as number) + HOLD_MOOD;
      b[j] = (b[j] as number) - HOLD_MOOD * (x[j] as number);
    }
    for (let j = 0; j < N; j++)
      (a[j] as Float64Array)[j] = ((a[j] as Float64Array)[j] as number) + 1e-7;
    const step = solve(a, b);
    let most = 0;
    for (let j = 0; j < N; j++) {
      const was = x[j] as number;
      const go = was + (step[j] as number) * (round < 3 && j >= 7 ? 0.5 : 1);
      x[j] = j < 7 ? go : Math.max(j < 7 + S ? -1 : 0, Math.min(1, go));
      most = Math.max(most, Math.abs((x[j] as number) - was));
    }
    if (most < 1e-3) break;
  }
  const sizes: RealSizes = { ...plain, more: { ...plain.more } };
  MATCHED.forEach((key, j) => {
    const v = Math.round((x[7 + j] as number) * 100);
    if (v) sizes.more[key] = v;
  });
  return { sizes, turn: [x[0] as number, x[1] as number, x[2] as number], off };
}

/** 對得多用力：100 是照算出來的，再多就更誇張（特徵點會把長相拉向一般人） */
export function exaggerate(s: RealSizes, percent: number): RealSizes {
  const more = { ...s.more };
  for (const k of MATCHED) {
    const v = Math.round(((more[k] ?? 0) * percent) / 100);
    if (v) more[k] = Math.max(-100, Math.min(100, v));
    else delete more[k];
  }
  return { ...s, more };
}
/** 臉頰、額頭這幾塊的顏色（中間那個值，避開反光與影子） */
export function skinFrom(photo: HTMLCanvasElement, face: readonly FacePoint[]): string {
  const g = photo.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = photo;
  const r = Math.max(1, Math.round(Math.abs((face[454]?.x ?? 0) - (face[234]?.x ?? 0)) * w * 0.03));
  const seen: [number, number, number][] = [];
  for (const i of [50, 280, 205, 425, 151, 101, 330]) {
    const p = face[i];
    if (!p || !g) continue;
    const [x, y] = [Math.round(p.x * w) - r, Math.round(p.y * h) - r];
    const d = g.getImageData(x, y, r * 2 + 1, r * 2 + 1).data;
    for (let o = 0; o < d.length; o += 4)
      if (d[o + 3]) seen.push([d[o] as number, d[o + 1] as number, d[o + 2] as number]);
  }
  if (!seen.length) return '';
  const light = (c: readonly number[]) =>
    (c[0] as number) * 0.3 + (c[1] as number) * 0.59 + (c[2] as number) * 0.11;
  seen.sort((a, b) => light(a) - light(b));
  const mid = seen.slice(Math.floor(seen.length * 0.45), Math.ceil(seen.length * 0.75));
  const c = [0, 1, 2].map((k) => mid.reduce((a, v) => a + (v[k] as number), 0) / mid.length);
  return `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
