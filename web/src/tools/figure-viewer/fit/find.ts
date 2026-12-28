/**
 * 自己找關節（規格 3.10）：站直、手臂張開或垂下來的人。純計算。
 *
 * 先找脖子（上下都比較寬的那一圈），知道身體多大；手臂從肩膀往每個方向試，線上有身體、兩側是空的分數最高；
 * 腿從下往上看，兩條腿合起來的地方是胯下。找不到的照身體的比例放，使用者再拖。
 */
import { cellOf, type Grid, isSolid, type P3, placeOf } from './grid';
import type { Points } from './joints';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: P3, b: P3, t: number): P3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const gap = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const median = (l: readonly number[]): number =>
  [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0;

/** 左右最像的那條線 */
function axisOf(g: Grid): number {
  const [nx, ny, nz] = g.size;
  const front = new Uint8Array(nx * ny);
  let [low, high] = [nx, 0];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        if (g.solid[i + nx * (j + ny * k)]) {
          front[i + nx * j] = 1;
          low = Math.min(low, i);
          high = Math.max(high, i);
        }
  let best = (low + high) / 2;
  let score = -1;
  /* 半格半格地試 */
  for (let twice = low + high - ny * 0.4; twice <= low + high + ny * 0.4; twice++) {
    const sum = Math.round(twice);
    let same = 0;
    for (let j = 0; j < ny; j++)
      for (let i = Math.max(0, sum - nx + 1); i <= Math.min(nx - 1, sum); i++)
        if (front[i + nx * j] && front[sum - i + nx * j]) same++;
    if (same > score) {
      score = same;
      best = sum / 2;
    }
  }
  return best;
}

export function findPoints(g: Grid): Points {
  const { cell } = g;
  const [nx, ny, nz] = g.size;
  let [bottom, top] = [ny, 0];
  for (let i = 0; i < g.solid.length; i++)
    if (g.solid[i]) {
      const j = Math.floor(i / nx) % ny;
      if (j < bottom) bottom = j;
      if (j > top) top = j;
    }
  const tall = (top - bottom + 1) * cell;
  const floor = placeOf(g, 0, bottom, 0)[1] - cell / 2;
  const mid = axisOf(g);
  const cx = placeOf(g, mid, 0, 0)[0];
  const row = (y: number): number => clamp(cellOf(g, [cx, floor + y, 0])[1], 0, ny - 1);
  const col = (x: number): number => cellOf(g, [x, 0, 0])[0];

  /** 這個高度、靠近正中間的身體前後的中間 */
  const depth = (y: number, wide = 0.05): number | null => {
    const j = row(y);
    let [n, sum] = [0, 0];
    for (let i = col(cx - wide * tall); i <= col(cx + wide * tall); i++)
      for (let k = 0; k < nz; k++)
        if (isSolid(g, i, j, k)) {
          n++;
          sum += k;
        }
    return n ? placeOf(g, 0, 0, sum / n)[2] : null;
  };
  /* 裙子、背包只會把一部分的高度帶歪：從腳到頭都量，取中間 */
  const zc = median(
    Array.from({ length: 30 }, (_, i) => depth((0.08 + i * 0.03) * tall, 0.08)).filter(
      (z) => z !== null,
    ),
  );
  const kc = clamp(cellOf(g, [0, 0, zc])[2], 0, nz - 1);

  /* ---------- 脖子 ---------- */
  /** 正中間那一段多寬；只看前半邊，後面的長頭髮不算 */
  const width = (j: number): number => {
    const on = (i: number): boolean => {
      for (let k = kc; k < nz; k++) if (isSolid(g, i, j, k)) return true;
      return false;
    };
    const from = Math.round(mid);
    if (!on(from)) return 0;
    let [a, b] = [from, from];
    while (on(a - 1)) a--;
    while (on(b + 1)) b++;
    return b - a + 1;
  };
  /* 上面有頭、下面有肩膀，中間最細的地方 */
  const widths = Array.from({ length: ny }, (_, j) => width(j));
  let narrow = -1;
  let least = Infinity;
  for (let j = row(tall * 0.46); j <= row(tall * 0.92); j++) {
    const w = widths[j]!;
    if (!w) continue;
    const up = Math.max(...widths.slice(j, Math.min(top, j + Math.round(tall / cell / 4)) + 1));
    const down = Math.max(
      ...widths.slice(Math.max(0, j - Math.round((tall * 0.09) / cell)), j + 1),
    );
    const v = Math.max(w / up, w / down);
    if (v > 0.8) continue;
    /* 腰也是上下寬、中間細：脖子細得多 */
    const score =
      v + (2.5 * w * cell) / tall + Math.max(0, 0.74 - (j - bottom) / (top - bottom)) * 4;
    if (score < least) {
      least = score;
      narrow = j;
    }
  }
  const pinch = narrow < 0 ? tall * 0.845 : (narrow - bottom + 0.5) * cell;
  /** 身體的大小：頭很大的角色，手腳要照身體算，不能照身高 */
  const unit = pinch / 0.845;
  let neckTop = pinch + unit * 0.012;
  if (narrow >= 0)
    for (let j = narrow; j <= top; j++)
      if (widths[j]! > widths[narrow]! * 1.25) {
        neckTop = clamp((j - bottom) * cell, pinch, pinch + unit * 0.035);
        break;
      }
  const neckLow = pinch - unit * 0.022;
  const high = pinch - unit * 0.045;
  const neckZ = depth(high, 0.03) ?? zc;

  /* ---------- 手 ---------- */
  /** 從正面看有沒有身體 */
  const front = new Uint8Array(nx * ny);
  for (let k = 0; k < nz; k++)
    for (let n = 0; n < nx * ny; n++) if (g.solid[n + nx * ny * k]) front[n] = 1;
  const seen = (x: number, y: number): boolean => {
    const [i, j] = cellOf(g, [x, y, 0]);
    return i >= 0 && j >= 0 && i < nx && j < ny && front[i + nx * j] === 1;
  };
  const filled = (x: number, y: number, z: number): boolean => isSolid(g, ...cellOf(g, [x, y, z]));
  type Side = 1 | -1;
  /** 找手臂；給兩邊就是找左右對稱的那一種。位置用「離中心軸多遠」，兩邊才能一起算 */
  const armOf = (sides: readonly Side[]) => {
    const many = sides.length;
    /** 有幾成的邊看得到身體 */
    const sees = (u: number, y: number): number =>
      sides.reduce((s, side) => s + (seen(cx + side * u, y) ? 1 : 0), 0) / many;
    const fills = (u: number, y: number, z: number): number =>
      sides.reduce((s, side) => s + (filled(cx + side * u, y, z) ? 1 : 0), 0) / many;
    /* 肩膀的外緣：手垂下來時往內縮半隻手臂；張開時照身體的比例 */
    const y = floor + high;
    let edge = 0;
    while (edge < unit * 0.2 && sees(edge + cell, y - unit * 0.02) === 1) edge += cell;
    const x = clamp(edge - unit * 0.03, unit * 0.06, unit * 0.112);
    const long = unit * 0.43;
    const step = Math.PI / 36;
    let best = { score: -Infinity, a: -1.2, b: -1.2, k: 1 };
    const off = unit * 0.045;
    /** 沿著線走：線上要有身體，兩旁要是空的 */
    const follow = (px: number, py: number, angle: number, d: number, n: number) => {
      const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
      let score = 0;
      for (let i = 1; i <= n; i++) {
        const [qx, qy] = [px + (ux * d * i) / n, py + (uy * d * i) / n];
        score += sees(qx, qy) * 3.5 - 2.5;
        score += (1 - sees(qx - uy * off, qy + ux * off)) * 0.45;
        score += (1 - sees(qx + uy * off, qy - ux * off)) * 0.45;
      }
      return { score, x: px + ux * d, y: py + uy * d, ux, uy };
    };
    for (let a = -17; a <= 14; a++)
      for (let k = 0.7; k < 1.21; k += 0.1) {
        const up = follow(x, y, a * step, long * 0.43 * k, 6);
        for (let bend = -4; bend <= 6; bend++) {
          const b = a + bend * 2;
          const low = follow(up.x, up.y, b * step, long * 0.57 * k, 8);
          const past = sees(low.x + low.ux * unit * 0.035, low.y + low.uy * unit * 0.035);
          const score =
            up.score + low.score + (1 - past) * 2.5 - Math.abs(bend) * 0.32 - Math.abs(k - 1) * 9;
          if (score > best.score) best = { score, a: a * step, b: b * step, k };
        }
      }
    /* 找到大概的方向之後，附近再細找一次：線要走在手臂正中間。
       手旁邊不是空的（貼著裙子）就不細找，不然會沿著裙子的邊走 */
    const rough = best;
    let fine = -Infinity;
    const hand = [0.4, 0.7, 1].map((t) => {
      const d = long * 0.57 * rough.k * t;
      const [ux, uy] = [Math.cos(rough.b), Math.sin(rough.b)];
      const px = x + Math.cos(rough.a) * long * 0.43 * rough.k + ux * d;
      const py = y + Math.sin(rough.a) * long * 0.43 * rough.k + uy * d;
      const side = unit * 0.075;
      return sees(px + uy * side, py - ux * side) + sees(px - uy * side, py + ux * side);
    });
    const free = hand.every((v) => v === 0);
    for (let da = -3; da <= 3 && free; da++)
      for (let db = -4; db <= 4; db++)
        for (let dk = -2; dk <= 2; dk++) {
          const [a, b] = [rough.a + (da * step) / 2, rough.b + (db * step) / 2];
          const k = rough.k + dk * 0.04;
          const up = follow(x, y, a, long * 0.43 * k, 10);
          const low = follow(up.x, up.y, b, long * 0.57 * k, 14);
          const past = sees(low.x + low.ux * unit * 0.025, low.y + low.uy * unit * 0.025);
          const score =
            up.score + low.score + (1 - past) * 3 - Math.abs(b - a) * 3 - Math.abs(k - 1) * 9;
          if (score > fine) {
            fine = score;
            best = { score: rough.score, a, b, k };
          }
        }
    /* 前後的角度：照剛剛的方向，再試往前、往後 */
    const thick = unit * 0.05;
    const lean = (from: P3, angle: number, d: number, slope: number, n: number) => {
      const flat = Math.cos(slope) * d;
      const to: P3 = [
        from[0] + Math.cos(angle) * flat,
        from[1] + Math.sin(angle) * flat,
        from[2] + Math.sin(slope) * d,
      ];
      let score = 0;
      for (let i = 1; i <= n; i++) {
        const [px, py, pz] = mix(from, to, i / n);
        score += fills(px, py, pz) * 2 - 1;
        for (const dz of [thick, -thick]) score += (1 - fills(px, py, pz + dz)) * 0.45;
        score += (1 - fills(px + thick, py, pz)) * 0.3;
      }
      return { score, to };
    };
    let deep = {
      score: -Infinity,
      s: 0,
      shoulder: [x, y, neckZ] as P3,
      elbow: [x, y, neckZ] as P3,
    };
    for (let dz = -3; dz <= 3; dz++) {
      const from: P3 = [x, y, neckZ + dz * unit * 0.012];
      for (let s = -5; s <= 5; s++) {
        const up = lean(from, best.a, long * 0.43 * best.k, s * 0.1, 6);
        const base = up.score - Math.abs(s) * 0.12 - Math.abs(dz) * 0.2;
        for (let t = s - 2; t <= s + 7; t++) {
          const low = lean(up.to, best.b, long * 0.57 * best.k, t * 0.1, 8);
          const score = base + low.score - Math.abs(t - s) * 0.12;
          if (score > deep.score) deep = { score, s: t * 0.1, shoulder: from, elbow: up.to };
        }
      }
    }
    const { shoulder, elbow } = deep;
    /* 指尖不要伸到手外面 */
    let reach = long * 0.57 * best.k;
    let tip = lean(elbow, best.b, reach, deep.s, 1).to;
    while (reach > long * 0.42 * best.k && !fills(...tip)) {
      reach -= cell / 2;
      tip = lean(elbow, best.b, reach, deep.s, 1).to;
    }
    /* 手還沒到底：旁邊都是空的才往前找，不要走進裙子裡 */
    const [ux, uy] = [Math.cos(best.b), Math.sin(best.b)];
    const alone = ([u, v]: P3): boolean =>
      sees(u - uy * thick, v + ux * thick) + sees(u + uy * thick, v - ux * thick) === 0;
    while (reach < long * 0.75) {
      const next = lean(elbow, best.b, reach + cell / 2, deep.s, 1).to;
      if (fills(...next) < 1 || !alone(next)) break;
      reach += cell / 2;
      tip = next;
    }
    const wrist = lean(elbow, best.b, reach * 0.58, deep.s, 1).to;
    return { score: best.score + deep.score, joints: [shoulder, elbow, wrist, tip] };
  };
  const arms = (() => {
    const [l, r, same] = [armOf([1]), armOf([-1]), armOf([1, -1])];
    /* 大多數的模型站得左右對稱：兩邊一起看比較不會被裙子、包包騙；差很多才各找各的 */
    const even = same.score * 2 > l.score + r.score - 10;
    const put = (list: readonly P3[], side: Side): P3[] =>
      list.map(([u, y, z]) => [cx + side * u, y, z]);
    return { left: put((even ? same : l).joints, 1), right: put((even ? same : r).joints, -1) };
  })();

  /* ---------- 腿 ---------- */
  const usual = unit * 0.465;
  let fork = 0;
  for (let j = row(unit * 0.2); j < row(unit * 0.6); j++) {
    let whole = true;
    /* 裙子裡面是空的，所以看正中間、前後也在中間的那幾格 */
    for (let up = 0; up < Math.max(3, Math.round((unit * 0.06) / cell)) && whole; up++)
      whole =
        isSolid(g, Math.round(mid), j + up, kc) || isSolid(g, Math.round(mid), j + up, kc + 1);
    if (whole) {
      fork = (j - bottom) * cell;
      break;
    }
  }
  if (fork < unit * 0.36 || fork > unit * 0.55) fork = usual;
  const hips = fork + unit * 0.065;
  const thigh = fork + unit * 0.045;
  /** 這個高度、這一邊的腿的正中間 */
  const legAt = (y: number, side: 1 | -1): P3 | null => {
    const j = row(y);
    let start: [number, number] | null = null;
    let near = Infinity;
    const aim = mid + (side * unit * 0.055) / cell;
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) {
        if ((i - mid) * side <= 0 || !isSolid(g, i, j, k)) continue;
        const d = Math.hypot(i - aim, k - kc);
        if (d < near) {
          near = d;
          start = [i, k];
        }
      }
    if (!start || near * cell > unit * 0.2) return null;
    const seen = new Set([start[0] + nx * start[1]]);
    const stack = [start];
    let [n, x, z] = [0, 0, 0];
    while (stack.length) {
      const [i, k] = stack.pop()!;
      n++;
      x += i;
      z += k;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const [a, b] = [i + dx, k + dz];
        const key = a + nx * b;
        if ((a - mid) * side <= 0 || seen.has(key) || !isSolid(g, a, j, b)) continue;
        if (Math.abs(a - mid) * cell > unit * 0.24) continue;
        seen.add(key);
        stack.push([a, b]);
      }
    }
    return [placeOf(g, x / n, 0, 0)[0], floor + y, placeOf(g, 0, 0, z / n)[2]];
  };
  /* 裙子、大衣會讓那一圈的中間跑到外面 */
  const hipX = (x: number, side: 1 | -1): number =>
    cx + side * clamp((x - cx) * side, unit * 0.04, unit * 0.07);
  const legOf = (side: 1 | -1) => {
    const ankleY = unit * 0.048;
    const kneeY = ankleY + (thigh - ankleY) * 0.5;
    const root = legAt(fork - unit * 0.02, side) ?? [cx + side * unit * 0.055, 0, zc];
    const upper: P3 = [
      hipX(root[0], side),
      floor + thigh,
      clamp(root[2], zc - unit * 0.03, zc + unit * 0.03),
    ];
    const ankle = legAt(ankleY, side) ?? [root[0], floor + ankleY, zc];
    const lower = legAt(kneeY, side) ?? mix(upper, ankle, 0.5);
    /* 腳尖：離地很近的格子最前面 */
    let front = ankle[2];
    for (let j = bottom; j <= row(unit * 0.03); j++)
      for (let i = 0; i < nx; i++) {
        if ((i - mid) * side <= 0) continue;
        if (Math.abs(placeOf(g, i, 0, 0)[0] - ankle[0]) > unit * 0.06) continue;
        for (let k = nz - 1; k > 0; k--)
          if (isSolid(g, i, j, k)) {
            front = Math.max(front, placeOf(g, 0, 0, k)[2]);
            break;
          }
      }
    const back = Math.min(ankle[2], front - unit * 0.05);
    return {
      upper,
      lower,
      ankle: [ankle[0], ankle[1], ankle[2]] as P3,
      toes: [ankle[0], floor + unit * 0.014, back + (front - back) * 0.62] as P3,
    };
  };
  const [legL, legR] = [legOf(1), legOf(-1)];

  const out: Points = {
    head: [cx, floor + neckTop, neckZ],
    neck: [cx, floor + neckLow, neckZ],
    hips: [cx, floor + hips, depth(hips) ?? zc],
    leftUpperArm: arms.left[0]!,
    leftLowerArm: arms.left[1]!,
    leftHand: arms.left[2]!,
    leftTip: arms.left[3]!,
    rightUpperArm: arms.right[0]!,
    rightLowerArm: arms.right[1]!,
    rightHand: arms.right[2]!,
    rightTip: arms.right[3]!,
    leftUpperLeg: legL.upper,
    leftLowerLeg: legL.lower,
    leftFoot: legL.ankle,
    leftToes: legL.toes,
    rightUpperLeg: legR.upper,
    rightLowerLeg: legR.lower,
    rightFoot: legR.ankle,
    rightToes: legR.toes,
  };
  /* 左右差一點點的當成一樣：格子的誤差不要變成歪的骨架 */
  for (const part of [
    'UpperArm',
    'LowerArm',
    'Hand',
    'Tip',
    'UpperLeg',
    'LowerLeg',
    'Foot',
    'Toes',
  ] as const) {
    const [a, b] = [out[`left${part}`], out[`right${part}`]];
    const flip: P3 = [2 * cx - b[0], b[1], b[2]];
    if (gap(a, flip) > tall * 0.045) continue;
    const m = mix(a, flip, 0.5);
    out[`left${part}`] = m;
    out[`right${part}`] = [2 * cx - m[0], m[1], m[2]];
  }
  return out;
}
