/**
 * 多邊形網格（面可以是四邊形、三角形或更多邊）與常用的建模動作：示範用的模型都用這裡的函式現算，
 * 線框畫的是真正的面，不是三角形。純計算，不依賴 three.js。
 */
export type V3 = readonly [number, number, number];

/** 面的標記，決定顏色：0 原本的樣子、1 操作的對象、2 新長出來的、3 出問題的、4～6 其他分組 */
export type Tag = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export interface Face {
  v: number[];
  tag: Tag;
}
export interface Poly {
  p: V3[];
  f: Face[];
}

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-12 ? mul(a, 1 / l) : [0, 0, 0];
};
export const mix = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const TAU = Math.PI * 2;
/** 固定的亂數：同一個 n 每次都一樣 */
export const rnd = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const rotY = ([x, y, z]: V3, a: number): V3 => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x * c + z * s, y, -x * s + z * c];
};
export const rotX = ([x, y, z]: V3, a: number): V3 => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x, y * c - z * s, y * s + z * c];
};
export const rotZ = ([x, y, z]: V3, a: number): V3 => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x * c - y * s, x * s + y * c, z];
};

const face = (v: number[], tag: Tag = 0): Face => ({ v, tag });
export const copy = (m: Poly): Poly => ({
  p: [...m.p],
  f: m.f.map((f) => ({ v: [...f.v], tag: f.tag })),
});
export const map = (m: Poly, fn: (p: V3, i: number) => V3): Poly => ({ p: m.p.map(fn), f: m.f });
export const move = (m: Poly, d: V3): Poly => map(m, (p) => add(p, d));
export const scale = (m: Poly, s: V3 | number): Poly => {
  const k: V3 = typeof s === 'number' ? [s, s, s] : s;
  return map(m, (p) => [p[0] * k[0], p[1] * k[1], p[2] * k[2]]);
};
export const flip = (m: Poly): Poly => ({
  p: m.p,
  f: m.f.map((f) => ({ v: [...f.v].reverse(), tag: f.tag })),
});
export const tagAll = (m: Poly, tag: Tag): Poly => ({ p: m.p, f: m.f.map((f) => face(f.v, tag)) });
export const retag = (m: Poly, fn: (f: Face, i: number) => Tag): Poly => ({
  p: m.p,
  f: m.f.map((f, i) => face(f.v, fn(f, i))),
});
export function join(...list: Poly[]): Poly {
  const out: Poly = { p: [], f: [] };
  for (const m of list) {
    const o = out.p.length;
    for (const p of m.p) out.p.push(p);
    for (const f of m.f)
      out.f.push(
        face(
          f.v.map((i) => i + o),
          f.tag,
        ),
      );
  }
  return out;
}

export const normalOf = (m: Poly, f: Face): V3 => {
  /* Newell：不在同一個平面上的面也算得出來 */
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < f.v.length; i++) {
    const a = m.p[f.v[i]];
    const b = m.p[f.v[(i + 1) % f.v.length]];
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return unit([x, y, z]);
};
export const centerOf = (m: Poly, f: Face): V3 =>
  mul(
    f.v.reduce<V3>((s, i) => add(s, m.p[i]), [0, 0, 0]),
    1 / f.v.length,
  );
export const cornersOf = (m: Poly, f: Face): V3[] => f.v.map((i) => m.p[i]);

/** 每條邊被幾個面用到 */
export function edgesOf(m: Poly): Map<string, { a: number; b: number; faces: number[] }> {
  const out = new Map<string, { a: number; b: number; faces: number[] }>();
  m.f.forEach((f, i) => {
    f.v.forEach((a, k) => {
      const b = f.v[(k + 1) % f.v.length];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      const e = out.get(key);
      if (e) e.faces.push(i);
      else out.set(key, { a: Math.min(a, b), b: Math.max(a, b), faces: [i] });
    });
  });
  return out;
}
export const edgeLines = (m: Poly): V3[] =>
  [...edgesOf(m).values()].flatMap((e) => [m.p[e.a], m.p[e.b]]);
/** 只有一個面（破洞）或三個面以上的邊有幾條：0 才是封閉的 */
export const badEdges = (m: Poly): number =>
  [...edgesOf(m).values()].filter((e) => e.faces.length !== 2).length;
export const triCount = (m: Poly): number => m.f.reduce((n, f) => n + f.v.length - 2, 0);

/** 位置一樣的點合成一個 */
export function weld(m: Poly, eps = 1e-5): Poly {
  const seen = new Map<string, number>();
  const p: V3[] = [];
  const to = m.p.map((q) => {
    const key = q.map((v) => Math.round(v / eps)).join();
    const old = seen.get(key);
    if (old !== undefined) return old;
    seen.set(key, p.length);
    p.push(q);
    return p.length - 1;
  });
  const f = m.f
    .map((x) => {
      const v = x.v.map((i) => to[i]);
      return face(
        v.filter((i, k) => i !== v[(k + 1) % v.length]),
        x.tag,
      );
    })
    .filter((x) => x.v.length > 2);
  return { p, f };
}

/* ---------- 基本形狀 ---------- */

/** 照每一軸的切線位置做出的方塊（切線可以不等距：示範加迴圈邊時用） */
export function boxAt(xs: number[], ys: number[], zs: number[]): Poly {
  const side = (
    us: number[],
    vs: number[],
    at: (u: number, v: number) => V3,
    turned: boolean,
  ): Poly => {
    const m: Poly = { p: [], f: [] };
    for (const v of vs) for (const u of us) m.p.push(at(u, v));
    for (let j = 0; j + 1 < vs.length; j++)
      for (let i = 0; i + 1 < us.length; i++) {
        const a = j * us.length + i;
        const q = [a, a + 1, a + us.length + 1, a + us.length];
        m.f.push(face(turned ? q.reverse() : q));
      }
    return m;
  };
  const [x0, x1] = [xs[0], xs[xs.length - 1]];
  const [y0, y1] = [ys[0], ys[ys.length - 1]];
  const [z0, z1] = [zs[0], zs[zs.length - 1]];
  return weld(
    join(
      side(xs, zs, (x, z) => [x, y1, z], true),
      side(xs, zs, (x, z) => [x, y0, z], false),
      side(xs, ys, (x, y) => [x, y, z1], false),
      side(xs, ys, (x, y) => [x, y, z0], true),
      side(zs, ys, (z, y) => [x1, y, z], true),
      side(zs, ys, (z, y) => [x0, y, z], false),
    ),
  );
}
export const cuts = (size: number, n: number, from = -size / 2): number[] =>
  Array.from({ length: n + 1 }, (_, i) => from + (size * i) / n);
/** 底部在 y＝0 的方塊；面的順序固定：上、下、前、後、右、左 */
export const box = (w: number, h: number, d: number, nx = 1, ny = 1, nz = 1): Poly =>
  boxAt(cuts(w, nx), cuts(h, ny, 0), cuts(d, nz));
export const TOP = 0;
export const FRONT = 2;

export function plane(w: number, d: number, nx = 1, nz = 1, y = 0): Poly {
  const m: Poly = { p: [], f: [] };
  for (const z of cuts(d, nz)) for (const x of cuts(w, nx)) m.p.push([x, y, z]);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      m.f.push(face([a, a + nx + 1, a + nx + 2, a + 1]));
    }
  return m;
}

/** 一圈一圈的點接成面（每圈點數一樣、從下到上、從上面看逆時針） */
export function skin(
  rings: V3[][],
  o: { closed?: boolean; bottom?: boolean; top?: boolean; loop?: boolean } = {},
): Poly {
  const { closed = true, bottom = false, top = false, loop = false } = o;
  const n = rings[0].length;
  const m: Poly = { p: rings.flat(), f: [] };
  const rows = loop ? rings.length : rings.length - 1;
  for (let j = 0; j < rows; j++) {
    const k = (j + 1) % rings.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const b = (i + 1) % n;
      m.f.push(face([j * n + i, j * n + b, k * n + b, k * n + i]));
    }
  }
  if (bottom) m.f.push(face(Array.from({ length: n }, (_, i) => n - 1 - i)));
  if (top) m.f.push(face(Array.from({ length: n }, (_, i) => (rings.length - 1) * n + i)));
  return m;
}
/** 水平的一圈點（從上面看逆時針） */
export const ring = (r: number, y: number, n: number, turn = 0): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + turn;
    return [Math.cos(a) * r, y, -Math.sin(a) * r];
  });
export const cylinder = (r: number, h: number, n = 24, rows = 1, r2 = r): Poly =>
  skin(
    cuts(h, rows, 0).map((y) => ring(lerp(r, r2, y / h), y, n)),
    { bottom: true, top: true },
  );
export function cone(r: number, h: number, n = 24): Poly {
  const m: Poly = { p: [...ring(r, 0, n), [0, h, 0]], f: [] };
  for (let i = 0; i < n; i++) m.f.push(face([i, (i + 1) % n, n]));
  m.f.push(face(Array.from({ length: n }, (_, i) => n - 1 - i)));
  return m;
}
/** 經緯線的球（極點是三角形），中心在原點 */
export function sphere(r = 1, n = 24, rows = 12): Poly {
  const m = skin(
    Array.from({ length: rows - 1 }, (_, j) => {
      const a = -Math.PI / 2 + ((j + 1) / rows) * Math.PI;
      return ring(Math.cos(a) * r, Math.sin(a) * r, n);
    }),
  );
  const lo = m.p.push([0, -r, 0]) - 1;
  const hi = m.p.push([0, r, 0]) - 1;
  const last = (rows - 2) * n;
  for (let i = 0; i < n; i++) {
    m.f.push(face([(i + 1) % n, i, lo]));
    m.f.push(face([last + i, last + ((i + 1) % n), hi]));
  }
  return m;
}
/** 方塊吹成的球：全部是四邊形 */
export const quadSphere = (r = 1, n = 6): Poly => {
  const t = Array.from({ length: n + 1 }, (_, i) => Math.tan(((i / n) * 2 - 1) * (Math.PI / 4)));
  return map(boxAt(t, t, t), (p) => mul(unit(p), r));
};
export function torus(big: number, small: number, n = 28, k = 10): Poly {
  return skin(
    Array.from({ length: k }, (_, j) => {
      const a = (j / k) * TAU;
      return ring(big + Math.cos(a) * small, Math.sin(a) * small, n);
    }),
    { loop: true },
  );
}
/** 輪廓（半徑、高度，從下到上）繞中心軸轉 turn 圈 */
export function lathe(profile: readonly (readonly [number, number])[], n = 24, turn = 1): Poly {
  const full = turn > 0.9999;
  const rings = profile.map(([r, y]) =>
    Array.from({ length: full ? n : n + 1 }, (_, i): V3 => {
      const a = (i / n) * TAU * turn;
      return [Math.cos(a) * r, y, -Math.sin(a) * r];
    }),
  );
  return weld(skin(rings, { closed: full }));
}

/** 沿著路徑擺斷面。斷面在 XY 平面（逆時針），scaleAt 讓粗細改變 */
export function sweep(
  path: V3[],
  section: readonly (readonly [number, number])[],
  o: { cap?: boolean; scaleAt?: (t: number) => number; up?: V3 } = {},
): Poly {
  const { cap = true, scaleAt = () => 1 } = o;
  const tan = path.map((_, i) =>
    unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])),
  );
  let side = unit(cross(o.up ?? (Math.abs(tan[0][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]), tan[0]));
  const rings = path.map((p, i) => {
    side = unit(sub(side, mul(tan[i], dot(side, tan[i]))));
    const up = cross(tan[i], side);
    const k = scaleAt(path.length > 1 ? i / (path.length - 1) : 0);
    return section.map(([x, y]) => add(p, add(mul(side, x * k), mul(up, y * k))));
  });
  return skin(rings, { bottom: cap, top: cap });
}
export const circle = (r: number, n = 12): [number, number][] =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]);
export const tube = (path: V3[], r: number, n = 10, scaleAt?: (t: number) => number): Poly =>
  sweep(path, circle(r, n), { scaleAt });
export const bezier = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => {
  const u = 1 - t;
  return add(
    add(mul(a, u * u * u), mul(b, 3 * u * u * t)),
    add(mul(c, 3 * u * t * t), mul(d, t * t * t)),
  );
};
/** 平面上的形狀（逆時針，XY）往 Z 拉出厚度，中間在 z＝0 */
export const slab = (shape: readonly (readonly [number, number])[], thick: number): Poly =>
  skin(
    [-thick / 2, thick / 2].map((z) => shape.map(([x, y]): V3 => [x, y, z])),
    { bottom: true, top: true },
  );

/* ---------- 建模動作 ---------- */

/** 選到的面整塊往外擠出（by：往法線多少，或直接給方向） */
export function extrude(m: Poly, pick: number[], by: number | V3, tag: Tag = 2): Poly {
  const out = copy(m);
  const chosen = new Set(pick);
  const dir: V3 =
    typeof by === 'number'
      ? mul(unit(pick.reduce<V3>((s, i) => add(s, normalOf(m, m.f[i])), [0, 0, 0])), by)
      : by;
  const lifted = new Map<number, number>();
  const up = (i: number) => {
    let j = lifted.get(i);
    if (j === undefined) {
      j = out.p.push(add(m.p[i], dir)) - 1;
      lifted.set(i, j);
    }
    return j;
  };
  for (const e of edgesOf(m).values()) {
    const inside = e.faces.filter((i) => chosen.has(i));
    if (inside.length !== 1) continue;
    const v = m.f[inside[0]].v;
    const k = v.indexOf(e.a);
    const [a, b] = v[(k + 1) % v.length] === e.b ? [e.a, e.b] : [e.b, e.a];
    out.f.push(face([a, b, up(b), up(a)], tag));
  }
  for (const i of pick) out.f[i].v = m.f[i].v.map(up);
  return out;
}

/** 在一個面裡面往內縮 amt，再沿法線推 depth；中間那一面留在原來的編號 */
export function inset(m: Poly, at: number, amt: number, depth = 0, tag: Tag = 2): Poly {
  const out = copy(m);
  const f = m.f[at];
  const n = normalOf(m, f);
  const p = cornersOf(m, f);
  const ids = p.map((q, i) => {
    const a = unit(sub(p[(i + p.length - 1) % p.length], q));
    const b = unit(sub(p[(i + 1) % p.length], q));
    const half = Math.acos(clamp(dot(a, b), -1, 1)) / 2;
    const to = unit(add(a, b));
    return out.p.push(add(add(q, mul(to, amt / Math.max(0.2, Math.sin(half)))), mul(n, depth))) - 1;
  });
  f.v.forEach((a, i) => {
    const k = (i + 1) % f.v.length;
    out.f.push(face([a, f.v[k], ids[k], ids[i]], tag));
  });
  out.f[at].v = ids;
  return out;
}

/** 十二條邊都倒角的方塊（底部在 y＝0）；seg＝1 是平的斜面，越多越圓 */
export function bevelBox(
  w: number,
  h: number,
  d: number,
  r: number,
  seg: number,
  tag: Tag = 2,
): Poly {
  const half: V3 = [w / 2, h / 2, d / 2];
  const at = (s: V3, dir: V3): V3 => [
    s[0] * (half[0] - r) + dir[0] * r,
    s[1] * (half[1] - r) + dir[1] * r + half[1],
    s[2] * (half[2] - r) + dir[2] * r,
  ];
  const m: Poly = { p: [], f: [] };
  const push = (pts: V3[], out: V3, t: Tag) => {
    const o = m.p.length;
    m.p.push(...pts);
    const f = face(
      pts.map((_, i) => o + i),
      t,
    );
    if (dot(normalOf(m, f), out) < 0) f.v.reverse();
    m.f.push(f);
  };
  const axis = (i: number, s: number): V3 => [i === 0 ? s : 0, i === 1 ? s : 0, i === 2 ? s : 0];
  const signs = [-1, 1];
  for (let i = 0; i < 3; i++) {
    const [j, k] = [(i + 1) % 3, (i + 2) % 3];
    for (const s of signs) {
      const out = axis(i, s);
      const c = (a: number, b: number) => at(add(out, add(axis(j, a), axis(k, b))), out);
      push([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], out, 0);
      /* 沿著 i 軸的四條邊 */
    }
    for (const a of signs)
      for (const b of signs)
        for (let q = 0; q < seg; q++) {
          const dir = (t: number) =>
            add(
              mul(axis(j, a), Math.cos((t * Math.PI) / 2)),
              mul(axis(k, b), Math.sin((t * Math.PI) / 2)),
            );
          const [u, v] = [dir(q / seg), dir((q + 1) / seg)];
          const lo = add(axis(i, -1), add(axis(j, a), axis(k, b)));
          const hi = add(axis(i, 1), add(axis(j, a), axis(k, b)));
          push([at(lo, u), at(hi, u), at(hi, v), at(lo, v)], add(u, v), tag);
        }
  }
  for (const a of signs)
    for (const b of signs)
      for (const c of signs) {
        const s: V3 = [a, b, c];
        const dir = (i: number, j: number): V3 => {
          const w3 = [i, j, seg - i - j].map((t) => Math.sin(((t / seg) * Math.PI) / 2));
          return unit([a * w3[0], b * w3[1], c * w3[2]]);
        };
        for (let i = 0; i < seg; i++)
          for (let j = 0; i + j < seg; j++) {
            push([at(s, dir(i, j)), at(s, dir(i + 1, j)), at(s, dir(i, j + 1))], s, tag);
            if (i + j + 1 < seg)
              push([at(s, dir(i + 1, j)), at(s, dir(i + 1, j + 1)), at(s, dir(i, j + 1))], s, tag);
          }
      }
  return r > 1e-4 ? weld(m) : box(w, h, d);
}

/**
 * 細分曲面（Catmull–Clark）一次。crease：每條邊多硬（0 照常變圓、1 完全保留稜角）。
 * 回傳新的網格與留給下一次的 crease。
 */
export function subdivide(
  m: Poly,
  crease: ReadonlyMap<string, number> = new Map(),
): { mesh: Poly; crease: Map<string, number> } {
  const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const edges = edgesOf(m);
  const p: V3[] = [];
  const mid = m.f.map((f) => centerOf(m, f));
  const around = m.p.map(() => ({ faces: [] as number[], edges: [] as string[] }));
  m.f.forEach((f, i) => {
    for (const v of f.v) around[v].faces.push(i);
  });
  const hard = new Map<string, number>();
  for (const [k, e] of edges) {
    around[e.a].edges.push(k);
    around[e.b].edges.push(k);
    hard.set(k, e.faces.length !== 2 ? 1 : clamp(crease.get(k) ?? 0));
  }
  const half = (k: string): V3 => {
    const e = edges.get(k);
    return e ? mix(m.p[e.a], m.p[e.b], 0.5) : [0, 0, 0];
  };
  m.p.forEach((q, i) => {
    const { faces, edges: es } = around[i];
    const n = es.length;
    if (!n) {
      p.push(q);
      return;
    }
    const f = mul(
      faces.reduce<V3>((s, k) => add(s, mid[k]), [0, 0, 0]),
      1 / Math.max(1, faces.length),
    );
    const r = mul(
      es.reduce<V3>((s, k) => add(s, half(k)), [0, 0, 0]),
      1 / n,
    );
    const smooth = mul(add(add(f, mul(r, 2)), mul(q, n - 3)), 1 / n);
    const sharp = es.filter((k) => (hard.get(k) ?? 0) > 0);
    const weight = sharp.reduce((s, k) => s + (hard.get(k) ?? 0), 0) / Math.max(1, sharp.length);
    if (sharp.length < 2) p.push(smooth);
    else if (sharp.length === 2)
      p.push(mix(smooth, add(mul(q, 0.5), mul(add(half(sharp[0]), half(sharp[1])), 0.25)), weight));
    else p.push(mix(smooth, q, weight));
  });
  const fp = mid.map((c) => p.push(c) - 1);
  const ep = new Map<string, number>();
  const next = new Map<string, number>();
  for (const [k, e] of edges) {
    const h = half(k);
    const s = hard.get(k) ?? 0;
    const soft = e.faces.length === 2 ? mix(h, mix(mid[e.faces[0]], mid[e.faces[1]], 0.5), 0.5) : h;
    const id = p.push(mix(soft, h, s)) - 1;
    ep.set(k, id);
    if (s > 0) {
      next.set(key(e.a, id), s);
      next.set(key(e.b, id), s);
    }
  }
  const f: Face[] = [];
  m.f.forEach((x, i) => {
    x.v.forEach((v, k) => {
      const a = ep.get(key(v, x.v[(k + 1) % x.v.length])) ?? 0;
      const b = ep.get(key(x.v[(k + x.v.length - 1) % x.v.length], v)) ?? 0;
      f.push(face([v, a, fp[i], b], x.tag));
    });
  });
  return { mesh: { p, f }, crease: next };
}
export function smooth(m: Poly, times: number, crease?: ReadonlyMap<string, number>): Poly {
  let cur = m;
  let c = crease ?? new Map<string, number>();
  for (let i = 0; i < times; i++) {
    const r = subdivide(cur, c);
    cur = r.mesh;
    c = r.crease;
  }
  return cur;
}

/** 全部切成三角形 */
export const triangulate = (m: Poly): Poly => ({
  p: m.p,
  f: m.f.flatMap((f) => f.v.slice(2).map((v, i) => face([f.v[0], f.v[i + 1], v], f.tag))),
});

/**
 * 從距離場做出大小一致的四邊形網格（surface nets）：field < 0 是裡面。
 * 邊長 cell 的格子，每個跨過表面的格子放一個點。
 */
export function meshField(
  field: (x: number, y: number, z: number) => number,
  half: V3,
  cell: number,
): Poly {
  const n = half.map((h) => Math.ceil(h / cell) * 2 + 2);
  const o = n.map((c) => (-c * cell) / 2);
  const [nx, ny, nz] = n.map((c) => c + 1);
  const val = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        val[id(i, j, k)] = field(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const m: Poly = { p: [], f: [] };
  const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
  for (let k = 0; k + 1 < nz; k++)
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        const v = CORNERS.map(([a, b, c]) => val[id(i + a, j + b, k + c)]);
        let s: V3 = [0, 0, 0];
        let hits = 0;
        for (let a = 0; a < 8; a++)
          for (let x = 0; x < 3; x++) {
            const b = a | (1 << x);
            if (b === a || v[a] < 0 === v[b] < 0) continue;
            const t = v[a] / (v[a] - v[b]);
            const [ca, cb] = [CORNERS[a], CORNERS[b]];
            s = add(s, [lerp(ca[0], cb[0], t), lerp(ca[1], cb[1], t), lerp(ca[2], cb[2], t)]);
            hits++;
          }
        if (!hits) continue;
        at[id(i, j, k)] =
          m.p.push([
            o[0] + (i + s[0] / hits) * cell,
            o[1] + (j + s[1] / hits) * cell,
            o[2] + (k + s[2] / hits) * cell,
          ]) - 1;
      }
  const step = [1, nx, nx * ny];
  for (let k = 1; k + 1 < nz; k++)
    for (let j = 1; j + 1 < ny; j++)
      for (let i = 1; i + 1 < nx; i++)
        for (let x = 0; x < 3; x++) {
          const a = id(i, j, k);
          const inside = val[a] < 0;
          if (inside === val[a + step[x]] < 0) continue;
          const [u, w] = [step[(x + 1) % 3], step[(x + 2) % 3]];
          const q = [at[a], at[a - u], at[a - u - w], at[a - w]];
          m.f.push(face(inside ? q : q.reverse()));
        }
  return m;
}
/** 距離場：球、方塊、圓柱、融合 */
export const ballF = (c: V3, r: number) => (x: number, y: number, z: number) =>
  Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const boxF = (c: V3, h: V3) => (x: number, y: number, z: number) => {
  const q = [Math.abs(x - c[0]) - h[0], Math.abs(y - c[1]) - h[1], Math.abs(z - c[2]) - h[2]];
  return (
    Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) +
    Math.min(Math.max(q[0], q[1], q[2]), 0)
  );
};
export const blend = (a: number, b: number, k: number): number => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/**
 * 減面：每次收掉「離原本表面最近」的一條邊（二次誤差），直到剩 goals 裡的三角形數。
 * goals 從多到少，回傳每一個目標時的樣子。
 */
export function decimate(m: Poly, goals: readonly number[]): Poly[] {
  const src = weld(triangulate(m));
  const p = src.p.map((q): number[] => [...q]);
  const tris = src.f.map((f) => [...f.v]);
  const alive = tris.map(() => true);
  const near = p.map(() => new Set<number>());
  const Q = p.map(() => new Float64Array(10));
  const plane4 = (t: number[]): [V3, number] => {
    const [a, b, c] = t.map((i) => p[i] as unknown as V3);
    const n = unit(cross(sub(b, a), sub(c, a)));
    return [n, -dot(n, a)];
  };
  tris.forEach((t, i) => {
    const [n, d] = plane4(t);
    const [a, b, c] = n;
    const q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
    for (const v of t) {
      near[v].add(i);
      for (let k = 0; k < 10; k++) Q[v][k] += q[k];
    }
  });
  const err = (u: number, v: number, x: V3) => {
    const q = (k: number) => Q[u][k] + Q[v][k];
    const [a, b, c] = x;
    return (
      q(0) * a * a +
      2 * q(1) * a * b +
      2 * q(2) * a * c +
      2 * q(3) * a +
      q(4) * b * b +
      2 * q(5) * b * c +
      2 * q(6) * b +
      q(7) * c * c +
      2 * q(8) * c +
      q(9)
    );
  };
  const cost = new Map<string, { c: number; u: number; v: number; at: V3 }>();
  const rate = (u: number, v: number) => {
    const [a, b] = [p[u] as unknown as V3, p[v] as unknown as V3];
    const l = len(sub(a, b));
    let best = { c: Number.POSITIVE_INFINITY, u, v, at: a };
    for (const at of [a, b, mix(a, b, 0.5)]) {
      /* 加一點邊長，平面上也先收短的，三角形才不會又細又長 */
      const c = err(u, v, at) + l * l * 0.002;
      if (c < best.c) best = { c, u, v, at };
    }
    cost.set(u < v ? `${u},${v}` : `${v},${u}`, best);
  };
  for (const t of tris) for (let i = 0; i < 3; i++) rate(t[i], t[(i + 1) % 3]);
  let left = tris.length;
  const out: Poly[] = [];
  const shot = (): Poly =>
    weld({
      p: p.map((q) => q as unknown as V3),
      f: tris.filter((_, i) => alive[i]).map((v) => face([...v])),
    });
  const spin = (u: number, v: number) => {
    const s = new Set<number>();
    for (const i of near[u]) for (const w of tris[i]) if (w !== u && w !== v) s.add(w);
    return s;
  };
  for (const goal of goals) {
    while (left > goal) {
      let best: { c: number; u: number; v: number; at: V3 } | null = null;
      let key = '';
      for (const [k, e] of cost) if (!best || e.c < best.c) [best, key] = [e, k];
      if (!best || !Number.isFinite(best.c)) break;
      const { u, v, at } = best;
      const shared = [...spin(u, v)].filter((w) => spin(v, u).has(w));
      const turns = [u, v].some((w) =>
        [...near[w]].some((i) => {
          if (tris[i].includes(u) && tris[i].includes(v)) return false;
          const [n] = plane4(tris[i]);
          const [a, b, c] = tris[i].map((x) => (x === w ? at : (p[x] as unknown as V3)));
          return dot(n, unit(cross(sub(b, a), sub(c, a)))) < 0.2;
        }),
      );
      if (shared.length > 2 || turns) {
        best.c = Number.POSITIVE_INFINITY;
        continue;
      }
      cost.delete(key);
      p[u] = [...at];
      for (let k = 0; k < 10; k++) Q[u][k] += Q[v][k];
      for (const i of [...near[v]]) {
        if (tris[i].includes(u)) {
          alive[i] = false;
          left--;
          for (const w of tris[i]) near[w].delete(i);
        } else {
          tris[i] = tris[i].map((w) => (w === v ? u : w));
          near[u].add(i);
        }
      }
      near[v].clear();
      for (const [k, e] of cost) if (e.u === v || e.v === v) cost.delete(k);
      for (const w of spin(u, u)) rate(u, w);
    }
    out.push(shot());
  }
  return out;
}
