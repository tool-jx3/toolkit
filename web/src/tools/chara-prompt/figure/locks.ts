/**
 * 頭髮的畫法（規格 3.1）：先畫一整團的外框，邊緣是幾撮大小不一、往同一個方向彎的髮束；
 * 裡面的線從髮旋往每一撮的分岔流過去，頭頂一圈亮光。每一撮不各自描邊。純資料。
 */
import { num, type Shape } from '@/core/vector';
import { lightness, mix, type Pt, path } from '@/core/vector/kit';
import { cloth, fillOnly } from './body';

export interface Strand {
  c: string;
  /** 髮尾的顏色 */
  tip: string;
}
const p2 = (x: number, y: number) => `${num(x)} ${num(y)}`;

/** 裡面的髮絲線：同一個色相的深色；很黑的頭髮用亮一點的 */
export const strandInk = (c: string): string =>
  lightness(c) < 0.2 ? mix(c, '#9aa0c8', 0.3) : mix(c, '#2a1430', 0.42);
export const glow = (c: string): string =>
  mix(c, lightness(c) < 0.2 ? '#aab4e0' : '#fff6e8', lightness(c) < 0.2 ? 0.36 : 0.42);
/** 臉後面、照不到光的頭髮 */
export const behind = (h: Strand): Strand => {
  const down = (c: string) => (c ? mix(c, '#1c1230', 0.26) : c);
  return { c: down(h.c), tip: down(h.tip) };
};
export const hl = (h: Strand, d: string, o = 0.75, width = 1.5): Shape =>
  path(d, { stroke: strandInk(h.c), width, cap: 'round', join: 'round', opacity: o });

export const hairFill = (h: Strand, d: string): Shape[] => {
  if (h.tip === h.c || !h.tip) return [cloth(d, h.c)];
  const y = [...d.matchAll(/[\d.-]+ ([\d.-]+)/g)].map((m) => Number(m[1]));
  const y1 = Math.max(...y);
  const y0 = Math.min(...y);
  return [
    cloth(d, {
      kind: 'linear',
      x1: 0,
      y1: y0 + (y1 - y0) * 0.35,
      x2: 0,
      y2: y1,
      stops: [
        [0, h.c],
        [1, h.tip],
      ],
    }),
  ];
};

/** 一撮：尖端在哪裡、下一撮從哪裡開始 */
export type Clump = readonly [tipX: number, tipY: number, nextX: number, nextY: number];
/** 從 `from` 開始的一排髮束。每一撮先往下再彎向尖端，像葉子 */
export function hem(from: Pt, clumps: readonly Clump[]): string {
  let [x, y] = from;
  let d = '';
  for (const [tx, ty, nx, ny] of clumps) {
    d += `Q${p2(x + (tx - x) * 0.12, y + (ty - y) * 0.62)} ${p2(tx, ty)}`;
    d += `Q${p2(nx + (tx - nx) * 0.42, ny + (ty - ny) * 0.5)} ${p2(nx, ny)}`;
    [x, y] = [nx, ny];
  }
  return d;
}
/** 從髮旋流到每個分岔的線 */
export const flow = (to: readonly Pt[], root: Pt = [2, -8], reach = 0.62): string =>
  to
    .map(([x, y], i) => {
      const r = reach * (0.8 + ((i * 5) % 4) * 0.12);
      const mx = x + (root[0] - x) * 0.18;
      const my = y + (root[1] - y) * 0.45;
      return `M${p2(x, y)}Q${p2(mx, my)} ${p2(x + (root[0] - x) * r * 0.72, y + (root[1] - y) * r)}`;
    })
    .join('');

/** 頭頂的外框（右邊的耳上到左邊的耳上） */
export const CAP = 'M-52 76C-60 16 -37 -14 0 -14C37 -14 60 16 52 76';
/** 頭頂那一圈亮光：分成幾段，下緣是鋸齒 */
export function shine(c: string, wide = 1): Shape {
  const y = (x: number) => 15 + (x / 40) ** 2 * 11;
  const part = (a: number, b: number, k: number) => {
    const n = 3;
    let d = `M${p2(a * wide, y(a) + 2)}Q${p2(((a + b) / 2) * wide, y((a + b) / 2) - 3)} ${p2(b * wide, y(b) + 2)}`;
    for (let i = 0; i < n; i++) {
      const u = b + ((a - b) * (i + 0.5)) / n;
      const v = b + ((a - b) * (i + 1)) / n;
      d += `L${p2(u * wide, y(u) + k * (i % 2 ? 0.7 : 1))}L${p2(v * wide, y(v) + (i === n - 1 ? 2 : 4))}`;
    }
    return `${d}Z`;
  };
  return fillOnly(part(-38, -17, 12) + part(-13, 13, 14) + part(21, 37, 10), glow(c), 0.62);
}

/** 垂下來的一片頭髮：從頭的兩側到 `len`，寬 `w` */
export type End = 'straight' | 'wavy' | 'curly' | 'layer' | 'point' | 'blunt';
export function fall(h: Strand, len: number, w: number, end: End, top = -14): Shape[] {
  const R: Pt[] = [];
  const amp = end === 'wavy' ? 5.5 : end === 'curly' ? 8 : 0;
  const pace = end === 'curly' ? 15 : 22;
  const steps = Math.max(8, Math.round((len - 58) / 7));
  const narrow = { straight: 5, wavy: 4, curly: 2, layer: 12, point: 34, blunt: 0 }[end];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 58 + (len - 58) * t;
    const swell = 1 - (1 - Math.min(1, t * 2.1)) ** 2;
    const tuck = t > 0.6 ? ((t - 0.6) / 0.4) ** 2 * narrow : 0;
    R.push([54 + (w - 54) * swell - tuck + Math.sin(y / pace) * amp * Math.min(1, t * 3), y]);
  }
  const [bx] = R.at(-1)!;
  const deep = { straight: 15, wavy: 17, curly: 15, layer: 26, point: 46, blunt: 5 }[end];
  const n = end === 'point' ? 4 : Math.max(5, Math.round(bx / 11));
  /* 髮束有寬有窄、有長有短，左右兩半往外撇 */
  const share = Array.from({ length: n }, (_, i) => 1 + ((i * 7 + 3) % 5) * 0.16);
  const all = share.reduce((a, b) => a + b, 0);
  const clumps: Clump[] = [];
  let x = bx;
  for (let i = 0; i < n; i++) {
    const next = x - (2 * bx * share[i]!) / all;
    const mid = (x + next) / 2;
    const middle = 1 - (mid / bx) ** 2;
    const tip = len + deep * (0.62 + ((i * 3 + 1) % 4) * 0.16) + middle * deep * 0.5;
    const out = end === 'curly' || end === 'wavy' ? 7 : end === 'blunt' ? 0 : 4;
    const last = i === n - 1;
    clumps.push([
      mid + Math.sign(mid || 1) * out * Math.min(1, Math.abs(mid) / 24),
      tip,
      last ? -bx : next,
      last ? len : len - deep * 0.2 + middle * deep * 0.3,
    ]);
    x = next;
  }
  const L = R.map(([a, b]) => [-a, b] as Pt).reverse();
  const pts = (v: readonly Pt[]) => v.map(([a, b]) => p2(a, b)).join('L');
  const bottom =
    end === 'blunt'
      ? `Q${p2(bx * 0.6, len + 7)} ${p2(bx * 0.42, len + 6)}L${p2(bx * 0.4, len - 6)}L${p2(bx * 0.34, len + 7)}Q${p2(-bx * 0.1, len + 9)} ${p2(-bx * 0.5, len + 6)}L${p2(-bx * 0.54, len - 8)}L${p2(-bx * 0.58, len + 5)}Q${p2(-bx * 0.8, len + 4)} ${p2(-bx, len)}`
      : hem([bx, len], clumps);
  const d = `M-54 58C-58 ${top + 26} -37 ${top} 0 ${top}C37 ${top} 58 ${top + 26} 54 58L${pts(R)}${bottom}L${pts(L)}Z`;
  /* 裡面的線：順著分岔往上，長短不一 */
  const splits =
    end === 'blunt'
      ? [0.7, 0.4, 0.1, -0.22, -0.54, -0.8].map((u): Pt => [bx * u, len - 6])
      : clumps.slice(0, -1).map((c): Pt => [c[2], c[3]]);
  const strands = splits
    .map(([sx, sy], i) => {
      const start = i % 2 ? 20 : 62 + ((i * 17) % 40);
      const u = Math.max(-1, Math.min(1, sx / bx));
      const sway = (y: number) => (amp ? Math.sin(y / pace + u) * amp * 0.9 : 0);
      const xAt = (y: number) => {
        const t = Math.min(1, Math.max(0, (y - start) / 110));
        const from = u * (start < 50 ? 26 : 44);
        return from + (sx - from) * (1 - (1 - t) ** 2) + sway(y) * t;
      };
      let s = `M${p2(xAt(start), start)}`;
      for (let y = start + 9; y < sy; y += 9) s += `L${p2(xAt(y), y)}`;
      return `${s}L${p2(sx, sy)}`;
    })
    .join('');
  return [...hairFill(h, d), hl(h, strands), shine(h.c, 1.08)];
}
/** 後腦勺：綁起來的頭髮（`nape` 是髮際多低）；短髮的下緣是一撮一撮的 */
export function skull(h: Strand, nape = 132, w = 54, cut = false): Shape[] {
  const bottom = cut
    ? hem(
        [46, nape - 24],
        [
          [41, nape - 9, 31, nape - 11],
          [25, nape, 14, nape - 5],
          [5, nape + 4, -4, nape - 4],
          [-15, nape + 1, -24, nape - 7],
          [-35, nape - 5, -46, nape - 24],
        ],
      )
    : `C40 ${nape - 8} 30 ${nape - 2} 26 ${nape}Q0 ${nape + 9} -26 ${nape}C-30 ${nape - 2} -40 ${nape - 8} -46 ${nape - 24}`;
  const d = `M${-w} 70C${-w - 6} 14 -37 -14 0 -14C37 -14 ${w + 6} 14 ${w} 70C${w} 86 50 98 46 ${nape - 24}${bottom}C-50 98 ${-w} 86 ${-w} 70Z`;
  const lines = cut
    ? flow(
        [
          [31, nape - 12],
          [14, nape - 6],
          [-4, nape - 5],
          [-24, nape - 8],
          [44, 70],
          [-44, 70],
        ],
        [4, 4],
        0.6,
      )
    : '';
  return [cloth(d, h.c), ...(cut ? [hl(h, lines)] : []), shine(h.c, 1.05)];
}
/** 往上梳的線（綁起來的頭髮） */
export const pull = (h: Strand, x: number, y: number): Shape =>
  hl(
    h,
    [-46, -31, -15, 4, 21, 35, 47]
      .map((a, i) => {
        const b = i % 6 === 0 ? 86 : i % 2 ? 112 : 124;
        return `M${a} ${b}Q${p2((a + x) / 2 + (a - x) * 0.2, (y + b) / 2)} ${p2(x + (a - x) * 0.12, y + (b - y) * 0.08)}`;
      })
      .join(''),
  );
/** 蓬亂的短髮：一圈往外翹的髮束。角度（度）0 是右邊、90 是頭頂、180 是左邊，照給的順序連起來 */
export function tousle(tips: readonly (readonly [deg: number, r: number])[], r0: number): string {
  const put = (deg: number, r: number): string => {
    const a = (deg * Math.PI) / 180;
    return p2(Math.cos(a) * r, 46 - Math.sin(a) * r * 1.06);
  };
  const edge = tips.length > 1 && tips[1]![0] < tips[0]![0] ? 9 : -9;
  let d = '';
  tips.forEach(([a, r], i) => {
    const next = tips[i + 1];
    const from = i ? (tips[i - 1]![0] + a) / 2 : a + edge;
    const to = next ? (a + next[0]) / 2 : a - edge;
    if (!i) d += `M${put(from, r0)}`;
    d += `Q${put(from + (a - from) * 0.2, r0 + (r - r0) * 0.62)} ${put(a, r)}Q${put(to + (a - to) * 0.3, r0 + (r - r0) * 0.35)} ${put(to, r0)}`;
  });
  return d;
}

/** 辮子：從 a 到 b，一節疊一節 */
export function braid(h: Strand, pts: readonly Pt[], w: number, tie = '#c9544d'): Shape[] {
  const out: Shape[] = [];
  const n = pts.length - 1;
  const length = pts
    .slice(1)
    .reduce((s, p, i) => s + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0);
  const steps = Math.max(5, Math.round(length / (w * 0.72)));
  const get = (t: number): Pt => {
    const k = Math.min(n - 1e-6, Math.max(0, t) * n);
    const i = Math.floor(k);
    const f = k - i;
    return [
      pts[i]![0] + (pts[i + 1]![0] - pts[i]![0]) * f,
      pts[i]![1] + (pts[i + 1]![1] - pts[i]![1]) * f,
    ];
  };
  const [ex, ey] = pts[n]!;
  out.push(
    ...hairFill(
      h,
      `M${p2(ex - w * 0.3, ey - 4)}L${p2(ex + w * 0.3, ey - 4)}Q${p2(ex + w * 0.75, ey + w * 0.9)} ${p2(ex + w * 0.32, ey + w * 1.5)}L${p2(ex + w * 0.2, ey + w * 1.2)}Q${p2(ex + w * 0.1, ey + w * 1.6)} ${p2(ex - w * 0.12, ey + w * 1.85)}Q${p2(ex - w * 0.8, ey + w)} ${p2(ex - w * 0.3, ey - 4)}Z`,
    ),
  );
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const [x, y] = get(t);
    const [ax, ay] = get(t - 0.04);
    const [bx, by] = get(t + 0.04);
    const s = w * (1 - t * 0.3);
    const c = h.tip && h.tip !== h.c ? mix(h.c, h.tip, t) : h.c;
    const side = i % 2 ? 1 : -1;
    /* 左右輪流的一節：上寬下窄，往中間壓過去 */
    out.push({
      type: 'group',
      x,
      y,
      rotate: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI - 90,
      mirror: side < 0,
      items: [
        cloth(
          `M${p2(-s * 0.5, -s * 0.2)}C${p2(-s * 0.2, -s * 0.7)} ${p2(s * 0.62, -s * 0.72)} ${p2(s * 0.72, -s * 0.08)}C${p2(s * 0.74, s * 0.42)} ${p2(s * 0.2, s * 0.72)} ${p2(-s * 0.3, s * 0.8)}C${p2(-s * 0.1, s * 0.4)} ${p2(-s * 0.2, s * 0.1)} ${p2(-s * 0.5, -s * 0.2)}Z`,
          c,
          { width: 1.8 },
        ),
        hl(h, `M${p2(s * 0.42, -s * 0.24)}Q${p2(s * 0.4, s * 0.22)} ${p2(0, s * 0.46)}`, 0.6, 1.2),
      ],
    });
  }
  out.push(
    cloth(
      `M${p2(ex - w * 0.36, ey - 3)}Q${p2(ex, ey - 6)} ${p2(ex + w * 0.36, ey - 3)}V${num(ey + 4)}Q${p2(ex, ey + 7)} ${p2(ex - w * 0.36, ey + 4)}Z`,
      tie,
    ),
  );
  return out;
}
/** 一束馬尾：從 (x, y) 甩到旁邊再垂下，綁的地方收緊、中段鼓、收成一長兩短的髮尾 */
export function tail(
  h: Strand,
  x: number,
  y: number,
  len: number,
  w: number,
  out: number,
  curl = 0,
): Shape[] {
  if (curl === 2) return drill(h, x, y, len, w, out);
  const e = x + out;
  const b = y + len;
  const s = Math.sign(out) || 1;
  const q = (dx: number, t: number) => p2(e + dx * w * s, y + len * t);
  const d = curl
    ? `M${p2(x - 6 * s, y)}C${p2(x + out * 0.6, y - 18)} ${q(1.2, 0.1)} ${q(1, 0.3)}C${q(0.86, 0.42)} ${q(1.42, 0.48)} ${q(1.16, 0.62)}C${q(0.96, 0.74)} ${q(1.4, 0.8)} ${q(0.96, 0.93)}Q${q(0.7, 0.92)} ${q(0.5, 0.86)}Q${q(0.5, 0.96)} ${p2(e, b)}Q${q(-0.2, 0.92)} ${q(-0.3, 0.84)}C${q(-0.66, 0.74)} ${q(-0.2, 0.66)} ${q(-0.44, 0.54)}C${q(-0.9, 0.42)} ${q(-0.4, 0.34)} ${q(-0.66, 0.22)}Q${q(-0.8, 0.1)} ${p2(x - 6 * s, y + 8)}Z`
    : `M${p2(x - 7 * s, y - 1)}C${p2(x + out * 0.7, y - 18)} ${q(1.16, 0.1)} ${q(1.04, 0.42)}C${q(0.96, 0.7)} ${q(0.66, 0.84)} ${q(0.9, 0.95)}Q${q(0.5, 0.93)} ${q(0.3, 0.86)}Q${q(0.24, 0.96)} ${q(-0.1, 1)}Q${q(-0.28, 0.94)} ${q(-0.3, 0.84)}Q${q(-0.46, 0.9)} ${q(-0.74, 0.92)}C${q(-0.98, 0.72)} ${q(-0.74, 0.3)} ${p2(x - 7 * s, y + 9)}Z`;
  return [
    ...hairFill(h, d),
    hl(
      h,
      curl
        ? `M${p2(x + out * 0.4, y + 3)}C${q(0.5, 0.12)} ${q(0.3, 0.3)} ${q(0.36, 0.42)}C${q(0.42, 0.56)} ${q(0.8, 0.62)} ${q(0.5, 0.86)}M${q(-0.1, 0.26)}C${q(-0.2, 0.44)} ${q(0.3, 0.52)} ${q(-0.02, 0.76)}`
        : `M${p2(x + out * 0.45, y + 2)}Q${q(0.62, 0.3)} ${q(0.3, 0.86)}M${p2(x + out * 0.25, y + 7)}Q${q(-0.1, 0.36)} ${q(-0.3, 0.84)}M${q(0.72, 0.2)}Q${q(0.8, 0.46)} ${q(0.58, 0.7)}`,
    ),
    fillOnly(
      `M${q(0.2, 0.17)}Q${q(0.5, 0.13)} ${q(0.8, 0.18)}L${q(0.72, 0.26)}L${q(0.6, 0.21)}L${q(0.44, 0.29)}L${q(0.36, 0.21)}Z`,
      glow(h.c),
      0.6,
    ),
  ];
}
/** 捲成螺旋的一束 */
function drill(h: Strand, x: number, y: number, len: number, w: number, out: number): Shape[] {
  const n = 6;
  const s = Math.sign(out) || 1;
  const e = x + out;
  const items: Shape[] = [];
  const last = y + len;
  items.push(
    ...hairFill(
      h,
      `M${p2(e - w * 0.45, last - 26)}H${num(e + w * 0.45)}Q${p2(e + w * 0.3 * s, last - 6)} ${p2(e + 5 * s, last)}Q${p2(e - w * 0.3 * s, last - 10)} ${p2(e - w * 0.45, last - 26)}Z`,
    ),
  );
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1);
    const r = w * (1.12 - t * 0.56);
    const step = (len - 40) / n;
    const cy = y + 16 + step * i + step * 0.4;
    const cx = x + out * Math.min(1, 0.45 + i * 0.4);
    const c = h.tip && h.tip !== h.c ? mix(h.c, h.tip, t) : h.c;
    const g = (a: number, b: number) => p2(cx + a * r * s, cy + b * step);
    items.push(
      cloth(
        `M${g(-1, -0.62)}C${g(-0.4, -0.98)} ${g(0.74, -0.86)} ${g(1.02, -0.42)}C${g(1.16, -0.06)} ${g(1.04, 0.3)} ${g(0.8, 0.46)}C${g(0.3, 0.82)} ${g(-0.6, 0.72)} ${g(-0.98, 0.18)}C${g(-1.12, -0.1)} ${g(-1.1, -0.44)} ${g(-1, -0.62)}Z`,
        c,
      ),
      hl(h, `M${g(-0.86, 0.02)}C${g(-0.3, 0.4)} ${g(0.42, 0.36)} ${g(0.88, -0.02)}`),
      fillOnly(
        `M${g(-0.5, -0.3)}Q${g(0, -0.14)} ${g(0.5, -0.34)}Q${g(0, 0.06)} ${g(-0.5, -0.3)}Z`,
        glow(c),
        0.6,
      ),
    );
  }
  return items;
}
