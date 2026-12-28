/**
 * 每一點跟著哪幾根骨頭、各幾成（規格 3.10）。純計算。
 *
 * 不看直線距離，看「在身體裡面要走多遠」：手貼著腰的時候，手也不會把腰拉走。
 * 先算每一格，再用旁邊八格混起來，關節才會順順地彎。
 */
import { cellOf, type Grid, isSolid, type P3, type Shape } from './grid';
import type { Points } from './joints';
import { bonesFrom } from './joints';
import { nearest } from './spread';

export interface Weights {
  /** 骨頭的名字，skinIndex 照這個順序 */
  bones: string[];
  skinIndex: Uint16Array;
  skinWeight: Float32Array;
}
const MOST = 6;
/** 越大，兩根骨頭之間換手的範圍越窄 */
const SHARP = 5;

export function segmentsOf(p: Points): { bone: string; from: P3; to: P3 }[] {
  const at = bonesFrom(p);
  const g = (b: string): P3 => at.get(b)!;
  const line = (bone: string, from: P3, to: P3) => ({ bone, from, to });
  const beyond = (a: P3, b: P3, t: number): P3 => [
    b[0] + (b[0] - a[0]) * t,
    b[1] + (b[1] - a[1]) * t,
    b[2] + (b[2] - a[2]) * t,
  ];
  const out = [
    line('hips', g('hips'), g('spine')),
    line('hips', p.leftUpperLeg, p.rightUpperLeg),
    line('spine', g('spine'), g('chest')),
    line('chest', g('chest'), g('upperChest')),
    line('upperChest', g('upperChest'), g('neck')),
    line('neck', g('neck'), g('head')),
    line('head', g('head'), beyond(g('neck'), g('head'), 1)),
  ];
  for (const s of ['left', 'right'] as const) {
    out.push(
      line(`${s}Shoulder`, g(`${s}Shoulder`), g(`${s}UpperArm`)),
      line(`${s}UpperArm`, g(`${s}UpperArm`), g(`${s}LowerArm`)),
      line(`${s}LowerArm`, g(`${s}LowerArm`), g(`${s}Hand`)),
      line(`${s}Hand`, g(`${s}Hand`), p[`${s}Tip`]),
      line(`${s}UpperLeg`, g(`${s}UpperLeg`), g(`${s}LowerLeg`)),
      line(`${s}LowerLeg`, g(`${s}LowerLeg`), g(`${s}Foot`)),
      line(`${s}Foot`, g(`${s}Foot`), g(`${s}Toes`)),
      line(`${s}Toes`, g(`${s}Toes`), beyond(g(`${s}Foot`), g(`${s}Toes`), 0.5)),
    );
  }
  return out;
}

/** 點到線段的距離 */
function away(p: P3, a: P3, b: P3): number {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9;
  const t = Math.min(
    1,
    Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / long),
  );
  return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
}

export function weigh(shape: Shape, g: Grid, p: Points): Weights {
  const bones = [...bonesFrom(p).keys()];
  const [nx, ny, nz] = g.size;
  const seeds: number[][] = bones.map(() => []);
  const seen = new Set<number>();
  const drop = (bone: string, x: number, y: number, z: number) => {
    const b = bones.indexOf(bone);
    const [i, j, k] = cellOf(g, [x, y, z]);
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return;
    const at = i + nx * (j + ny * k);
    const key = at * 32 + b;
    if (seen.has(key)) return;
    seen.add(key);
    seeds[b]!.push(at);
  };
  for (const { bone, from, to } of segmentsOf(p)) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const n = Math.max(1, Math.ceil(long / (g.cell * 0.7)));
    /* 兩頭留一點空，關節正中間才會一人一半 */
    for (let i = 0; i <= n; i++) {
      const t = 0.03 + (i / n) * 0.94;
      drop(
        bone,
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t,
      );
    }
  }
  /* 手臂碰到裙子、腰的時候，不要把那一塊也拉走 */
  const size = p.neck[1] / 0.82;
  /* 手垂在身體旁邊時才會貼到裙子；舉平的時候不用管，寬袖子才跟得上手 */
  const hangs = (b: string): boolean => {
    const side = /^(left|right).*(Arm|Hand)$/.exec(b)?.[1] as 'left' | 'right' | undefined;
    if (!side) return false;
    const [a, z] = [p[`${side}UpperArm`], p[`${side}Tip`]];
    return a[1] - z[1] > Math.abs(a[0] - z[0]) * 1.7;
  };
  /* 頭是硬的：下巴以上整塊跟著頭，臉才不會被脖子拉歪 */
  const arms = Math.max(p.leftUpperArm[0] - p.head[0], p.head[0] - p.rightUpperArm[0]);
  const line = p.head[1] + g.cell;
  const wide = Math.max(arms * 1.6, 0.12);
  for (let k = 0; k < nz; k++)
    for (let j = cellOf(g, [0, line, 0])[1]; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (!isSolid(g, i, j, k)) continue;
        const x = g.origin[0] + (i + 0.5) * g.cell;
        const y = g.origin[1] + (j + 0.5) * g.cell;
        const z = g.origin[2] + (k + 0.5) * g.cell;
        /* 舉起來的手不算 */
        if (Math.abs(x - p.head[0]) > wide || Math.abs(y - p.head[1]) > 1.5) continue;
        const hand = Math.min(
          ...(['leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm'] as const).map((h) =>
            Math.hypot(p[h][0] - x, p[h][1] - y, p[h][2] - z),
          ),
        );
        if (hand > 0.1) drop('head', x, y, z);
      }
  const { bone, far } = nearest(
    g,
    seeds,
    2.5,
    MOST,
    bones.map((b) => (hangs(b) ? (size * 0.055) / g.cell : Infinity)),
  );

  /** 這一格的份量，加進 into；沒有資料回傳 false */
  const into = new Float64Array(bones.length);
  const add = (at: number, k: number): boolean => {
    const base = at * MOST;
    if (bone[base] === -1) return false;
    const least = Math.max(far[base]!, 1);
    let sum = 0;
    const own: number[] = [];
    for (let s = 0; s < MOST && bone[base + s] !== -1; s++) {
      const w = (least / Math.max(far[base + s]!, 1)) ** SHARP;
      own.push(w);
      sum += w;
    }
    own.forEach((w, s) => {
      into[bone[base + s]!]! += (w / sum) * k;
    });
    return true;
  };
  const count = shape.position.length / 3;
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  /* 手只拉得動手臂粗細以內的東西：碰到裙子時，遠的那一片留在原地 */
  const lines = segmentsOf(p).filter((s) => /LowerArm|Hand/.test(s.bone));
  const held = lines.map((s) => bones.indexOf(s.bone));
  const upper = bones.flatMap((b, i) => (/UpperArm|Shoulder/.test(b) ? [i] : []));
  const trim = (v: number) => {
    let arm = 0;
    let all = 0;
    for (const w of into) all += w;
    for (const b of held) arm += into[b]!;
    if (!arm || arm > all * 0.999) return;
    /* 旁邊就是上臂的是袖子，不是裙子：照樣跟著手 */
    let sleeve = 0;
    for (const b of upper) sleeve += into[b]!;
    const cloth = 1 - sleeve / (all - arm);
    const at = [0, 1, 2].map((k) => shape.position[v * 3 + k]!) as P3;
    const d = Math.min(...lines.map((s) => away(at, s.from, s.to))) / size;
    const keep = 1 - Math.min(1, Math.max(0, (d - 0.045) / 0.035)) * cloth;
    for (const b of held) into[b]! *= keep;
  };
  for (let v = 0; v < count; v++) {
    into.fill(0);
    const [x, y, z] = [0, 1, 2].map(
      (k) => (shape.position[v * 3 + k]! - g.origin[k]!) / g.cell - 0.5,
    ) as P3;
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    let got = false;
    for (let c = 0; c < 8; c++) {
      const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
      const w = (a ? x - i : 1 - x + i) * (b ? y - j : 1 - y + j) * (d ? z - k : 1 - z + k);
      if (w < 1e-6 || !isSolid(g, i + a, j + b, k + d)) continue;
      if (add(i + a + nx * (j + b + ny * (k + d)), w)) got = true;
    }
    if (!got) {
      /* 剛好落在格子的邊上：自己那一格 */
      const [a, b, d] = [Math.round(x), Math.round(y), Math.round(z)];
      const near = clampCell(g, a, b, d);
      if (!add(near, 1)) into[bones.indexOf('hips')] = 1;
    }
    trim(v);
    topFour(into, v, { bones, skinIndex, skinWeight });
  }
  const w = { bones, skinIndex, skinWeight };
  const spot = weld(shape.position);
  loosen(shape, spot, w);
  soften(shape, spot, w);
  return w;
}

/** 位置一樣的算同一點（貼圖接縫會把點拆開）：每一點是第幾個位置 */
export function weld(position: ArrayLike<number>): Int32Array {
  const spots = new Map<string, number>();
  return Int32Array.from({ length: position.length / 3 }, (_, i) => {
    const key = [0, 1, 2].map((k) => Math.round(position[i * 3 + k]! * 5000)).join();
    const old = spots.get(key) ?? spots.size;
    spots.set(key, old);
    return old;
  });
}

/** 哪些點連在一起：連在一起的拿到同一個號碼 */
export function islands(index: ArrayLike<number>, spot: Int32Array): Int32Array {
  const up = Int32Array.from({ length: spot.length }, (_, i) => i);
  const root = (i: number): number => {
    let r = i;
    while (up[r] !== r) r = up[r]!;
    while (up[i] !== r) [up[i], i] = [r, up[i]!];
    return r;
  };
  for (let t = 0; t + 2 < index.length; t += 3) {
    const a = root(spot[index[t]!]!);
    up[root(spot[index[t + 1]!]!)] = a;
    up[root(spot[index[t + 2]!]!)] = a;
  }
  return spot.map(root);
}

/** 沿著表面和旁邊的點平均幾次：格子的邊、手剛好碰到的地方才不會一根一根拉出來 */
function soften({ index }: Shape, spot: Int32Array, w: Weights, times = 4): void {
  const n = w.bones.length;
  const count = spot.reduce((m, s) => Math.max(m, s + 1), 0);
  let now = new Float32Array(count * n);
  for (let v = 0; v < spot.length; v++)
    for (let s = 0; s < 4; s++)
      now[spot[v]! * n + w.skinIndex[v * 4 + s]!]! = Math.max(
        now[spot[v]! * n + w.skinIndex[v * 4 + s]!]!,
        w.skinWeight[v * 4 + s]!,
      );
  for (let time = 0; time < times; time++) {
    const next = now.slice();
    for (let t = 0; t + 2 < index.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = spot[index[t + e]!]! * n;
        const b = spot[index[t + ((e + 1) % 3)]!]! * n;
        for (let k = 0; k < n; k++) {
          next[a + k]! += now[b + k]!;
          next[b + k]! += now[a + k]!;
        }
      }
    for (let s = 0; s < count; s++) {
      let sum = 0;
      for (let k = 0; k < n; k++) sum += next[s * n + k]!;
      if (sum) for (let k = 0; k < n; k++) next[s * n + k]! /= sum;
    }
    now = next;
  }
  for (let v = 0; v < spot.length; v++)
    topFour(now.subarray(spot[v]! * n, (spot[v]! + 1) * n), v, w);
}

/** 份量最多的四根，加起來是 1 */
function topFour(from: ArrayLike<number>, v: number, { skinIndex, skinWeight }: Weights): void {
  const top: number[] = [];
  for (let b = 0; b < from.length; b++) if (from[b]! > 1e-4) top.push(b);
  top.sort((a, b) => from[b]! - from[a]!).splice(4);
  const sum = top.reduce((s, b) => s + from[b]!, 0) || 1;
  for (let s = 0; s < 4; s++) {
    const b = top[s];
    skinIndex[v * 4 + s] = b ?? 0;
    skinWeight[v * 4 + s] = b === undefined ? 0 : from[b]! / sum;
  }
}

/** 裙子、圍裙這種和手沒有連在一起的東西，手只是碰到：前臂和手不要拉它 */
function loosen(
  { index }: Shape,
  spot: Int32Array,
  { bones, skinIndex, skinWeight }: Weights,
): void {
  const part = islands(index, spot);
  const kind = bones.map((b) => (/UpperArm/.test(b) ? 1 : /LowerArm|Hand/.test(b) ? 2 : 0));
  const tally = new Map<number, [number, number, number]>();
  for (let v = 0; v < part.length; v++) {
    const t = tally.get(part[v]!) ?? [0, 0, 0];
    tally.set(part[v]!, t);
    t[kind[skinIndex[v * 4]!]!]!++;
  }
  for (let v = 0; v < part.length; v++) {
    const [body, upper, hand] = tally.get(part[v]!)!;
    const all = body + upper + hand;
    if (!hand || upper > all * 0.02 || hand > all * 0.5) continue;
    let sum = 0;
    for (let s = 0; s < 4; s++) {
      if (kind[skinIndex[v * 4 + s]!] === 2) skinWeight[v * 4 + s] = 0;
      sum += skinWeight[v * 4 + s]!;
    }
    if (sum < 1e-3) {
      skinIndex[v * 4] = bones.indexOf('hips');
      skinWeight[v * 4] = 1;
      sum = 1;
    }
    for (let s = 0; s < 4; s++) skinWeight[v * 4 + s]! /= sum;
  }
}
const clampCell = (g: Grid, i: number, j: number, k: number): number => {
  const [nx, ny, nz] = g.size;
  const c = (v: number, n: number) => Math.max(0, Math.min(n - 1, v));
  return c(i, nx) + nx * (c(j, ny) + ny * c(k, nz));
};
