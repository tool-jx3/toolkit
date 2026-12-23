/**
 * 一圈一圈的折線（有洞的形狀）的加工（2026-12-23，斜切標題 Logo）：整理重疊、變得有稜角、修角、把橫筆或直筆拉長、
 * 沿著斜線切開。全部是純函式；座標的單位不限，y 往下。
 */
import polygonClipping from 'polygon-clipping';

export type RingPoint = readonly [x: number, y: number];
export type Ring = readonly RingPoint[];
/** 好幾塊，每一塊第一圈是外框、後面是洞 */
export type Area = readonly (readonly Ring[])[];
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const mapArea = (a: Area, f: (x: number, y: number) => RingPoint): Area =>
  a.map((p) => p.map((r) => r.map(([x, y]) => f(x, y))));

export function areaBox(a: Area): Box | null {
  let b: Box | null = null;
  for (const p of a)
    for (const [x, y] of p[0] ?? [])
      if (!b) b = { x0: x, y0: y, x1: x, y1: y };
      else {
        b.x0 = Math.min(b.x0, x);
        b.y0 = Math.min(b.y0, y);
        b.x1 = Math.max(b.x1, x);
        b.y1 = Math.max(b.y1, y);
      }
  return b;
}
const signed = (r: Ring): number => {
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    s += r[j]![0] * r[i]![1] - r[i]![0] * r[j]![1];
  return s / 2;
};

type Multi = Parameters<typeof polygonClipping.union>[0];
const asMulti = (a: Area) => a as unknown as Multi;
/** 運算結果的每一圈最後一點和第一點相同：拿掉 */
const open = (m: unknown): Area =>
  (m as RingPoint[][][]).map((p) =>
    p.map((r) => {
      const [a, b] = [r[0], r[r.length - 1]];
      return a && b && a[0] === b[0] && a[1] === b[1] ? r.slice(0, -1) : r;
    }),
  );
/** 座標先對齊到很細的格子，運算才不會因為浮點誤差失敗 */
const snapped = (a: Area): Area =>
  mapArea(a, (x, y) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]);

/** 字型的外框（方向相反的是洞、筆畫可能互相重疊）→ 整理好的形狀 */
export function areaFromRings(rings: readonly Ring[]): Area {
  if (!rings.length) return [];
  let big = 0;
  for (const r of rings) {
    const s = signed(r);
    if (Math.abs(s) > Math.abs(big)) big = s;
  }
  const outer = rings.filter((r) => signed(r) * big > 0).map((r) => [r]);
  const holes = rings.filter((r) => signed(r) * big < 0).map((r) => [r]);
  try {
    const solid = polygonClipping.union(asMulti(snapped(outer)));
    return open(holes.length ? polygonClipping.difference(solid, asMulti(snapped(holes))) : solid);
  } catch {
    /* 運算失敗的字照原樣放成一塊：畫的時候用奇偶規則 */
    return [rings];
  }
}
/** 照形狀切成兩份：裡面、外面。運算失敗時整個算外面 */
export function splitArea(a: Area, by: Area): { inside: Area; outside: Area } {
  if (!a.length || !by.length) return { inside: [], outside: a };
  try {
    const [s, k] = [asMulti(snapped(a)), asMulti(snapped(by))];
    return {
      inside: open(polygonClipping.intersection(s, k)),
      outside: open(polygonClipping.difference(s, k)),
    };
  } catch {
    return { inside: [], outside: a };
  }
}

/** 折線的簡化（Douglas–Peucker）；頭尾不動 */
function thinned(p: readonly RingPoint[], by: number): RingPoint[] {
  if (p.length < 3) return [...p];
  const [a, b] = [p[0]!, p[p.length - 1]!];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let at = 0;
  let far = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [x, y] = p[i]!;
    const d = len
      ? Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / len
      : Math.hypot(x - a[0], y - a[1]);
    if (d > far) [far, at] = [d, i];
  }
  return far > by
    ? [...thinned(p.slice(0, at + 1), by).slice(0, -1), ...thinned(p.slice(at), by)]
    : [a, b];
}
/** 曲線變成幾刀直線：by 是最多離開原來的線多遠 */
export function facetArea(a: Area, by: number): Area {
  if (by <= 0) return a;
  return a.map((p) =>
    p.map((r) => {
      /* 從離中心最遠的點與它對面切成兩段，才不會依起點而變 */
      const [cx, cy] = [
        r.reduce((s, q) => s + q[0], 0) / r.length,
        r.reduce((s, q) => s + q[1], 0) / r.length,
      ];
      const farthest = (x: number, y: number) =>
        r.reduce(
          (m, q, i) =>
            Math.hypot(q[0] - x, q[1] - y) > Math.hypot(r[m]![0] - x, r[m]![1] - y) ? i : m,
          0,
        );
      const i = farthest(cx, cy);
      const turned = [...r.slice(i), ...r.slice(0, i)];
      const j = (farthest(r[i]![0], r[i]![1]) - i + r.length) % r.length;
      const out = [
        ...thinned(turned.slice(0, j + 1), by).slice(0, -1),
        ...thinned([...turned.slice(j), turned[0]!], by).slice(0, -1),
      ];
      return out.length > 2 ? out : r;
    }),
  );
}

export type CornerStyle = 'round' | 'chamfer';
const CORNER = Math.cos((24 * Math.PI) / 180);
/** 尖的角修圓或切掉：size 是從角往兩邊各讓多少（短的邊最多讓一半） */
export function cornerArea(a: Area, size: number, style: CornerStyle): Area {
  if (size <= 0) return a;
  return a.map((p) => p.map((r) => cornerRing(r, size, style)));
}
function cornerRing(r: Ring, size: number, style: CornerStyle): Ring {
  const n = r.length;
  const corners: number[] = [];
  for (let i = 0; i < n; i++) {
    const [p, q, s] = [r[(i + n - 1) % n]!, r[i]!, r[(i + 1) % n]!];
    const [ax, ay, bx, by] = [q[0] - p[0], q[1] - p[1], s[0] - q[0], s[1] - q[1]];
    const l = Math.hypot(ax, ay) * Math.hypot(bx, by);
    if (l && (ax * bx + ay * by) / l < CORNER) corners.push(i);
  }
  if (!corners.length) return r;
  const out: RingPoint[] = [];
  /* 每一段：這個角到下一個角，兩頭各剪掉一點 */
  const runs = corners.map((from, k) => {
    const to = corners[(k + 1) % corners.length]!;
    const pts: RingPoint[] = [r[from]!];
    for (let i = (from + 1) % n; ; i = (i + 1) % n) {
      pts.push(r[i]!);
      if (i === to) break;
    }
    let len = 0;
    for (let i = 1; i < pts.length; i++)
      len += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    const by = Math.min(size, len * 0.48);
    return trimmed(trimmed(pts, by).reverse(), by).reverse();
  });
  const steps = style === 'round' ? 6 : 1;
  runs.forEach((run, k) => {
    out.push(...run);
    const next = runs[(k + 1) % runs.length]!;
    const c = r[corners[(k + 1) % corners.length]!]!;
    const [a, b] = [run[run.length - 1]!, next[0]!];
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      out.push([
        u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
      ]);
    }
  });
  return out;
}
/** 從頭剪掉 by 這麼長 */
function trimmed(p: readonly RingPoint[], by: number): RingPoint[] {
  let left = by;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1]!, p[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l >= left) {
      const t = l ? left / l : 0;
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...p.slice(i)];
    }
    left -= l;
  }
  return p.slice(-2);
}

export type Side = 'left' | 'right' | 'up' | 'down';
/**
 * 把筆畫往一邊拉長 by：找一條只切過平行筆畫的線（往左右找橫筆、往上下找直筆），線外面的整個往外推，
 * 所以筆畫不會變粗。找不到時原樣傳回 null。
 */
export function stretchArea(a: Area, side: Side, by: number): Area | null {
  const box = areaBox(a);
  if (!box || by <= 0) return null;
  const across = side === 'left' || side === 'right';
  const sign = side === 'left' || side === 'up' ? -1 : 1;
  const [lo, hi] = across ? [box.x0, box.x1] : [box.y0, box.y1];
  const pick = (p: RingPoint) => (across ? p[0] : p[1]);
  const other = (p: RingPoint) => (across ? p[1] : p[0]);
  const thick = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 0.21;
  for (let i = 0; i < 26; i++) {
    /* 從最外面往中間找 */
    const q = 0.03 + (i / 25) * 0.5;
    const c = sign > 0 ? hi - (hi - lo) * q : lo + (hi - lo) * q;
    const hits: number[] = [];
    let slope = 0;
    for (const poly of a)
      for (const r of poly)
        for (let k = 0, j = r.length - 1; k < r.length; j = k++) {
          const [s, t] = [r[j]!, r[k]!];
          const [d0, d1] = [pick(s) - c, pick(t) - c];
          if (d0 > 0 === d1 > 0) continue;
          const lean = (other(t) - other(s)) / (pick(t) - pick(s));
          hits.push(other(s) - d0 * lean);
          slope = Math.max(slope, Math.abs(lean));
        }
    if (hits.length < 2 || slope > 0.12) continue;
    /* 切到的每一段都要像一筆那麼細；切在直筆裡面的話，拉長會變成一大塊 */
    hits.sort((m, n) => m - n);
    if (hits.some((h, n) => n % 2 && h - hits[n - 1]! > thick)) continue;
    return mapArea(a, (x, y) => {
      const out = ((across ? x : y) - c) * sign > 0 ? by * sign : 0;
      return across ? [x + out, y] : [x, y + out];
    });
  }
  return null;
}

const at = (v: number) => String(Math.round(v * 100) / 100 || 0);
/** SVG 的 d */
export const areaPath = (a: Area): string =>
  a
    .map((p) => p.map((r) => `M${r.map(([x, y]) => `${at(x)} ${at(y)}`).join('L')}Z`).join(''))
    .join('');
