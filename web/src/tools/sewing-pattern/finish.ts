/** 紙型的收尾：縫份的外框、對齊用的合印。純計算。 */
import type { Draft } from './draft';
import {
  add,
  along,
  areaOf,
  chain,
  crossesItself,
  dist,
  type Line,
  lengthOf,
  type P2,
  parallel,
} from './geom';
import { type Edge, edgeOf, finished, isFold, outlineOf, type Piece, type Ref } from './pattern';

export interface Allow {
  /** 縫份、下襬往內摺的份（公分） */
  seam: number;
  hem: number;
}
export function allowOf(v: Draft, p: Piece, e: Edge, a: Allow): number {
  if (e.kind === 'fold') return 0;
  const own = p.allow?.[e.name];
  if (own !== undefined)
    return own && e.name === 'centre' ? Math.max(a.seam, v.toy ? a.seam : own) : own;
  if (e.kind === 'seam') return a.seam;
  /* 門襟貼邊的邊：拷克或摺一點點就好 */
  if (e.name === 'openEdge') return 0;
  const frill = p.name.includes('荷葉');
  /* 領子、貼邊是兩層對縫，不是往內摺的 */
  if (p.part === 'collar' && p.id !== 'hood' && !frill) return a.seam;
  if (frill) return Math.min(a.hem, a.seam);
  /* 圓弧的下襬摺太寬會皺 */
  const round = p.part === 'cape' || (p.part === 'skirt' && v.d.skirt === 'flare');
  return round ? Math.min(a.hem, Math.max(1.5 * v.s, a.seam)) : a.hem;
}

const cross = (p: P2, d: P2, q: P2, e: P2): P2 | null => {
  const k = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(k) < 0.12) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / k;
  return add(p, d, t);
};
const dirAt = (l: Line, end: boolean): P2 => {
  const n = l.length;
  const [a, b] = end ? [l[n - 2]!, l[n - 1]!] : [l[0]!, l[1]!];
  const k = dist(a, b) || 1;
  return [(b[0] - a[0]) / k, (b[1] - a[1]) / k];
};
const unique = (l: Line): P2[] => l.filter((p, i) => !i || dist(p, l[i - 1]!) > 1e-5);

/** 加了縫份以後要剪的線（逆時針一圈） */
export function cutLine(v: Draft, p: Piece, a: Allow): P2[] {
  const edges = p.edges.map((e) => ({ e, pts: unique(e.pts) })).filter((q) => q.pts.length > 1);
  const rows = edges.map(({ e, pts }) => {
    const w = allowOf(v, p, e, a);
    return { e, w, pts, line: w ? parallel(pts, -w) : pts };
  });
  const out: P2[] = [];
  rows.forEach((r, i) => {
    const next = rows[(i + 1) % rows.length]!;
    out.push(...r.line);
    const corner = r.pts.at(-1)!;
    const [d, f] = [dirAt(r.pts, true), dirAt(next.pts, false)];
    const [from, to] = [r.line.at(-1)!, next.line[0]!];
    const far = Math.max(r.w, next.w) * 2.6 + 0.01;
    /* 下襬往內摺以後，兩端要和身側疊得剛好：身側的線照下襬翻過去 */
    const hemOf = (h: typeof r, s: typeof r, hd: P2, sd: P2): P2[] | null => {
      if (h.e.kind !== 'hem' || s.e.kind !== 'seam' || h.w <= s.w || h.w < 0.6 * v.s) return null;
      const base = h === r ? s.line[0]! : s.line.at(-1)!;
      const fold = cross(corner, hd, base, sd);
      if (!fold || dist(fold, corner) > far) return null;
      const k = 2 * (sd[0] * hd[0] + sd[1] * hd[1]);
      const mirrored: P2 = [k * hd[0] - sd[0], k * hd[1] - sd[1]];
      const outer = cross(h === r ? from : to, hd, fold, mirrored);
      if (!outer || dist(outer, corner) > far * 1.4) return null;
      return h === r ? [outer, fold] : [fold, outer];
    };
    const folded = hemOf(r, next, d, f) ?? hemOf(next, r, f, d);
    if (folded) {
      out.push(...folded);
      return;
    }
    const x = cross(from, d, to, f);
    if (x && dist(x, corner) <= far) out.push(x);
  });
  const line = tidy(chain(out));
  if (line.length > 1 && dist(line[0]!, line.at(-1)!) < 1e-5) line.pop();
  return line;
}
/** 內凹的角往外推會繞出小圈：把繞出來的圈剪掉 */
function tidy(l: P2[]): P2[] {
  let pts = l;
  for (let round = 0; round < 12; round++) {
    const n = pts.length;
    let cut: [number, number, P2] | null = null;
    outer: for (let i = 0; i < n; i++)
      for (let j = i + 2; j < Math.min(n + i - 1, i + 90); j++) {
        const [a, b, c, d] = [pts[i]!, pts[(i + 1) % n]!, pts[j % n]!, pts[(j + 1) % n]!];
        const r: P2 = [b[0] - a[0], b[1] - a[1]];
        const s: P2 = [d[0] - c[0], d[1] - c[1]];
        const k = r[0] * s[1] - r[1] * s[0];
        if (Math.abs(k) < 1e-12) continue;
        const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k;
        const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k;
        if (t <= 1e-7 || t >= 1 - 1e-7 || u <= 1e-7 || u >= 1 - 1e-7) continue;
        cut = [i, j, add(a, r, t)];
        break outer;
      }
    if (!cut) break;
    const [i, j, x] = cut;
    const loop = [x, ...Array.from({ length: j - i }, (_, q) => pts[(i + 1 + q) % n]!)];
    const rest = [x, ...Array.from({ length: n - (j - i) }, (_, q) => pts[(j + 1 + q) % n]!)];
    pts = Math.abs(areaOf(loop)) < Math.abs(areaOf(rest)) ? rest : loop;
  }
  return pts;
}

export interface Notch {
  at: P2;
  /** 往外的方向 */
  out: P2;
  /** 兩個一組＝後面 */
  twin: boolean;
}
/** 每一片的合印：從縫線算，兩邊的位置一定對得上 */
export function notchesOf(v: Draft): Map<string, Notch[]> {
  const find = (id: string) => v.cores.find((c) => c.id === id)!;
  /** core.邊 → 布上多遠的地方要記號 */
  const marks = new Map<string, { d: number; twin: boolean }[]>();
  const walk = (refs: readonly Ref[]) => {
    let from = 0;
    return refs.map((r) => {
      const e = edgeOf(find(r.core), r.edge);
      const size = finished(e);
      const w = { r, e, from, size };
      from += size;
      return w;
    });
  };
  for (const s of v.seams) {
    const [A, B] = [walk(s.a), walk(s.b)];
    const total = A.at(-1)!.from + A.at(-1)!.size;
    const cloth = Math.max(...[A, B].map((l) => l.reduce((q, w) => q + lengthOf(w.e.pts), 0)));
    const at: { f: number; twin: boolean }[] = [];
    const put = (f: number, twin = false) => at.push({ f, twin });
    for (const l of [A, B]) for (const w of l.slice(1)) put(w.from / total);
    if (s.id === 'armF') put(0.42);
    else if (s.id === 'armB') put(0.42, true);
    else if (cloth > total * 1.12) for (const f of [0.25, 0.5, 0.75]) put(f);
    else if (total > 14 * v.s && s.id !== 'neck') put(0.5);
    for (const { f, twin } of at)
      for (const l of [A, B]) {
        const w = l.findLast((q) => q.from <= f * total + 1e-6)!;
        const d = f * total - w.from;
        if (d < 0.4 * v.s || d > w.size - 0.4 * v.s) continue;
        const raw = rawOf(w.e, w.r.back ? w.size - d : d);
        const key = `${w.r.core}.${w.r.edge}`;
        const list = marks.get(key) ?? [];
        marks.set(key, list);
        if (raw !== null && !list.some((q) => Math.abs(q.d - raw) < 0.5 * v.s))
          list.push({ d: raw, twin });
      }
  }
  const out = new Map<string, Notch[]>();
  for (const p of v.pieces) {
    const list: Notch[] = [];
    for (const [name, from] of Object.entries(p.from)) {
      const e = p.edges.find((q) => q.name === name);
      if (!e) continue;
      for (const m of marks.get(from) ?? []) {
        for (const shift of m.twin ? [-0.35 * v.s, 0.35 * v.s] : [0]) {
          const { p: q, dir } = along(e.pts, m.d + shift);
          list.push({ at: q, out: [dir[1], -dir[0]], twin: m.twin });
        }
      }
    }
    out.set(p.id, list);
  }
  return out;
}
/** 縫好以後走到 d，布上走了多遠；落在褶子裡面就沒有 */
function rawOf(e: Edge, d: number): number | null {
  let [a, b] = [0, lengthOf(e.pts)];
  const len = b;
  for (let i = 0; i < 44; i++) {
    const m = (a + b) / 2;
    if (finished(e, m) < d) a = m;
    else b = m;
  }
  if ((e.zones ?? []).some((z) => z.finish === 0 && a > z.from - 0.01 && a < z.to + 0.01))
    return null;
  return Math.min(len, a);
}

/** 展開：摺雙的紙型變成整片 */
export function opened(p: Piece, line: Line): P2[] {
  if (!isFold(p)) return [...line];
  const f = p.edges.find((e) => e.kind === 'fold')!.pts;
  const x = f[0]![0];
  /* 摺雙都是直的，x 是固定的一個數 */
  const n = line.length;
  const on = (q: P2) => Math.abs(q[0] - x) < 1e-6;
  let start = line.findIndex((q, i) => on(q) && !on(line[(i + 1) % n]!));
  if (start < 0) start = 0;
  const half: P2[] = [];
  for (let i = 0; i < n; i++) {
    const q = line[(start + i) % n]!;
    half.push(q);
    if (i && on(q)) break;
  }
  const other = half
    .slice(1, -1)
    .reverse()
    .map(([u, y]): P2 => [2 * x - u, y]);
  return [...half, ...other];
}
export const badOutline = (l: Line): boolean => l.length < 3 || areaOf(l) <= 0 || crossesItself(l);
export const netLine = (p: Piece): P2[] => outlineOf(p.edges);
