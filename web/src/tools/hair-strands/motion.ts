/**
 * 晃動：每一束用代表的那一根做模擬（慣性＋往原本的形狀拉回去＋長度不變＋不穿進頭裡），
 * 一次算好一整段、首尾接起來，播放和存動圖都讀同一份，所以停在哪裡都一樣。
 */
import { buildTree, nearest } from './solve/bvh';
import { faceNormal, type Strands } from './solve/groom';
import type { RawMesh } from './solve/surface';

/** 每一束從根到尾記幾點 */
export const MOVE_STEPS = 16;
const FPS = 30;

export const MOTIONS = ['still', 'breeze', 'wind', 'turn', 'flip', 'nod', 'jump'] as const;
export type MotionId = (typeof MOTIONS)[number];
export interface MotionOptions {
  id: MotionId;
  /** 幅度（1＝正常） */
  power: number;
  /** 多軟（0 硬～1 軟） */
  soft: number;
  /** 風從哪個方向來（度；0＝正面、90＝左邊） */
  from: number;
  /** 一輪幾秒 */
  seconds: number;
}
/** 頭的姿勢：度、往上多少（頭的半徑） */
export interface Pose {
  yaw: number;
  pitch: number;
  roll: number;
  up: number;
}
export const STILL: Pose = { yaw: 0, pitch: 0, roll: 0, up: 0 };

const TAU = Math.PI * 2;
const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
/** t：0～1 一輪；頭尾一樣 */
export function poseAt(o: Pick<MotionOptions, 'id' | 'power'>, t: number): Pose {
  const u = t - Math.floor(t);
  const a = u * TAU;
  const k = o.power;
  switch (o.id) {
    case 'turn':
      return { ...STILL, yaw: 38 * k * Math.sin(a), roll: 3 * k * Math.sin(a) };
    case 'flip': {
      /* 慢慢轉過去，再一下子甩回來 */
      const v = u < 0.42 ? ease(u / 0.42) : 1 - ease((u - 0.42) / 0.22);
      const over = u > 0.64 ? Math.sin((u - 0.64) * 15) * Math.exp(-(u - 0.64) * 9) : 0;
      return { yaw: (52 * v - 5 * over) * k, pitch: 9 * k * v, roll: -7 * k * v, up: 0 };
    }
    case 'nod':
      return { ...STILL, pitch: 17 * k * Math.sin(a) ** 2 * (u < 0.5 ? 1 : 0.55) };
    case 'jump': {
      const h = u < 0.5 ? Math.max(0, Math.sin(u * TAU)) : 0;
      const dip = u >= 0.5 ? Math.sin((u - 0.5) * TAU) * Math.exp(-(u - 0.5) * 6) : 0;
      return { ...STILL, up: (0.75 * h - 0.16 * dip) * k, pitch: -5 * k * h + 6 * k * dip };
    }
    default:
      return STILL;
  }
}
/** 風有多大（一秒的加速度，頭的半徑） */
function windAt(o: MotionOptions, u: number, x: number, y: number, z: number): number {
  if (o.id !== 'breeze' && o.id !== 'wind') return 0;
  const a = u * TAU;
  const roll = x * 0.9 + y * 1.1 + z * 0.8;
  const gust =
    0.62 +
    0.26 * Math.sin(a) +
    0.2 * Math.sin(2 * a - roll) +
    0.13 * Math.sin(5 * a - roll * 2.2) +
    0.08 * Math.sin(9 * a - roll * 4);
  return (o.id === 'wind' ? 30 : 7) * o.power * gust;
}

export interface Baked {
  frames: number;
  seconds: number;
  rows: number;
  /** 一格 MOVE_STEPS × rows × 4；格與格接著放 */
  data: Float32Array;
  options: MotionOptions;
}

type M3 = number[];
const turn = ({ yaw, pitch, roll }: Pose): M3 => {
  const k = Math.PI / 180;
  const [a, b] = [Math.cos(pitch * k), Math.sin(pitch * k)];
  const [c, d] = [Math.cos(yaw * k), Math.sin(yaw * k)];
  const [e, f] = [Math.cos(roll * k), Math.sin(roll * k)];
  /* 和 three 的 YXZ 一樣 */
  return [
    c * e + d * b * f,
    d * b * e - c * f,
    a * d,
    a * f,
    a * e,
    -b,
    c * b * f - d * e,
    d * f + c * b * e,
    a * c,
  ];
};

/** 代表的那幾根，平均取 MOVE_STEPS 點 */
export function guides(s: Strands): Float32Array {
  const G = s.lead.length;
  const N = s.points;
  const out = new Float32Array(G * MOVE_STEPS * 3);
  for (let g = 0; g < G; g++)
    for (let j = 0; j < MOVE_STEPS; j++) {
      const w = (j / (MOVE_STEPS - 1)) * (N - 1);
      const k = Math.min(N - 2, Math.floor(w));
      const a = (s.lead[g]! * N + k) * 3;
      for (let q = 0; q < 3; q++)
        out[(g * MOVE_STEPS + j) * 3 + q] =
          s.pos[a + q]! + (s.pos[a + 3 + q]! - s.pos[a + q]!) * (w - k);
    }
  return out;
}

/** 每一點旁邊的身體表面：方向、離多遠（離得遠的不管） */
export function walls(rest: Float32Array, body: RawMesh): Float32Array {
  const tree = buildTree(body.pos, body.idx);
  const n = rest.length / 3;
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [rest[i * 3]!, rest[i * 3 + 1]!, rest[i * 3 + 2]!];
    const h = nearest(tree, x, y, z, 0.7);
    if (!h) continue;
    const g = faceNormal(body, h.face);
    out.set([...g, (x - h.x) * g[0] + (y - h.y) * g[1] + (z - h.z) * g[2]], i * 4);
  }
  return out;
}

/** body：和髮絲同一個座標的頭與身體（選填），頭髮不會晃進去 */
export function bake(s: Strands, o: MotionOptions, body?: RawMesh | null): Baked | null {
  if (o.id === 'still') return null;
  const M = MOVE_STEPS;
  const rest = guides(s);
  const wall = body ? walls(rest, body) : null;
  const G = s.lead.length;
  const n = G * M;
  const seconds = Math.max(0.5, o.seconds);
  const frames = Math.max(8, Math.round(seconds * FPS));
  const sub = 3;
  const dt = seconds / frames / sub;
  /* 每一段多長、每一點能動多少 */
  const seg = new Float32Array(n);
  const free = new Float32Array(n);
  for (let g = 0; g < G; g++) {
    let L = 0;
    for (let j = 1; j < M; j++) {
      const a = (g * M + j) * 3;
      seg[g * M + j] = Math.hypot(
        rest[a]! - rest[a - 3]!,
        rest[a + 1]! - rest[a - 2]!,
        rest[a + 2]! - rest[a - 1]!,
      );
      L += seg[g * M + j]!;
    }
    /* 離頭皮越遠越能動；貼著頭的那一段幾乎不動 */
    const long = Math.min(1, Math.max(0.12, (L - 0.2) / 2.4));
    let at = 0;
    for (let j = 1; j < M; j++) {
      at += seg[g * M + j]!;
      const a = (g * M + j) * 3;
      const out = Math.hypot(
        rest[a]! / s.skull.radii[0],
        rest[a + 1]! / s.skull.radii[1],
        rest[a + 2]! / s.skull.radii[2],
      );
      const off = Math.min(1, Math.max(0, (out - 1.04) / 0.5));
      const t = Math.min(1, at / Math.max(0.6, L));
      free[g * M + j] = t ** 1.2 * long * (0.22 + 0.78 * off);
    }
  }
  const p = new Float32Array(n * 3);
  const old = new Float32Array(n * 3);
  const data = new Float32Array(frames * n * 4);
  const goal = new Float32Array(n * 3);
  const put = (P: Pose, to: Float32Array): M3 => {
    const m = turn(P);
    for (let i = 0; i < n * 3; i += 3) {
      const [x, y, z] = [rest[i]!, rest[i + 1]!, rest[i + 2]!];
      to[i] = m[0]! * x + m[1]! * y + m[2]! * z;
      to[i + 1] = m[3]! * x + m[4]! * y + m[5]! * z + P.up;
      to[i + 2] = m[6]! * x + m[7]! * y + m[8]! * z;
    }
    return m;
  };
  put(poseAt(o, 0), p);
  old.set(p);
  const w = (o.from * Math.PI) / 180;
  const [wx, wz] = [-Math.sin(w), -Math.cos(w)];
  const [ra, rb, rc] = s.skull.radii.map((r) => r * 1.02);
  /* 拉回去的力：越軟越小（每秒的平方） */
  const hold = 260 * (1 - o.soft) ** 2 + 16;
  const drag = Math.exp(-dt * (3.4 + 4 * (1 - o.soft)));
  const rounds = 3;
  let mat: M3 = [];
  for (let f = 0; f < frames * rounds; f++) {
    for (let q = 0; q < sub; q++) {
      const u = (f + (q + 1) / sub) / frames;
      const pose = poseAt(o, u);
      mat = put(pose, goal);
      for (let g = 0; g < G; g++) {
        const r = g * M * 3;
        for (let k = 0; k < 3; k++) {
          p[r + k] = goal[r + k]!;
          old[r + k] = goal[r + k]!;
        }
        for (let j = 1; j < M; j++) {
          const i = g * M + j;
          const a = i * 3;
          const fr = free[i]!;
          const [x, y, z] = [p[a]!, p[a + 1]!, p[a + 2]!];
          const blow = windAt(o, u, x, y, z) * Math.min(1, fr * 1.6);
          /* 能動的：慣性＋拉回去；不能動的：直接跟著頭 */
          const spring = hold / (0.15 + fr * fr * 2.6);
          const pull = 1 - Math.exp(-spring * dt * dt);
          let nx = x + (x - old[a]!) * drag + wx * blow * dt * dt;
          let ny = y + (y - old[a + 1]!) * drag + blow * 0.12 * dt * dt;
          let nz = z + (z - old[a + 2]!) * drag + wz * blow * dt * dt;
          nx += (goal[a]! - nx) * pull;
          ny += (goal[a + 1]! - ny) * pull;
          nz += (goal[a + 2]! - nz) * pull;
          const follow = (1 - Math.min(1, fr * 5)) ** 2;
          old[a] = x;
          old[a + 1] = y;
          old[a + 2] = z;
          p[a] = nx + (goal[a]! - nx) * follow;
          p[a + 1] = ny + (goal[a + 1]! - ny) * follow;
          p[a + 2] = nz + (goal[a + 2]! - nz) * follow;
        }
        /* 偏移沿著頭髮抹平：頭髮有硬度，不會折成一團 */
        for (let round = 0; round < 2; round++) {
          for (let k = 0; k < 3; k++) {
            let before = 0;
            for (let j = 1; j < M; j++) {
              const a = (g * M + j) * 3 + k;
              const d = p[a]! - goal[a]!;
              const next = j < M - 1 ? p[a + 3]! - goal[a + 3]! : d * 2 - before;
              const mild = d * 0.4 + (before + next) * 0.3;
              before = d;
              p[a] = goal[a]! + mild;
            }
          }
        }
        for (let j = 1; j < M; j++) {
          const a = (g * M + j) * 3;
          /* 不穿進頭裡（換回頭的方向再量） */
          const [x, y, z] = [p[a]!, p[a + 1]! - pose.up, p[a + 2]!];
          const lx = mat[0]! * x + mat[3]! * y + mat[6]! * z;
          const ly = mat[1]! * x + mat[4]! * y + mat[7]! * z;
          const lz = mat[2]! * x + mat[5]! * y + mat[8]! * z;
          const d = Math.hypot(lx / ra!, ly / rb!, lz / rc!);
          const least = Math.min(
            1,
            Math.hypot(rest[a]! / ra!, rest[a + 1]! / rb!, rest[a + 2]! / rc!),
          );
          if (d < least && d > 0.05) {
            const k = least / d;
            p[a] = x * k;
            p[a + 1] = y * k + pose.up;
            p[a + 2] = z * k;
          }
          if (wall) {
            const w = (g * M + j) * 4;
            const [nx, ny, nz, d0] = [wall[w]!, wall[w + 1]!, wall[w + 2]!, wall[w + 3]!];
            if (nx || ny || nz) {
              const [x, y, z] = [p[a]!, p[a + 1]! - pose.up, p[a + 2]!];
              const lx = mat[0]! * x + mat[3]! * y + mat[6]! * z - rest[a]!;
              const ly = mat[1]! * x + mat[4]! * y + mat[7]! * z - rest[a + 1]!;
              const lz = mat[2]! * x + mat[5]! * y + mat[8]! * z - rest[a + 2]!;
              /* 往身體那邊最多走到貼著表面 */
              const deep = -Math.max(0, d0 - 0.03) - (lx * nx + ly * ny + lz * nz);
              if (deep > 0) {
                const [ux, uy, uz] = [nx * deep, ny * deep, nz * deep];
                p[a]! += mat[0]! * ux + mat[1]! * uy + mat[2]! * uz;
                p[a + 1]! += mat[3]! * ux + mat[4]! * uy + mat[5]! * uz;
                p[a + 2]! += mat[6]! * ux + mat[7]! * uy + mat[8]! * uz;
              }
            }
          }
          /* 長度不變 */
          const dx = p[a]! - p[a - 3]!;
          const dy = p[a + 1]! - p[a - 2]!;
          const dz = p[a + 2]! - p[a - 1]!;
          const l = Math.hypot(dx, dy, dz) || 1;
          const k = seg[g * M + j]! / l;
          p[a] = p[a - 3]! + dx * k;
          p[a + 1] = p[a - 2]! + dy * k;
          p[a + 2] = p[a - 1]! + dz * k;
        }
      }
    }
    const at = ((f + 1) % frames) * n * 4;
    if (f + 1 < frames * (rounds - 1)) continue;
    const { up } = poseAt(o, (f + 1) / frames);
    for (let i = 0; i < n; i++) {
      const a = i * 3;
      const [x, y, z] = [p[a]!, p[a + 1]! - up, p[a + 2]!];
      data[at + i * 4] = mat[0]! * x + mat[3]! * y + mat[6]! * z - rest[a]!;
      data[at + i * 4 + 1] = mat[1]! * x + mat[4]! * y + mat[7]! * z - rest[a + 1]!;
      data[at + i * 4 + 2] = mat[2]! * x + mat[5]! * y + mat[8]! * z - rest[a + 2]!;
    }
  }
  blend(data, rest, G, frames);
  return { frames, seconds, rows: G, data, options: o };
}

/** 附近的幾束互相帶一點，才不會各飛各的 */
function blend(data: Float32Array, rest: Float32Array, G: number, frames: number): void {
  const M = MOVE_STEPS;
  const K = 4;
  const near = new Int32Array(G * K).fill(-1);
  for (let g = 0; g < G; g++) {
    const best = new Float32Array(K).fill(Infinity);
    for (let h = 0; h < G; h++) {
      if (h === g) continue;
      let d = 0;
      for (const j of [4, 9, M - 1])
        for (let k = 0; k < 3; k++)
          d += (rest[(g * M + j) * 3 + k]! - rest[(h * M + j) * 3 + k]!) ** 2;
      for (let i = 0; i < K; i++)
        if (d < best[i]!) {
          for (let q = K - 1; q > i; q--) {
            best[q] = best[q - 1]!;
            near[g * K + q] = near[g * K + q - 1]!;
          }
          best[i] = d;
          near[g * K + i] = h;
          break;
        }
    }
  }
  const row = M * 4;
  const size = G * row;
  for (let round = 0; round < 2; round++)
    for (let f = 0; f < frames; f++) {
      const from = data.slice(f * size, (f + 1) * size);
      for (let g = 0; g < G; g++)
        for (let i = 0; i < row; i++) {
          let v = 0;
          let c = 0;
          for (let q = 0; q < K; q++) {
            const h = near[g * K + q]!;
            if (h < 0) continue;
            v += from[h * row + i]!;
            c++;
          }
          if (c) data[f * size + g * row + i] = from[g * row + i]! * 0.5 + (v / c) * 0.5;
        }
    }
}

/** 第幾秒每一束偏多少（兩格之間補間），寫進 out */
export function moveAt(b: Baked, seconds: number, out: Float32Array): Float32Array {
  const size = b.rows * MOVE_STEPS * 4;
  const u = (((seconds / b.seconds) % 1) + 1) % 1;
  const w = u * b.frames;
  const i = Math.floor(w) % b.frames;
  const t = w - Math.floor(w);
  const a = i * size;
  const c = ((i + 1) % b.frames) * size;
  for (let k = 0; k < size; k++) out[k] = b.data[a + k]! + (b.data[c + k]! - b.data[a + k]!) * t;
  return out;
}
