/**
 * 字的中心線：霓虹管要像一根彎出來的玻璃管，不能是描邊的字。
 * 字先畫成黑白的點陣，用 Zhang–Suen 細線化削到剩一個像素寬，接成線段，再整理：
 * 去掉轉角長出來的毛刺、把被削成兩個 Y 的十字併回一點、在交叉的地方走直線、把削短的筆畫頭尾補回去、磨平鋸齒。
 * 純計算（不用畫布），座標是點陣的像素。
 */

export type Pt = [number, number];

export interface Stroke {
  points: Pt[];
  closed: boolean;
  /** 頭、尾是不是筆畫自己的盡頭（false＝接在別的筆畫上） */
  free?: [boolean, boolean];
}

export interface Bitmap {
  data: Uint8Array;
  w: number;
  h: number;
}

/* ---------- 細線化 ---------- */

/** 八個鄰居的順序：上、右上、右、右下、下、左下、左、左上（第 i 個是第 i 個位元） */
const RING = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
] as const;

/** 256 種鄰居的樣子各要不要削掉：位元 0、1＝Zhang–Suen 的兩個步驟，位元 2＝收尾（去掉多餘的直角） */
const RULES = (() => {
  const out = new Uint8Array(256);
  for (let m = 0; m < 256; m++) {
    const on = (i: number) => (m >> (i & 7)) & 1;
    let count = 0;
    let turns = 0;
    /* 去掉這一點之後，鄰居還連在一起嗎（四個角要靠旁邊的邊才算相連以外，八方向都算） */
    let parts = 0;
    for (let i = 0; i < 8; i++) {
      count += on(i);
      if (!on(i) && on(i + 1)) turns++;
      if (i % 2 === 0 && !on(i) && (on(i + 1) || on(i + 2))) parts++;
    }
    const [n, e, s, w] = [on(0), on(2), on(4), on(6)];
    if (count >= 2 && count <= 6 && turns === 1) {
      if (!(n && e && s) && !(e && s && w)) out[m] |= 1;
      if (!(n && e && w) && !(n && s && w)) out[m] |= 2;
    }
    if (count >= 2 && parts === 1 && (n || s) && (e || w)) out[m] |= 4;
  }
  return out;
})();

/** 削到一個像素寬。輸入不變，外圍一圈當作空的 */
export function thin({ data, w, h }: Bitmap): Bitmap {
  const g = data.slice();
  for (let x = 0; x < w; x++) {
    g[x] = 0;
    g[(h - 1) * w + x] = 0;
  }
  for (let y = 0; y < h; y++) {
    g[y * w] = 0;
    g[y * w + w - 1] = 0;
  }
  const step = RING.map(([dx, dy]) => dy * w + dx);
  const around = (i: number): number => {
    let m = 0;
    for (let b = 0; b < 8; b++) if (g[i + step[b]]) m |= 1 << b;
    return m;
  };
  let ink: number[] = [];
  g.forEach((v, i) => {
    if (v) ink.push(i);
  });
  for (let busy = true; busy; ) {
    busy = false;
    for (const rule of [1, 2]) {
      const gone = ink.filter((i) => RULES[around(i)] & rule);
      if (!gone.length) continue;
      busy = true;
      for (const i of gone) g[i] = 0;
      ink = ink.filter((i) => g[i]);
    }
  }
  for (const i of ink) if (RULES[around(i)] & 4) g[i] = 0;
  return { data: g, w, h };
}

/* ---------- 接成線 ---------- */

interface Edge {
  a: number;
  b: number;
  /** 從節點 a 走到節點 b（頭尾是節點的位置） */
  pts: Pt[];
  len: number;
}

const lengthOf = (p: readonly Pt[]): number => {
  let sum = 0;
  for (let i = 1; i < p.length; i++)
    sum += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return sum;
};

class Net {
  nodes: Pt[] = [];
  edges = new Set<Edge>();
  /** 沒有節點的圈（口、〇） */
  loops: Pt[][] = [];

  constructor({ data, w }: Bitmap) {
    const step = RING.map(([dx, dy]) => dy * w + dx);
    const at = (i: number): Pt => [i % w, Math.floor(i / w)];
    const near = (i: number): number[] => {
      const out: number[] = [];
      for (let b = 0; b < 8; b++) {
        const j = i + step[b];
        if (!data[j]) continue;
        /* 斜的鄰居：旁邊已經有直的接過去就不算 */
        if (b % 2 && (data[i + step[(b + 7) % 8]] || data[i + step[(b + 1) % 8]])) continue;
        out.push(j);
      }
      return out;
    };
    const ink: number[] = [];
    data.forEach((v, i) => {
      if (v) ink.push(i);
    });
    const links = new Map(ink.map((i) => [i, near(i)]));
    const linkOf = (i: number) => links.get(i) ?? [];
    /* 交叉的地方常有兩三個像素擠在一起：併成一個節點 */
    const home = new Map<number, number>();
    for (const i of ink) {
      if (home.has(i) || linkOf(i).length === 2) continue;
      const id = this.nodes.length;
      const group = [i];
      home.set(i, id);
      if (linkOf(i).length > 2)
        for (let q = 0; q < group.length; q++)
          for (const j of linkOf(group[q]))
            if (!home.has(j) && linkOf(j).length > 2) {
              home.set(j, id);
              group.push(j);
            }
      const sum = group.map(at).reduce((s, p) => [s[0] + p[0], s[1] + p[1]] as Pt, [0, 0] as Pt);
      this.nodes.push([sum[0] / group.length, sum[1] / group.length]);
    }
    const used = new Set<number>();
    for (const [i, id] of home) {
      for (const first of linkOf(i)) {
        if (used.has(first) || home.get(first) === id) continue;
        const trail: Pt[] = [this.nodes[id]];
        let prev = i;
        let cur = first;
        while (!home.has(cur)) {
          used.add(cur);
          trail.push(at(cur));
          const next = linkOf(cur).find((j) => j !== prev && (!used.has(j) || home.has(j)));
          if (next === undefined) break;
          prev = cur;
          cur = next;
        }
        const end = home.get(cur);
        if (end === undefined) continue;
        /* 兩個節點直接相鄰：只從編號小的那邊連一次 */
        if (trail.length === 1 && end < id) continue;
        trail.push(this.nodes[end]);
        this.add(id, end, trail);
      }
    }
    for (const i of ink) {
      if (used.has(i) || home.has(i)) continue;
      const trail: Pt[] = [];
      let cur: number | undefined = i;
      while (cur !== undefined) {
        used.add(cur);
        trail.push(at(cur));
        cur = linkOf(cur).find((j) => !used.has(j));
      }
      if (trail.length > 4) this.loops.push(trail);
    }
  }

  add(a: number, b: number, pts: Pt[]): void {
    this.edges.add({ a, b, pts, len: lengthOf(pts) });
  }

  degree(n: number): number {
    let d = 0;
    for (const e of this.edges) d += (e.a === n ? 1 : 0) + (e.b === n ? 1 : 0);
    return d;
  }

  /** 去掉從交叉點冒出來的短刺，最短的先去；只剩兩條的節點接成一條 */
  prune(limit: number): void {
    for (;;) {
      let worst: Edge | null = null;
      for (const e of this.edges) {
        if (e.len >= limit || (worst && e.len >= worst.len)) continue;
        const da = this.degree(e.a);
        const db = this.degree(e.b);
        if ((da === 1 && db > 2) || (db === 1 && da > 2)) worst = e;
      }
      if (!worst) return;
      this.edges.delete(worst);
      this.join(this.degree(worst.a) === 2 ? worst.a : worst.b);
    }
  }

  /** 節點只剩兩條線：接成一條 */
  private join(n: number): void {
    const mine = [...this.edges].filter((e) => e.a === n || e.b === n);
    if (mine.length !== 2 || mine.some((e) => e.a === e.b)) return;
    const [p, q] = mine;
    const from = p.b === n ? p.pts : [...p.pts].reverse();
    const to = q.a === n ? q.pts : [...q.pts].reverse();
    this.edges.delete(p);
    this.edges.delete(q);
    this.add(p.b === n ? p.a : p.b, q.a === n ? q.b : q.a, [...from, ...to.slice(1)]);
  }

  /** 兩個交叉點之間很短的一段：本來是同一個十字，併回一點 */
  fuse(limit: number): void {
    for (;;) {
      const e = [...this.edges].find(
        (x) => x.a !== x.b && x.len < limit && this.degree(x.a) > 2 && this.degree(x.b) > 2,
      );
      if (!e) return;
      this.edges.delete(e);
      const [p, q] = [this.nodes[e.a], this.nodes[e.b]];
      const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      this.nodes[e.a] = mid;
      for (const o of this.edges) {
        if (o.b === e.b) o.b = e.a;
        if (o.a === e.b) o.a = e.a;
        if (o.a === e.a) o.pts[0] = mid;
        if (o.b === e.a) o.pts[o.pts.length - 1] = mid;
      }
    }
  }
}

/** 從線的一端往裡看 reach 遠的方向（單位向量，往線的裡面） */
function heading(pts: readonly Pt[], fromEnd: boolean, reach: number, skip = 0): Pt {
  const p = fromEnd ? [...pts].reverse() : pts;
  let walked = 0;
  let start = p[0];
  let last = p[p.length - 1];
  for (let i = 1; i < p.length; i++) {
    walked += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (walked <= skip) start = p[i];
    if (walked >= reach + skip) {
      last = p[i];
      break;
    }
  }
  const d = Math.hypot(last[0] - start[0], last[1] - start[1]) || 1;
  return [(last[0] - start[0]) / d, (last[1] - start[1]) / d];
}

/** 每個交叉點：方向最接近一直線的兩條接起來走，其他的停在那裡 */
function thread(net: Net, width: number): (Stroke & { free: [boolean, boolean] })[] {
  interface End {
    e: Edge;
    tail: boolean;
    dir: Pt;
  }
  const list = [...net.edges];
  const ends: End[] = list.flatMap((e) => [
    { e, tail: false, dir: heading(e.pts, false, width * 0.9, width * 0.35) },
    { e, tail: true, dir: heading(e.pts, true, width * 0.9, width * 0.35) },
  ]);
  const mate = new Map<End, End>();
  net.nodes.forEach((_, n) => {
    const here = ends.filter((x) => (x.tail ? x.e.b : x.e.a) === n);
    const pairs: { p: End; q: End; s: number }[] = [];
    here.forEach((p, i) => {
      for (const q of here.slice(i + 1)) {
        if (p.e === q.e && p.e.len < width * 4) continue;
        pairs.push({ p, q, s: -(p.dir[0] * q.dir[0] + p.dir[1] * q.dir[1]) });
      }
    });
    pairs.sort((a, b) => b.s - a.s);
    /* 三岔路：只要不是直角就接（圓一點的框，兩邊本來就不在一直線上） */
    const bend = here.length === 3 ? 0.36 : 0.62;
    for (const { p, q, s } of pairs)
      if (s > bend && !mate.has(p) && !mate.has(q)) {
        mate.set(p, q);
        mate.set(q, p);
      }
  });
  const done = new Set<Edge>();
  const other = (x: End): End => ends.find((y) => y.e === x.e && y.tail !== x.tail) as End;
  const lone = (x: End) => net.degree(x.tail ? x.e.b : x.e.a) === 1;
  const follow = (from: End) => {
    const points: Pt[] = [];
    let cur: End | undefined = from;
    let closed = false;
    let last = from;
    while (cur) {
      last = other(cur);
      done.add(cur.e);
      const seq: Pt[] = cur.tail ? [...cur.e.pts].reverse() : cur.e.pts;
      points.push(...(points.length ? seq.slice(1) : seq));
      const next: End | undefined = mate.get(other(cur));
      if (next && done.has(next.e)) {
        closed = next === from;
        break;
      }
      cur = next;
    }
    if (closed) points.pop();
    return { points, closed, free: [lone(from), lone(last)] as [boolean, boolean] };
  };
  const out: (Stroke & { free: [boolean, boolean] })[] = [];
  for (const x of ends) if (!done.has(x.e) && !mate.has(x)) out.push(follow(x));
  for (const x of ends) if (!done.has(x.e)) out.push(follow(x));
  for (const l of net.loops) out.push({ points: l, closed: true, free: [false, false] });
  return out;
}

/** 前後各 r 點的平均：磨掉像素的鋸齒，開口的兩端不動 */
function relax({ points: p, closed }: Stroke, r: number): Stroke {
  const n = p.length;
  if (n < 4) return { points: p, closed };
  const points = p.map((_, i): Pt => {
    const q = closed ? Math.min(r, Math.floor(n / 3)) : Math.min(r, i, n - 1 - i);
    let x = 0;
    let y = 0;
    for (let j = i - q; j <= i + q; j++) {
      const c = p[((j % n) + n) % n];
      x += c[0];
      y += c[1];
    }
    return [x / (2 * q + 1), y / (2 * q + 1)];
  });
  return { points, closed };
}

/** 磨平之後，穿過去的線會離開交叉點一點：把接在別人身上的那一頭重新接到最近的線上 */
function mend(lines: readonly Stroke[], reach: number): void {
  for (const s of lines) {
    if (s.closed || !s.free) continue;
    s.free.forEach((free, tail) => {
      if (free) return;
      const at = tail ? s.points.length - 1 : 0;
      const [x, y] = s.points[at];
      let near = reach;
      let to: Pt | null = null;
      for (const o of lines) {
        const p = o.closed ? [...o.points, o.points[0]] : o.points;
        for (let i = 1; i < p.length; i++) {
          /* 自己接自己時，不要接回這一頭旁邊的那幾段 */
          if (o === s && Math.min(Math.abs(i - at), Math.abs(i - 1 - at)) < reach * 1.5) continue;
          const [ax, ay] = p[i - 1];
          const dx = p[i][0] - ax;
          const dy = p[i][1] - ay;
          const l = dx * dx + dy * dy;
          const t = l > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
          const q: Pt = [ax + dx * t, ay + dy * t];
          const d = Math.hypot(q[0] - x, q[1] - y);
          if (d < near) {
            near = d;
            to = q;
          }
        }
      }
      if (to) s.points[at] = to;
    });
  }
}

/** 拿掉幾乎在直線上的點 */
export function simplify(p: readonly Pt[], limit: number): Pt[] {
  if (p.length < 3) return [...p];
  const keep = new Uint8Array(p.length);
  keep[0] = 1;
  keep[p.length - 1] = 1;
  const todo: [number, number][] = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop() as [number, number];
    const dx = p[b][0] - p[a][0];
    const dy = p[b][1] - p[a][1];
    const d = Math.hypot(dx, dy);
    let far = limit;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const ex = p[i][0] - p[a][0];
      const ey = p[i][1] - p[a][1];
      const off = d > 0 ? Math.abs(ex * dy - ey * dx) / d : Math.hypot(ex, ey);
      if (off > far) {
        far = off;
        at = i;
      }
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return p.filter((_, i) => keep[i]);
}

/** 筆畫的平均粗細（像素）：墨的面積 ÷ 中心線的長度 */
export function strokeWidth(bmp: Bitmap, thinned: Bitmap): number {
  let ink = 0;
  let line = 0;
  for (let i = 0; i < bmp.data.length; i++) {
    ink += bmp.data[i] ? 1 : 0;
    line += thinned.data[i] ? 1 : 0;
  }
  return line ? ink / line : 0;
}

/**
 * 點（髮、寫裡的「丶」）：削完只剩一兩個像素，看不出方向。改用那一塊墨自己的長軸畫一小段，並從骨架裡拿掉。
 */
function dots(bmp: Bitmap, bone: Bitmap, width: number): Stroke[] {
  const { w, data } = bmp;
  const out: Stroke[] = [];
  const seen = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    if (!data[i] || seen[i]) continue;
    const blob = [i];
    seen[i] = 1;
    for (let q = 0; q < blob.length; q++)
      for (const [dx, dy] of RING) {
        const j = blob[q] + dy * w + dx;
        if (data[j] && !seen[j]) {
          seen[j] = 1;
          blob.push(j);
        }
      }
    const spine = blob.filter((j) => bone.data[j]);
    if (spine.length > width * 0.9 || blob.length < width) continue;
    let mx = 0;
    let my = 0;
    for (const j of blob) {
      mx += j % w;
      my += Math.floor(j / w);
    }
    mx /= blob.length;
    my /= blob.length;
    let xx = 0;
    let yy = 0;
    let xy = 0;
    for (const j of blob) {
      const dx = (j % w) - mx;
      const dy = Math.floor(j / w) - my;
      xx += dx * dx;
      yy += dy * dy;
      xy += dx * dy;
    }
    const a = Math.atan2(2 * xy, xx - yy) / 2;
    const spread = (xx + yy) / 2 + Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy);
    /* 長方形的半長＝標準差 × √3；兩頭各留四分之一個筆畫寬 */
    const half = Math.max(width * 0.16, Math.sqrt((3 * spread) / blob.length) - width * 0.25);
    const [cx, cy] = [Math.cos(a) * half, Math.sin(a) * half];
    for (const j of spine) bone.data[j] = 0;
    out.push({
      points: [
        [mx - cx, my - cy],
        [mx + cx, my + cy],
      ],
      closed: false,
      free: [true, true],
    });
  }
  return out;
}

/** 字的點陣 → 中心線 */
export function centreLines(bmp: Bitmap): Stroke[] {
  const bone = thin(bmp);
  const width = strokeWidth(bmp, bone);
  if (!width) return [];
  const small = dots(bmp, bone, width);
  const net = new Net(bone);
  net.prune(width * 0.62);
  net.fuse(width * 1.02);
  net.prune(width * 0.62);
  const { w, h, data } = bmp;
  const inside = (x: number, y: number) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    return ix >= 0 && iy >= 0 && ix < w && iy < h && data[iy * w + ix] === 1;
  };
  const smooth = thread(net, width).map((s) => ({
    ...relax(s, Math.max(2, Math.round(width * 0.4))),
    free: s.free,
  }));
  mend(smooth, width * 0.8);
  const lines = smooth
    .map((s) => {
      if (s.closed) return s;
      /* 細線化會把筆畫的頭尾削掉半個筆畫寬：順著方向補回去，不超出字的墨 */
      const grow = (tail: boolean) => {
        const p = s.points;
        const [dx, dy] = heading(p, tail, width * 1.4, width * 0.3);
        const end = tail ? p[p.length - 1] : p[0];
        let far = 0;
        for (let q = 1; q <= width * 0.5; q++) {
          if (!inside(end[0] - dx * (q + width * 0.3), end[1] - dy * (q + width * 0.3))) break;
          far = q;
        }
        if (far < 1) return;
        const to: Pt = [end[0] - dx * far, end[1] - dy * far];
        if (tail) p.push(to);
        else p.unshift(to);
      };
      if (s.free[0]) grow(false);
      if (s.free[1]) grow(true);
      return s;
    })
    .filter((s) => s.closed || lengthOf(s.points) > width * 0.5 || s.points.length === 1)
    .map((s) => ({ closed: s.closed, points: simplify(s.points, 0.35), free: s.free }));
  return [...lines, ...small];
}

/** 只留字的邊緣一圈（寬 t 像素）：筆畫很粗的字型，霓虹管沿著字的邊走 */
export function rimOf({ data, w, h }: Bitmap, t: number): Bitmap {
  /* 到墨外面的距離（方格距離，兩趟掃描） */
  const far = new Uint16Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!data[i]) continue;
      far[i] = x && y ? Math.min(far[i - 1], far[i - w], far[i - w - 1]) + 1 : 1;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!data[i]) continue;
      const near =
        x < w - 1 && y < h - 1 ? Math.min(far[i + 1], far[i + w], far[i + w + 1]) + 1 : 1;
      if (near < far[i]) far[i] = near;
    }
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = far[i] > 0 && far[i] <= t ? 1 : 0;
  return { data: out, w, h };
}
