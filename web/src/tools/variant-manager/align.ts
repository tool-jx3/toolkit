/**
 * 同一個位置裁切（2026-12-23）：給一張裁好的圖，在其他差分裡找出一樣的位置。
 *
 * 做法：亮度與透明度各一張平面，一起算「扣掉平均之後像不像」（正規化互相關，1＝一模一樣、和明暗無關）。
 * 先把圖縮到樣板的長邊約 32 px、每個位置都試；再從最像的幾個位置開始，一層一層放大修正，最後對到原圖的 1 px。
 * 純函式（不碰畫布），單元測試直接跑。
 */
export interface Plane {
  w: number;
  h: number;
  /** 亮度（0～1，透明的地方是 0） */
  l: Float32Array;
  /** 不透明度（0～1） */
  a: Float32Array;
}
export interface Placed {
  /** 左上角在圖上的位置（可以在圖外面） */
  x: number;
  y: number;
  /** 樣板的 1 px 是這張圖的幾 px */
  scale: number;
  /** 有多像（0～1） */
  score: number;
}
export const SCORE_GOOD = 0.8;
export const SCORE_OK = 0.55;
export type Verdict = 'good' | 'ok' | 'check';
export const verdictOf = (score: number): Verdict =>
  score >= SCORE_GOOD ? 'good' : score >= SCORE_OK ? 'ok' : 'check';

export function planeOf(data: ArrayLike<number>, w: number, h: number): Plane {
  const n = w * h;
  const [l, a] = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const q = data[p + 3]! / 255;
    a[i] = q;
    l[i] = ((0.299 * data[p]! + 0.587 * data[p + 1]! + 0.114 * data[p + 2]!) / 255) * q;
  }
  return { w, h, l, a };
}
/** 縮成一半（2 × 2 平均） */
export function halve(s: Plane): Plane {
  const [w, h] = [Math.max(1, s.w >> 1), Math.max(1, s.h >> 1)];
  const [l, a] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * 2 * s.w + x * 2;
      const r = s.w > 1 ? 1 : 0;
      const d = s.h > 1 ? s.w : 0;
      const i = y * w + x;
      l[i] = (s.l[p]! + s.l[p + r]! + s.l[p + d]! + s.l[p + d + r]!) / 4;
      a[i] = (s.a[p]! + s.a[p + r]! + s.a[p + d]! + s.a[p + d + r]!) / 4;
    }
  return { w, h, l, a };
}
/** 縮放到 k 倍（雙線性） */
export function resized(s: Plane, k: number): Plane {
  if (Math.abs(k - 1) < 1e-6) return s;
  const [w, h] = [Math.max(1, Math.round(s.w * k)), Math.max(1, Math.round(s.h * k))];
  const [l, a] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let y = 0; y < h; y++) {
    const fy = Math.min(s.h - 1, Math.max(0, (y + 0.5) / k - 0.5));
    const [y0, y1] = [Math.floor(fy), Math.min(s.h - 1, Math.floor(fy) + 1)];
    const v = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(s.w - 1, Math.max(0, (x + 0.5) / k - 0.5));
      const [x0, x1] = [Math.floor(fx), Math.min(s.w - 1, Math.floor(fx) + 1)];
      const u = fx - x0;
      const at = (c: Float32Array) =>
        (c[y0 * s.w + x0]! * (1 - u) + c[y0 * s.w + x1]! * u) * (1 - v) +
        (c[y1 * s.w + x0]! * (1 - u) + c[y1 * s.w + x1]! * u) * v;
      l[y * w + x] = at(s.l);
      a[y * w + x] = at(s.a);
    }
  }
  return { w, h, l, a };
}
/** 樣板上要比的點（大圖只取一部分）與扣掉平均的值 */
interface Probe {
  n: number;
  xs: Int32Array;
  ys: Int32Array;
  l: Float32Array;
  a: Float32Array;
  norm: number;
}
function probeOf(t: Plane, max: number): Probe {
  const step = Math.max(1, Math.ceil(Math.sqrt((t.w * t.h) / max)));
  const [xs, ys, l, a]: number[][] = [[], [], [], []];
  for (let y = step >> 1; y < t.h; y += step)
    for (let x = step >> 1; x < t.w; x += step) {
      xs!.push(x);
      ys!.push(y);
      l!.push(t.l[y * t.w + x]!);
      a!.push(t.a[y * t.w + x]!);
    }
  const n = xs!.length;
  const mean = (v: number[]) => v.reduce((s, q) => s + q, 0) / Math.max(1, n);
  const [ml, ma] = [mean(l!), mean(a!)];
  const dl = Float32Array.from(l!, (v) => v - ml);
  const da = Float32Array.from(a!, (v) => v - ma);
  let e = 0;
  for (let i = 0; i < n; i++) e += dl[i]! ** 2 + da[i]! ** 2;
  return {
    n,
    xs: Int32Array.from(xs!),
    ys: Int32Array.from(ys!),
    l: dl,
    a: da,
    norm: Math.sqrt(e),
  };
}
/** 樣板放在 (px, py) 有多像；圖外面當透明 */
function scoreAt(p: Probe, s: Plane, px: number, py: number): number {
  let [sl, sa, ql, qa, dot] = [0, 0, 0, 0, 0];
  for (let i = 0; i < p.n; i++) {
    const [x, y] = [p.xs[i]! + px, p.ys[i]! + py];
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) continue;
    const at = y * s.w + x;
    const [l, a] = [s.l[at]!, s.a[at]!];
    sl += l;
    sa += a;
    ql += l * l;
    qa += a * a;
    dot += l * p.l[i]! + a * p.a[i]!;
  }
  const v = ql - (sl * sl) / p.n + qa - (sa * sa) / p.n;
  if (v < 1e-6 || p.norm < 1e-4) return 0;
  return dot / (p.norm * Math.sqrt(v));
}
interface Spot {
  x: number;
  y: number;
  score: number;
}
/** 附近一格一格試，走到最像的地方 */
function climb(p: Probe, s: Plane, from: Spot, reach: number): Spot {
  let best = { ...from, score: scoreAt(p, s, from.x, from.y) };
  for (let turn = 0; turn < 12; turn++) {
    const c = best;
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) {
        if (!x && !y) continue;
        const score = scoreAt(p, s, c.x + x, c.y + y);
        if (score > best.score) best = { x: c.x + x, y: c.y + y, score };
      }
    if (best === c) break;
  }
  return best;
}
/** 每個位置都試；回傳最像、又不擠在一起的幾個 */
function sweep(p: Probe, t: Plane, s: Plane, keep: number): Spot[] {
  const [mx, my] = [Math.round(t.w * 0.3), Math.round(t.h * 0.3)];
  const top: Spot[] = [];
  for (let y = -my; y <= s.h - t.h + my; y++)
    for (let x = -mx; x <= s.w - t.w + mx; x++) {
      const score = scoreAt(p, s, x, y);
      if (top.length === keep && score <= top[keep - 1]!.score) continue;
      const near = top.findIndex((q) => Math.abs(q.x - x) <= 2 && Math.abs(q.y - y) <= 2);
      if (near >= 0) {
        if (score <= top[near]!.score) continue;
        top.splice(near, 1);
      }
      top.push({ x, y, score });
      top.sort((a, b) => b.score - a.score);
      if (top.length > keep) top.pop();
    }
  return top.length ? top : [{ x: 0, y: 0, score: 0 }];
}
const pyramid = (s: Plane, n: number): Plane[] => {
  const out = [s];
  while (out.length <= n) out.push(halve(out[out.length - 1]!));
  return out;
};
/** 樣板在圖上的位置；anyScale：大小不一樣也找（0.5～2 倍） */
export function locate(template: Plane, image: Plane, { anyScale = false } = {}): Placed {
  const long = Math.max(template.w, template.h);
  const levels = Math.max(0, Math.min(7, Math.ceil(Math.log2(long / 36))));
  const ts = pyramid(template, levels);
  const small = ts[levels]!;
  const probe = probeOf(small, 900);
  /* 試大小的時候要掃很多次，點少一點 */
  const quick = probeOf(small, 260);
  let k = 1;
  let spots: Spot[] = [];
  const base = pyramid(image, levels);
  if (anyScale) {
    /* 先用最小的圖每種大小試一次，挑幾種（一定有「一樣大」），再一層一層放大，位置和大小一起修正 */
    const tried = Array.from({ length: 29 }, (_, i) => 1.05 ** (i - 14)).map((q) => ({
      q,
      spot: sweep(quick, small, resized(base[levels]!, q), 1)[0]!,
    }));
    let picked = [...tried].sort((x, y) => y.spot.score - x.spot.score).slice(0, 5);
    if (!picked.includes(tried[14]!)) picked.push(tried[14]!);
    for (let lv = levels; lv >= 0; lv--) {
      const t = ts[lv]!;
      const side = Math.max(t.w, t.h);
      if (lv < levels && side > 700) break;
      const p = probeOf(t, 1500);
      const f = lv === levels ? 1 : 2;
      /* 大小換了，樣板的中心還是對著同一個地方 */
      const tryAt = (from: { q: number; spot: Spot }, q: number, zoom: number) => {
        const move = (v: number, half: number) =>
          Math.round(((v * zoom + half) * q) / from.q - half);
        const start = { x: move(from.spot.x, t.w / 2), y: move(from.spot.y, t.h / 2), score: 0 };
        return { q, spot: climb(p, resized(base[lv]!, q), start, zoom) };
      };
      picked = picked
        .map((one) => {
          let best = tryAt(one, one.q, f);
          for (const step of [1 + 2 / side, 1 + 1 / side])
            for (let turn = 0; turn < 4; turn++) {
              const [up, down] = [tryAt(best, best.q * step, 1), tryAt(best, best.q / step, 1)];
              const next = up.spot.score > down.spot.score ? up : down;
              if (next.spot.score <= best.spot.score) break;
              best = next;
            }
          return best;
        })
        .sort((x, y) => y.spot.score - x.spot.score)
        .slice(0, 2);
      if (Math.abs(picked[0]!.q - 1) < 0.02) {
        /* 幾乎一樣大就當成一樣大，圖不用重新取樣 */
        const same = tryAt(picked[0]!, 1, 1);
        if (same.spot.score > picked[0]!.spot.score - 0.012) picked[0] = same;
      }
    }
    k = picked[0]!.q;
  }
  const at = (lv: number) => resized(base[lv]!, k);
  spots = sweep(probe, small, at(levels), 5);
  for (let lv = levels - 1; lv >= 0; lv--) {
    /* 很大的圖要縮放時，最後一層不做（要好幾百 MB），差 1 px */
    if (!lv && k !== 1 && image.w * image.h * k * k > 8_000_000) {
      spots = spots.map((q) => ({ ...q, x: q.x * 2, y: q.y * 2 }));
      break;
    }
    const p = probeOf(ts[lv]!, 3000);
    const s = at(lv);
    spots = spots
      .map((q) => climb(p, s, { x: q.x * 2, y: q.y * 2, score: 0 }, lv === levels - 1 ? 2 : 1))
      .sort((a, b) => b.score - a.score)
      .slice(0, lv > 1 ? 3 : 1);
  }
  const best = spots[0]!;
  return {
    x: Math.round(best.x / k),
    y: Math.round(best.y / k),
    scale: 1 / k,
    score: Math.max(0, Math.min(1, best.score)),
  };
}
