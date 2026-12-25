/**
 * 照紙型縫成立體的衣服：每一片放到人台的位置，再照 Seam 把邊的點合在一起。
 * 縫在一起的兩條邊長度不同時（抽皺、縮份），照「縫好以後的長度」切成一樣多段，縫好的地方用縫好的長度。
 */
import {
  type Cloth,
  cutFlat,
  type Gather,
  type P3,
  type Pin,
  Sewing,
  type Side,
} from '@/core/cloth';
import type { Body } from './body';
import type { Draft } from './draft';
import { along, areaOf, clamp, dist, type Line, lengthOf, lerp, type P2, slice } from './geom';
import {
  type Core,
  type Edge,
  edgeOf,
  finished,
  mirrorEdges,
  outlineOf,
  PARTS,
  type Ref,
  type Seam,
  type Zone,
} from './pattern';

export interface Made {
  cloth: Cloth;
  pins: Pin[];
  layer: Float32Array;
  /** 貼了布襯的地方多硬 */
  stiff: Float32Array;
  /** 每一片（依加入的順序）屬於哪個部位 */
  parts: number[];
  /** 車縫線：一條一條的點 */
  lines: number[][];
  step: number;
  gap: number;
}
type Place = (u: number, v: number) => P3;

/** 褶子在立體裡面當成那附近的布縮起來，不用真的捏 */
function soften(e: Edge): readonly Zone[] {
  const len = lengthOf(e.pts);
  return (e.zones ?? []).map((z) => {
    if (z.finish > 0) return z;
    const w = z.to - z.from;
    const from = Math.max(0, z.from - w * 1.4);
    const to = Math.min(len, z.to + w * 1.4);
    return { from, to, finish: to - from - w };
  });
}
/** 縫好以後走到 d，布上是哪裡 */
export function rawAt(e: Edge, d: number): number {
  const len = lengthOf(e.pts);
  let [a, b] = [0, len];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (finished(e, m) < d) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

interface Cut {
  from: number;
  to: number;
  parts: number;
  /** 縫好以後多長（沒有縫就是布的長度） */
  finish: number;
}

export function sewUp(v: Draft, body: Body, step: number): Made {
  const k = 1 / v.s;
  const pleat = v.skirt?.pleat;
  const press = pleat ? pressed(pleat, k, step) : null;
  const cores: Core[] = v.cores.map((c) =>
    c.creases && press
      ? press.core(c)
      : { ...c, edges: c.edges.map((e) => ({ ...e, zones: e.zones ? soften(e) : undefined })) },
  );
  const find = (id: string) => cores.find((c) => c.id === id)!;

  /* ---------- 每一條邊切在哪裡 ---------- */
  const cuts = new Map<string, Cut[]>();
  const key = (r: { core: string; edge: string }) => `${r.core}.${r.edge}`;
  /** 百褶：格子要剛好對到摺線 */
  const cell3 = press ? press.cell : step;
  const creased = (r: Ref) => !!find(r.core).creases;
  /** 縫線：兩邊各自是哪條邊的第幾段 */
  const joins: { seam: Seam; a: [Ref, number]; b: [Ref, number] }[] = [];
  for (const seam of v.seams) {
    const walk = (refs: readonly Ref[]) => {
      let from = 0;
      return refs.map((r) => {
        const e = edgeOf(find(r.core), r.edge);
        const size = finished(e);
        const out = { r, e, from, size };
        from += size;
        return out;
      });
    };
    const [A, B] = [walk(seam.a), walk(seam.b)];
    const total = A.at(-1)!.from + A.at(-1)!.size;
    const totalB = B.at(-1)!.from + B.at(-1)!.size;
    const at = (w: (typeof A)[number], d: number, all: number) => {
      const f = w.r.back ? w.size - d : d;
      return ((w.from + f) / all) * total;
    };
    const marks = [0, total];
    const pleats = pleat && seam.id !== 'skirtSide' && [...seam.a, ...seam.b].some(creased);
    for (const [list, all] of [
      [A, total],
      [B, totalB],
    ] as const)
      for (const w of list) {
        marks.push(at(w, 0, all), at(w, w.size, all));
        if (pleats) continue;
        for (const z of w.e.zones ?? [])
          marks.push(at(w, finished(w.e, z.from), all), at(w, finished(w.e, z.to), all));
      }
    const stops = marks.sort((p, q) => p - q).filter((p, i, l) => !i || p - l[i - 1]! > 0.03 * v.s);
    stops[stops.length - 1] = total;
    for (let i = 1; i < stops.length; i++) {
      const [lo, hi] = [stops[i - 1]!, stops[i]!];
      const pick = (list: typeof A, all: number): [(typeof A)[number], number, number] => {
        const scale = all / total;
        const mid = ((lo + hi) / 2) * scale;
        const w = list.findLast((q) => q.from <= mid) ?? list[0]!;
        const p = clamp(lo * scale - w.from, 0, w.size);
        const q = clamp(hi * scale - w.from, 0, w.size);
        const [x, y] = w.r.back ? [w.size - q, w.size - p] : [p, q];
        const len = lengthOf(w.e.pts);
        return [w, x < 1e-6 ? 0 : rawAt(w.e, x), y > w.size - 1e-6 ? len : rawAt(w.e, y)];
      };
      const [wa, a0, a1] = pick(A, total);
      const [wb, b0, b1] = pick(B, totalB);
      const usual = Math.max(1, Math.round((((a1 - a0 + b1 - b0) / 2) * k) / step));
      const put = (r: Ref, from: number, to: number): [Ref, number] => {
        const parts = pleats ? pleat.n * (press!.across + 1) : usual;
        const list = cuts.get(key(r)) ?? [];
        cuts.set(key(r), list);
        const same = list.findIndex((c) => Math.abs(c.from - from) < 1e-6);
        if (same >= 0) return [r, same];
        list.push({ from, to, parts, finish: hi - lo });
        return [r, list.length - 1];
      };
      joins.push({ seam, a: put(wa.r, a0, a1), b: put(wb.r, b0, b1) });
    }
  }
  /* 沒有縫的邊、沒有縫到的零頭 */
  for (const c of cores)
    for (const e of c.edges) {
      const id = `${c.id}.${e.name}`;
      const len = lengthOf(e.pts);
      const list = cuts.get(id);
      if (list) continue;
      const stops = [0, ...(e.zones ?? []).flatMap((z) => [z.from, z.to]), len].filter(
        (p, i, l) => !i || p - l[i - 1]! > 1e-6,
      );
      cuts.set(
        id,
        stops.slice(1).map((to, i) => ({
          from: stops[i]!,
          to,
          parts: Math.max(1, Math.round(((to - stops[i]!) * k) / (c.creases ? cell3 : step))),
          finish: finished(e, to) - finished(e, stops[i]!),
        })),
      );
    }

  /* ---------- 一片一片放上去 ---------- */
  const sew = new Sewing();
  const placeOf = placing(v, body, cores, press);
  const parts: number[] = [];
  const layers: number[] = [];
  const firm: number[] = [];
  /** 每一片 core 的左右各是第幾片；整片的左右是同一片 */
  const put = new Map<string, readonly [number, number]>();
  const big = (l: Line): P2[] => l.map(([x, y]) => [x * k, y * k] as const);
  for (const c of cores) {
    const sidesOf = (tag: string, edges: readonly Edge[], flip: boolean): Side[] =>
      edges.flatMap((e) => {
        const len = lengthOf(e.pts);
        const list = cuts
          .get(`${c.id}.${e.name}`)!
          .map((cut, i) => ({ cut, i }))
          .sort((p, q) => p.cut.from - q.cut.from);
        const all = list.map(({ cut, i }) => ({
          name: `${e.name}/${i}${tag}`,
          points: big(
            flip ? slice(e.pts, len - cut.to, len - cut.from) : slice(e.pts, cut.from, cut.to),
          ),
          parts: cut.parts,
        }));
        return flip ? all.reverse() : all;
      });
    const place = placeOf(c);
    const face = place.face;
    const shrink = tuckGather(c, k);
    const part = PARTS.indexOf(c.part);
    const wide = (u: number, y: number): P3 => {
      const p = place.at(Math.abs(u) / k, y / k);
      return u < 0 ? [-p[0], p[1], p[2]] : p;
    };
    const add = (sides: Side[], sign: 1 | -1 | 0): number => {
      const small = Math.min(...sizeOfSides(sides)) / 3.2;
      const cell = c.creases ? cell3 : Math.min(step, Math.max(step * 0.45, small));
      const id = sew.add(cutFlat(joinUp(sides), cell), {
        face,
        gather: shrink,
        creases: c.creases?.flatMap((u) => (sign ? [u * k * sign] : [u * k, -u * k])),
        place:
          sign === 0
            ? wide
            : (u, y) => {
                const p = place.at((u * sign) / k, y / k);
                return [p[0] * sign, p[1], p[2]];
              },
      });
      parts.push(part);
      layers.push(place.layer ?? 0);
      firm.push(firmness(v, c));
      return id;
    };
    if (c.fold) {
      const id = add(
        [...sidesOf('L', c.edges, false), ...sidesOf('R', mirrorEdges(c.edges), true)],
        0,
      );
      put.set(c.id, [id, id]);
    } else {
      put.set(c.id, [
        add(sidesOf('L', c.edges, false), 1),
        add(sidesOf('R', mirrorEdges(c.edges), true), -1),
      ]);
    }
  }

  /* ---------- 縫起來 ---------- */
  const pts = ([r, i]: [Ref, number], side: 0 | 1): number[] => {
    const list = sew.side(put.get(r.core)![side], `${r.edge}/${i}${side ? 'R' : 'L'}`);
    return !!r.back !== !!side ? [...list].reverse() : list;
  };
  const runs: { list: number[]; len: number }[] = [];
  for (const j of joins) {
    const [ra, i] = j.a;
    const cut = cuts.get(key(ra))![i]!;
    for (const [s, t] of (j.seam.cross
      ? [[0, 1]]
      : [
          [0, 0],
          [1, 1],
        ]) as [0 | 1, 0 | 1][]) {
      const a = pts(j.a, s);
      const b = pts(j.b, t);
      sew.sew(a, b);
      runs.push({ list: a, len: (cut.finish * k) / cut.parts });
    }
  }
  for (const c of cores)
    for (const e of c.edges) {
      if (
        !e.zones ||
        joins.some(
          (j) => key(j.a[0]) === `${c.id}.${e.name}` || key(j.b[0]) === `${c.id}.${e.name}`,
        )
      )
        continue;
      cuts.get(`${c.id}.${e.name}`)!.forEach((cut, i) => {
        for (const s of [0, 1] as const)
          runs.push({
            list: pts([{ core: c.id, edge: e.name }, i], s),
            len: (cut.finish * k) / cut.parts,
          });
      });
    }
  /* 合併以後的編號：Sewing 在 finish 才決定，用每一片的邊反查 */
  const cloth = sew.finish();
  const real = new Map<number, number>();
  cloth.sides.forEach((s, id) => {
    for (const [name, list] of Object.entries(s)) {
      const raw = sew.side(id, name);
      for (const [n, i] of raw.entries()) real.set(i, list[n]!);
    }
  });
  const edges = new Map<number, number>();
  const n = cloth.rest.length / 3;
  for (let e = 0; e < cloth.length.length; e++) {
    const [a, b] = [cloth.edges[e * 2]!, cloth.edges[e * 2 + 1]!];
    edges.set(Math.min(a, b) * n + Math.max(a, b), e);
  }
  const lines: number[][] = [];
  for (const { list, len } of runs) {
    const ids = list.map((i) => real.get(i)!);
    lines.push(ids);
    for (let i = 1; i < ids.length; i++) {
      const e = edges.get(Math.min(ids[i - 1]!, ids[i]!) * n + Math.max(ids[i - 1]!, ids[i]!));
      if (e !== undefined) cloth.length[e] = len;
    }
  }

  /* 領片沿著領台的上緣翻下來：跨過那條線的兩個點要靠在一起 */
  if (put.has('collarStand')) {
    const owner = new Int16Array(n).fill(-1);
    cloth.tris.forEach((i, t) => {
      const p = cloth.part[Math.floor(t / 3)]!;
      owner[i] = owner[i] === -1 || owner[i] === p ? p : -2;
    });
    const [stand, fall] = [put.get('collarStand')![0], put.get('collar')![0]];
    const fold: number[] = [];
    const length: number[] = [];
    for (let e = 0; e < cloth.bendLength.length; e++) {
      const [i, j] = [cloth.bends[e * 2]!, cloth.bends[e * 2 + 1]!];
      const pair = [owner[i], owner[j]];
      if (!pair.includes(stand) || !pair.includes(fall)) continue;
      cloth.bendLength[e] = 0.8;
      fold.push(i, j);
      length.push(0.9);
    }
    cloth.folds = new Uint32Array([...cloth.folds, ...fold]);
    cloth.foldLength = new Float32Array([...cloth.foldLength, ...length]);
  }

  if (press)
    press.finish(
      cloth,
      (id) => id >= 0 && [...put].some(([core, sides]) => find(core).creases && sides.includes(id)),
    );

  /* ---------- 腰、披風的領口固定在身上 ---------- */
  const pins: Pin[] = [];
  const hold = (refs: readonly Ref[], strength: number) => {
    const seen = new Set<number>();
    for (const r of refs)
      cuts.get(key(r))!.forEach((_, i) => {
        for (const s of [0, 1] as const)
          for (const raw of pts([r, i], s)) {
            const at = real.get(raw)!;
            if (seen.has(at)) continue;
            seen.add(at);
            pins.push({
              i: at,
              bone: 0,
              at: [cloth.rest[at * 3]!, cloth.rest[at * 3 + 1]!, cloth.rest[at * 3 + 2]!],
              hold: strength,
            });
          }
      });
  };
  if (v.d.kind === 'skirt') hold(v.skirt!.waist, 0.7);
  if (v.d.kind === 'pants') hold(v.pants!.waist, 0.7);
  if (v.d.kind === 'cape') hold(v.cape!.neck, 0.8);
  const layer = new Float32Array(n);
  const stiff = new Float32Array(n);
  cloth.tris.forEach((i, t) => {
    stiff[i] = Math.max(stiff[i]!, firm[cloth.part[Math.floor(t / 3)]!]!);
    layer[i] = Math.max(layer[i]!, layers[cloth.part[Math.floor(t / 3)]!]!);
  });
  return { cloth, pins, layer, stiff, parts, lines, step, gap: v.skirt?.pleat ? 0.5 : 0.75 };
}

/**
 * 百褶在立體裡不真的疊三層（疊在一起的布會互相推開，皺成一團）：只留看得到的褶面，
 * 褶面從裡往外斜，最外面用一條窄的邊摺回去，看起來就是燙好的刀褶。
 */
interface Pressed {
  across: number;
  cell: number;
  core(c: Core): Core;
  /** 沿著裙子的幾分之幾、凸出來多少（u 是換過的那一片，已放大） */
  at(u: number): { f: number; out: number };
  /** 換過的寬度裡面，看得到的佔多少 */
  share: number;
  finish(cloth: Cloth, mine: (part: number) => boolean): void;
}
function pressed(
  pleat: NonNullable<NonNullable<Draft['skirt']>['pleat']>,
  k: number,
  step: number,
): Pressed {
  const { n } = pleat;
  const take = pleat.take * k;
  const face = take / 3;
  const across = Math.max(2, Math.round(face / Math.min(step, 1.7)));
  const cell = face / across;
  const one = face + cell;
  /** 第幾褶、這一褶裡走了多少 */
  const split = (u: number): [number, number] => {
    const i = Math.min(n - 1, Math.max(0, Math.floor(u / one + 1e-6)));
    return [i, u - i * one];
  };
  return {
    across,
    cell,
    share: face / one,
    core(c) {
      const wide = edgeOf(c, 'side').pts[0]![0];
      const x = (u: number) => (u / wide) * ((n * one) / k);
      return {
        ...c,
        edges: c.edges.map((e) => ({
          ...e,
          pts: e.pts.map(([u, y]) => [x(u), y] as const),
          zones: e.zones?.map((z) => ({ from: x(z.from), to: x(z.to), finish: z.finish })),
        })),
        creases: Array.from({ length: n }, (_, i) => [
          (i * one + face) / k,
          ((i + 1) * one) / k,
        ]).flat(),
      };
    },
    at(u) {
      const [i, g] = split(u);
      return {
        f: (i + Math.min(1, g / face)) / n,
        out: g <= face ? (g / face) * cell : Math.max(0, one - g),
      };
    },
    finish(cloth, mine) {
      /* 摺線維持一開始擺好的角度 */
      const r = cloth.rest;
      for (let e = 0; e < cloth.foldLength.length; e++) {
        const [i, j] = [cloth.folds[e * 2]! * 3, cloth.folds[e * 2 + 1]! * 3];
        cloth.foldLength[e] = Math.hypot(
          r[i]! - r[j]!,
          r[i + 1]! - r[j + 1]!,
          r[i + 2]! - r[j + 2]!,
        );
      }
      /* 花色照真的布：褶面之間差三分之二褶 */
      const { uv, part } = cloth;
      for (let t = 0; t < part.length; t++) {
        if (!mine(part[t]!)) continue;
        const us = [0, 1, 2].map((c) => uv[t * 6 + c * 2]!);
        const mid = Math.abs(us[0]! + us[1]! + us[2]!) / 3;
        const [i, g] = split(mid);
        us.forEach((u, c) => {
          const here = Math.abs(u) - i * one;
          const to = i * take + (g <= face ? here : face + ((here - face) / cell) * 2 * face);
          uv[t * 6 + c * 2] = Math.sign(u || 1) * to;
        });
      }
    },
  };
}
/** 領子、袖口、腰頭貼了布襯 */
const firmness = (v: Draft, c: Core): number =>
  c.part === 'collar'
    ? c.id === 'hood' || (v.d.kind === 'top' && v.d.collar === 'ruffle')
      ? 0.3
      : 0.85
    : c.id === 'cuff' && v.d.cuff === 'band'
      ? 0.6
      : c.id === 'band'
        ? 0.7
        : 0;
const sizeOfSides = (sides: readonly Side[]): [number, number] => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of sides)
    for (const [x, y] of s.points) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return [x1 - x0, y1 - y0];
};
/** 前後兩段的接點要是同一個點 */
function joinUp(sides: Side[]): Side[] {
  return sides.map((s, i) => {
    const next = sides[(i + 1) % sides.length]!;
    return { ...s, points: [...s.points.slice(0, -1), next.points[0]!] };
  });
}
/** 打褶的地方：橫的原長縮短，越靠近褶尖越少 */
function tuckGather(c: Core, k: number): Gather | undefined {
  const list = c.tucks;
  if (!list?.length) return undefined;
  return (u, v, dx) => {
    let out = 1;
    for (const t of list) {
      const y = v / k;
      const w =
        y >= t.at
          ? t.w * clamp((t.top - y) / (t.top - t.at || 1), 0, 1)
          : t.w * clamp((y - t.low) / (t.at - t.low || 1), 0, 1);
      const reach = t.w * 1.9;
      if (w > 0 && Math.abs(Math.abs(u / k) - t.x) < reach)
        out -= Math.abs(dx) * Math.min(0.75, w / (reach * 2));
    }
    return out;
  };
}

/* ---------- 每一片放在身上的哪裡 ---------- */

function placing(
  v: Draft,
  body: Body,
  cores: readonly Core[],
  press: Pressed | null,
): (c: Core) => { at: Place; face: 1 | -1; layer?: number } {
  const k = 1 / v.s;
  const find = (id: string) => cores.find((c) => c.id === id)!;
  const PAD = 0.7;
  const b = v.block;
  /** 衣身在這個高度多寬（身側的 x，已放大） */
  const sideX = (() => {
    const core = cores.find((c) => c.id === 'back');
    if (!core) return () => 24;
    const pts = edgeOf(core, 'side').pts.map((p): P2 => (core.base ? core.base(p[0], p[1]) : p));
    return (y: number) => {
      let near = pts[0]!;
      for (const p of pts) if (Math.abs(p[1] * k - y) < Math.abs(near[1] * k - y)) near = p;
      return near[0] * k;
    };
  })();
  const armY = (b?.armholeY ?? -22 * v.s) * k;
  /** 貼著軀幹：x 是離中心多遠（紙型上的公分） */
  const onBody = (x: number, y: number, back: boolean, pad = PAD): P3 => {
    const [a, d, z] = body.torso(y);
    const q = sideX(y);
    const edge =
      y >= body.tip[1]
        ? Math.max(
            3,
            body.tip[0] +
              ((y - body.tip[1]) / (0 - body.tip[1])) *
                (body.arm.at[0] * 0 + v.m.neck * 0.2 * k - body.tip[0]),
          )
        : y > armY
          ? lerp(q, body.tip[0] + 0.6, clamp((y - armY) / (body.tip[1] - armY), 0, 1))
          : q;
    const f = x / edge;
    const t = clamp(f, 0, 1) * (Math.PI / 2);
    const girth = (Math.PI / 2) * Math.sqrt((a * a + d * d) / 2);
    const more = y < armY ? Math.max(0, q - girth) * 0.45 : 0;
    const over = Math.max(0, x - edge);
    const dir = back ? -1 : 1;
    return [
      Math.sin(t) * (a + pad + more) + over,
      y - over * 0.4,
      z + dir * Math.cos(t) * (d + pad + more),
    ];
  };
  const flat = (c: Core, x: number, y: number, back: boolean, pad?: number): P3 => {
    const [u, w] = c.base ? c.base(x, y) : [x, y];
    const drop = !back && y < 0 && c.id === 'front' && b ? dartDrop(c, y) : 0;
    return onBody(u * k, (w + drop) * k, back, pad);
  };
  /** 胸褶以下的紙型往下移過：立體的位置要移回來 */
  function dartDrop(c: Core, y: number): number {
    const dart = c.edges.find((e) => e.name === 'dartA');
    if (!dart) return 0;
    const up = edgeOf(c, 'dartB').pts.at(-1)!;
    const low = dart.pts[0]!;
    return (up[1] - low[1]) * clamp((up[1] + 1 - y) / 4, 0, 1);
  }

  /* 裙子：從腰往外、往下的圓錐 */
  const skirt = v.skirt;
  const waistY = body.waistY + (v.d.kind === 'skirt' ? 0 : 0);
  const fromWaist = (c: Core): { at: Place; face: 1 | -1 } => {
    const back = c.id[5] === 'B';
    const top = edgeOf(c, 'waist').pts;
    const side = edgeOf(c, 'side').pts;
    const sector = v.d.skirt === 'flare';
    const r0 = sector ? Math.hypot(top[0]![0], top[0]![1]) : 0;
    const A = sector ? Math.atan2(top[0]![0], -top[0]![1]) : 0;
    const long = skirt!.long * k;
    const cuts = cores.filter((q) => q.id.startsWith(c.id.slice(0, 6)));
    /** 四分之一圈的布，在離腰多遠的地方多寬 */
    const wide = (down: number): number => {
      if (sector) return (r0 * k + down) * A;
      const tier =
        cuts.find((q) => {
          const s = edgeOf(q, 'side').pts;
          return -s.at(-1)![1] * k <= down + 0.01 && -s[0]![1] * k >= down - 0.01;
        }) ?? c;
      const s = edgeOf(tier, 'side').pts;
      let near = s[0]!;
      for (const p of s) if (Math.abs(-p[1] * k - down) < Math.abs(-near[1] * k - down)) near = p;
      return near[0] * k * (press?.share ?? 1);
    };
    const w0 = (skirt!.waistF + skirt!.waistB) * 0.5 * k;
    const lean = Math.asin(clamp((wide(long) - w0) / ((Math.PI / 2) * long), 0.05, 0.62));
    const waves = Math.max(4, Math.round((wide(long) * 4) / 26));
    return {
      face: back ? -1 : 1,
      at: (u, y) => {
        const down = (sector ? Math.hypot(u, y) - r0 : -y) * k;
        let f: number;
        let inner = 0;
        if (press) {
          const p = press.at(u * k);
          f = p.f;
          inner = p.out * clamp(0.4 + down / 5, 0, 1);
        } else {
          let near = side[0]!;
          for (const p of side) if (Math.abs(p[1] - y) < Math.abs(near[1] - y)) near = p;
          f = sector ? Math.atan2(u, -y) / A : u / near[0];
        }
        const t = (back ? Math.PI : 0) + (back ? -1 : 1) * clamp(f, 0, 1.02) * (Math.PI / 2);
        const yy = waistY - down * Math.cos(lean);
        const [a, d, z] = body.torso(waistY);
        const [sx, cz] = [Math.sin(t), Math.cos(t)];
        const ring = 1 / Math.hypot(sx / (a + PAD), cz / (d + PAD));
        const clear = body.reach(yy, sx, cz, PAD + 0.5);
        const free = clamp(down / 12, 0, 1);
        const extra = Math.max(
          0,
          wide(down) / ((Math.PI / 2) * Math.max(ring + down * Math.sin(lean), clear)) - 1,
        );
        const r =
          Math.max(ring + down * Math.sin(lean), Math.min(clear, ring + 14)) +
          (press ? inner : free * Math.min(3.2, extra * 7) * (Math.cos(t * waves) + 0.4));
        return [sx * r, yy, (Math.abs(yy - waistY) < 20 ? z : 0) + cz * r];
      },
    };
  };

  /* 領口的一圈：後中心 → 前中心 */
  const refs = v.cape ? v.cape.neck : (b?.neck ?? []);
  const ring: { p: P3; at: number }[] = [];
  let bodyAt: ((c: Core) => { at: Place }) | null = null;
  const neckRing = () => {
    if (ring.length || !bodyAt) return ring;
    let gone = 0;
    for (const r of refs) {
      const c = find(r.core);
      const e = edgeOf(c, r.edge);
      const len = lengthOf(e.pts);
      const size = finished(e);
      const place = bodyAt(c);
      for (let i = 0; i <= 12; i++) {
        const f = (i / 12) * size;
        const raw = rawAt(e, r.back ? size - f : f);
        const p = along(e.pts, clamp(raw, 0, len)).p;
        ring.push({ p: place.at(p[0], p[1]), at: gone + f });
      }
      gone += size;
    }
    return ring;
  };
  const onRing = (f: number): P3 => {
    const l = neckRing();
    const d = f * l.at(-1)!.at;
    let i = 1;
    while (i < l.length - 1 && l[i]!.at < d) i++;
    const [p, q] = [l[i - 1]!, l[i]!];
    const t = clamp((d - p.at) / (q.at - p.at || 1), 0, 1);
    return [0, 1, 2].map((c) => lerp(p.p[c]!, q.p[c]!, t)) as unknown as P3;
  };
  /** 領子上的點：沿著領口的幾分之幾、離領口多遠 */
  const fromNeck = (c: Core, edge = 'neck') => {
    const line = edgeOf(c, edge).pts;
    const total = lengthOf(line);
    return (u: number, y: number): [number, number] => {
      let [best, at, gone] = [Infinity, 0, 0];
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1]!, line[i]!];
        const len = dist(p, q) || 1e-9;
        const t = clamp(((u - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / len ** 2, 0, 1);
        const d = Math.hypot(u - lerp(p[0], q[0], t), y - lerp(p[1], q[1], t));
        if (d < best) [best, at] = [d, gone + t * len];
        gone += len;
      }
      return [at / total, best * k];
    };
  };
  const outward = (p: P3): [number, number] => {
    const l = Math.hypot(p[0], p[2]) || 1;
    return [p[0] / l, p[2] / l];
  };

  const place = (c: Core): { at: Place; face: 1 | -1; layer?: number } => {
    const id = c.id;
    if (id === 'front' || id === 'frontYoke')
      return { face: 1, at: (u, y) => flat(c, u, y, false) };
    if (id === 'back' || id === 'backYoke') return { face: -1, at: (u, y) => flat(c, u, y, true) };
    if (id.startsWith('skirt')) return fromWaist(c);
    if (id === 'band') {
      const len = edgeOf(c, 'low').pts.at(-1)![0];
      return {
        face: 1,
        at: (u, y) => {
          const t = (u / len) * Math.PI;
          const yy = body.waistY + y * k;
          const [a, d, z] = body.torso(yy);
          return [Math.sin(t) * (a + PAD), yy, z + Math.cos(t) * (d + PAD)];
        },
      };
    }
    if (id === 'sleeve' || id === 'cuff') {
      const S = v.sleeve!;
      const { at, down, out, r } = body.arm;
      const halfW = (S.biceps / 2) * k;
      const long = -Math.min(...edgeOf(find('sleeve'), 'sideB').pts.map((p) => p[1])) * k;
      const hem = edgeOf(find('sleeve'), 'hem').pts;
      const base = find('sleeve').base!;
      const hemHalf = Math.abs(base(hem.at(-1)![0], hem.at(-1)![1])[0]) * k;
      const cuffHalf = id === 'cuff' ? (edgeOf(c, 'top').pts[0]![0] || 1) * k : 1;
      const cap = S.capHeight * k;
      return {
        face: 1,
        layer: id === 'cuff' ? 0.3 : 0,
        at: (u, y) => {
          const [bx, by] =
            id === 'cuff'
              ? [u * k, y * k - long]
              : (base(u, y).map((q) => q * k) as [number, number]);
          const half =
            id === 'cuff'
              ? cuffHalf
              : lerp(halfW, hemHalf, clamp((-by - cap) / (long - cap || 1), 0, 1));
          const t = clamp(bx / half, -1, 1) * Math.PI;
          const go = -by;
          const girth = id === 'cuff' ? Math.max(hemHalf, r * 0.7) : half;
          const R = Math.max(girth / Math.PI, r * 0.9) + 0.5;
          const o = Math.cos(t) * R;
          return [
            at[0] + down[0] * go + out[0] * o,
            at[1] + down[1] * go + out[1] * o,
            -Math.sin(t) * R,
          ];
        },
      };
    }
    if (id.startsWith('pants')) {
      const back = id === 'pantsB';
      const ext = -Math.min(...outlineOf(c.edges).map((p) => p[0])) * k;
      const edge = Math.max(...outlineOf(c.edges).map((p) => p[0])) * k;
      const mid = body.crotch;
      const depth = (x: number, y: number): number => {
        for (let z = 30; z > 0; z -= 0.4) if (body.distance(x, y, z, false) < PAD) return z + 0.4;
        return 0;
      };
      return {
        face: back ? -1 : 1,
        at: (u, y) => {
          const dir = back ? -1 : 1;
          const x = u * k;
          const yy = body.waistY + y * k;
          const [a, d, z] = body.torso(Math.max(yy, mid + 4));
          /* 上面照身體繞，下面照腿前後平放 */
          const low = clamp((mid + 9 - yy) / 8, 0, 1);
          const t = clamp(x / edge, 0, 1) * (Math.PI / 2);
          const hip: P3 = [Math.sin(t) * (a + PAD), yy, z + dir * Math.cos(t) * (d + PAD)];
          if (!low) return hip;
          const px = Math.max(x, 0.3);
          const deep = depth(px, yy) * (x < 0.3 ? Math.max(0, 1 - (0.3 - x) / (ext + 0.3)) : 1);
          return [lerp(hip[0], px, low), yy, lerp(hip[2], dir * deep, low)];
        },
      };
    }
    if (id.startsWith('cape')) {
      const i = Number(id.slice(4) || 0);
      const top = edgeOf(c, 'neck').pts;
      const r0 = Math.hypot(top[0]![0], top[0]![1]);
      const A = Math.atan2(top[0]![0], -top[0]![1]);
      const n = v.cape!.gores;
      const waves = Math.max(5, Math.round(v.d.capeFull / 9));
      return {
        face: -1,
        at: (u, y) => {
          const f = (i + clamp(Math.atan2(u, -y) / A, 0, 1)) / n;
          const down = (Math.hypot(u, y) - r0) * k;
          const t = Math.PI - f * Math.PI * 0.955;
          const [sx, cz] = [Math.sin(t), Math.cos(t)];
          const [a, d] = body.torso(0.6);
          const start = 1 / Math.hypot(sx / (a + 1), cz / (d + 1));
          const level = Math.min(down, 13);
          const rest = down - level;
          const yy = 0.8 - level * 0.34 - rest * 0.86;
          const want = start + level * 0.92 + rest * 0.42;
          const clear = down < 2 ? 0 : body.reach(yy, sx, cz, 1.2, true);
          const r =
            Math.max(want, Math.min(clear, want + 12)) +
            clamp(rest / 20, 0, 1) * 2 * Math.cos(t * waves);
          return [sx * r, yy, cz * r];
        },
      };
    }
    /* ---------- 領子 ---------- */
    const lay = v.collar?.lay;
    if (lay)
      return {
        face: -1,
        layer: 1,
        at: (u, y) => {
          const p = lay(u, y);
          return onBody(Math.max(0, p.at[0]) * k, p.at[1] * k, p.back, PAD + 0.9);
        },
      };
    if (id === 'hood') {
      const far = fromNeck(c);
      const all = outlineOf(c.edges);
      const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
      const tall = Math.max(...all.map((p) => p[1])) * k;
      const head = body.solids.find((s) => s.name === 'head')!.shape;
      const hy = head.centre[1];
      const deepR = Math.max(
        ...Array.from({ length: head.count }, (_, i) => head.rows[i * 4 + 1]!),
      );
      return {
        face: -1,
        layer: 0.4,
        at: (u, y) => {
          const [f] = far(u, y);
          const p = onRing(f);
          const up = clamp((y * k) / (tall * 0.42), 0, 1);
          const yy = lerp(p[1], Math.max(p[1], hy - tall * 0.52) + y * k, up);
          const z = head.centre[2] + lerp(-deepR - 2, deepR + 1.5, (u - x0) / (x1 - x0));
          const zz = lerp(p[2], z, up);
          let wideX = 0;
          for (let q = 26; q > 0; q -= 0.5)
            if (body.distance(q, yy, zz) < 1.2) {
              wideX = q + 0.5;
              break;
            }
          return [Math.max(0.3, lerp(p[0], wideX, up)), yy, zz];
        },
      };
    }
    const fall = id === 'collar' && v.d.collar === 'shirt' && v.d.kind === 'top';
    const ruff = v.d.kind === 'top' && v.d.collar === 'ruffle';
    const far = fromNeck(c);
    const tall = fall ? lengthOf(edgeOf(find('collarStand'), 'front').pts) * k : 0;
    return {
      face: fall ? 1 : -1,
      layer: fall ? 0.9 : 0.1,
      at: (u, y) => {
        const [f, h] = far(u, y);
        const p = onRing(f);
        const [ox, oz] = outward(p);
        if (fall) {
          const o = 0.6 + 0.12 * tall + Math.min(1, h) * 0.9 + h * 0.5;
          return [p[0] + ox * o, p[1] + tall - h * 0.82, p[2] + oz * o];
        }
        const o = ruff ? h * 0.75 + Math.sin(f * 60) * Math.min(1, h * 0.4) : 0.1 + h * 0.12;
        return [p[0] + ox * o, p[1] + h * (ruff ? 0.62 : 0.98), p[2] + oz * o];
      },
    };
  };
  bodyAt = place;
  return place;
}

export const areaTotal = (v: Draft): number =>
  v.cores.reduce((s, c) => s + (c.creases ? 0.9 : 2) * Math.abs(areaOf(outlineOf(c.edges))), 0) /
  v.s ** 2;
