/**
 * 電腦畫的樣本（純計算）：
 * - 指紋：核心點與三角點決定紋路的方向，再從雜訊反覆做方向濾波，長出一條一條的紋線。
 * - DNA 條帶：每個人一組條帶的位置與濃淡。
 * - 彈頭：一條橫向的深淺，往下拉成刮痕。
 */
import { createRandom, type Pt } from '@/core/vector/kit';
import type { ForensicDoc } from './model';

export const PW = 136;
export const PH = 168;
export const PATTERNS = ['loopL', 'loopR', 'whorl', 'arch', 'twin'] as const;
export type Pattern = (typeof PATTERNS)[number];
export const PATTERN_LABEL: Record<Pattern, string> = {
  loopL: '左箕',
  loopR: '右箕',
  whorl: '斗形',
  arch: '弧形',
  twin: '雙箕',
};

/** 指紋：每格 -1（溝）～1（紋線） */
export function fingerprint(pattern: Pattern, seed: string): Float32Array {
  const r = createRandom(`print-${pattern}-${seed}`);
  const cx = PW / 2 + r.signed() * 9;
  const cy = PH * 0.42 + r.signed() * 9;
  const j = () => r.signed() * 6;
  let cores: Pt[] = [];
  let deltas: Pt[] = [];
  if (pattern === 'loopL' || pattern === 'loopR') {
    const s = pattern === 'loopL' ? 1 : -1;
    cores = [[cx - s * 3, cy]];
    deltas = [[cx + s * (34 + j()), cy + 48 + j()]];
  } else if (pattern === 'whorl') {
    const gap = 5 + r.next() * 9;
    cores = [
      [cx + j() / 3, cy - gap],
      [cx + j() / 3, cy + gap],
    ];
    deltas = [
      [cx - 46 + j(), cy + 48 + j()],
      [cx + 46 + j(), cy + 48 + j()],
    ];
  } else if (pattern === 'twin') {
    const s = r.next() < 0.5 ? 1 : -1;
    cores = [
      [cx - s * 11, cy - 11],
      [cx + s * 11, cy + 11],
    ];
    deltas = [
      [cx - 48 + j(), cy + 40 + j()],
      [cx + 48 + j(), cy + 52 + j()],
    ];
  }
  const wave = Array.from({ length: 4 }, () => [
    r.range(0.015, 0.045),
    r.range(0.015, 0.045),
    r.range(0, 6.28),
    r.range(0.05, 0.15),
  ]);
  const lift = r.range(0.7, 1.15);
  /* 方向分成 24 種，每種一個濾波核 */
  const DIRS = 24;
  const R = 6;
  const side = R * 2 + 1;
  const lambda = r.range(6.7, 7.9);
  const kernels = Array.from({ length: DIRS }, (_, k) => {
    const a = (k / DIRS) * Math.PI;
    const g = new Float32Array(side * side);
    let sum = 0;
    let abs = 0;
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const along = x * Math.cos(a) + y * Math.sin(a);
        const across = -x * Math.sin(a) + y * Math.cos(a);
        const v =
          Math.exp(-(across * across) / 12 - (along * along) / 18) *
          Math.cos((across * Math.PI * 2) / lambda);
        g[(y + R) * side + x + R] = v;
        sum += v;
      }
    for (let i = 0; i < g.length; i++) {
      g[i] = g[i]! - sum / g.length;
      abs += Math.abs(g[i]!);
    }
    return g.map((v) => v / abs);
  });
  const dir = new Uint8Array(PW * PH);
  for (let y = 0; y < PH; y++)
    for (let x = 0; x < PW; x++) {
      let a = 0;
      if (pattern === 'arch') {
        const u = (x - cx) / (PW / 2);
        a = Math.atan(
          -Math.sin(u * Math.PI) * lift * Math.exp(-(((y - cy - 14) / 46) ** 2)) * 1.25,
        );
        a = -a;
      } else {
        for (const [px, py] of cores) a += Math.atan2(py - y, x - px);
        for (const [px, py] of deltas) a -= Math.atan2(py - y, x - px);
        a = -a / 2;
      }
      for (const [fx, fy, p, k] of wave) a += Math.sin(x * fx! + y * fy! * 1.3 + p!) * k!;
      const k = Math.round((a / Math.PI) * DIRS) % DIRS;
      dir[y * PW + x] = (k + DIRS) % DIRS;
    }
  let from = new Float32Array(PW * PH).map(() => r.signed());
  let to = new Float32Array(PW * PH);
  for (let n = 0; n < 7; n++) {
    for (let y = 0; y < PH; y++)
      for (let x = 0; x < PW; x++) {
        const g = kernels[dir[y * PW + x]!]!;
        let v = 0;
        for (let q = -R; q <= R; q++) {
          const yy = y + q;
          if (yy < 0 || yy >= PH) continue;
          const row = yy * PW;
          const gr = (q + R) * side + R;
          for (let p = -R; p <= R; p++) {
            const xx = x + p;
            if (xx >= 0 && xx < PW) v += from[row + xx]! * g[gr + p]!;
          }
        }
        to[y * PW + x] = Math.tanh(v * 7);
      }
    [from, to] = [to, from];
  }
  return from;
}

/** 平滑的雜訊（0～1） */
function blotches(seed: string, scale: number): (x: number, y: number) => number {
  const r = createRandom(seed);
  const n = 32;
  const g = Array.from({ length: n * n }, () => r.next());
  return (x, y) => {
    const u = x / scale;
    const v = y / scale;
    const [i, k] = [Math.floor(u), Math.floor(v)];
    const s = (t: number) => t * t * (3 - 2 * t);
    const [a, b] = [s(u - i), s(v - k)];
    const at = (p: number, q: number) => g[(((q % n) + n) % n) * n + (((p % n) + n) % n)]!;
    return (
      (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) +
      (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b
    );
  };
}
export interface PrintLook {
  seed: string;
  /** 0～1 */
  loss: number;
  dirt: number;
  color: [number, number, number];
}
/** 指紋 → 像素（每格放大 S 倍，邊緣平滑） */
export const PRINT_SCALE = 3;
export function printPixels(
  f: Float32Array,
  look: PrintLook,
): { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> } {
  const S = PRINT_SCALE;
  const [w, h] = [PW * S, PH * S];
  const data = new Uint8ClampedArray(w * h * 4);
  const r = createRandom(`look-${look.seed}`);
  const patch = blotches(`patch-${look.seed}`, 17);
  const fine = blotches(`fine-${look.seed}`, 2.1);
  /* 殘缺：留下的橢圓變小、偏到一邊 */
  const keep = 1 - look.loss * 0.62;
  const ox = PW / 2 + r.signed() * PW * 0.22 * look.loss;
  const oy = PH / 2 + r.signed() * PH * 0.16 * look.loss;
  const scars = Array.from({ length: Math.round(look.dirt * 5) }, () => ({
    x: r.range(0, PW),
    y: r.range(0, PH),
    a: r.range(0, Math.PI),
    w: r.range(0.5, 1.6),
  }));
  const at = (x: number, y: number) => {
    const xx = Math.min(PW - 1.001, Math.max(0, x));
    const yy = Math.min(PH - 1.001, Math.max(0, y));
    const [i, k] = [Math.floor(xx), Math.floor(yy)];
    const [a, b] = [xx - i, yy - k];
    const q = k * PW + i;
    return (
      (f[q]! * (1 - a) + f[q + 1]! * a) * (1 - b) + (f[q + PW]! * (1 - a) + f[q + PW + 1]! * a) * b
    );
  };
  const step = (e0: number, e1: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [u, v] = [x / S, y / S];
      const full = Math.hypot((u - PW / 2) / (PW * 0.46), (v - PH / 2) / (PH * 0.47));
      const part = Math.hypot((u - ox) / (PW * 0.46 * keep), (v - oy) / (PH * 0.47 * keep));
      const p = patch(u, v);
      const edge =
        (1 - step(0.84, 1.02, full + (p - 0.5) * 0.16)) *
        (1 - step(0.8, 1.05, part + (p - 0.5) * 0.5 * look.loss));
      if (edge <= 0) continue;
      let ink = step(-0.12, 0.3, at(u, v) + (fine(u, v) - 0.5) * (0.35 + look.dirt * 0.9));
      /* 壓得不均勻：有的地方淡、有的糊成一片 */
      const q = patch(v + 60, u + 90);
      ink *=
        1 - step(0.62 - look.dirt * 0.22, 0.95 - look.dirt * 0.2, q) * (0.35 + look.dirt * 0.65);
      ink = Math.max(ink, step(0.8, 1, patch(u + 130, v + 40)) * look.dirt * 0.75);
      for (const s of scars)
        if (Math.abs((u - s.x) * Math.sin(s.a) - (v - s.y) * Math.cos(s.a)) < s.w) ink *= 0.12;
      const k = (y * w + x) * 4;
      data[k] = look.color[0];
      data[k + 1] = look.color[1];
      data[k + 2] = look.color[2];
      data[k + 3] = Math.round(ink * edge * 235);
    }
  return { width: w, height: h, data };
}

/** 每位嫌疑人的紋型與種子；證據用犯人的（都不是時用另外一個人的） */
export interface PrintPlan {
  suspects: { pattern: Pattern; seed: string }[];
  evidence: { pattern: Pattern; seed: string };
}
export function printPlan(d: ForensicDoc): PrintPlan {
  const r = createRandom(`plan-${d.seed}`);
  const base = r.pick(PATTERNS.filter((p) => p !== 'arch'));
  const others = PATTERNS.filter((p) => p !== base);
  const who = d.suspects.findIndex((s) => s.id === d.culprit);
  const suspects = d.suspects.map((_, i) => {
    let pattern: Pattern = base;
    if (i !== who) {
      if (d.level === 'easy') pattern = others[i % others.length]!;
      else if (d.level === 'normal') pattern = r.next() < 0.5 ? base : r.pick(others);
    }
    return { pattern, seed: `${d.seed}-${i}` };
  });
  return { suspects, evidence: suspects[who] ?? { pattern: base, seed: `${d.seed}-x` } };
}

/* ---------- DNA ---------- */
export interface Band {
  /** 0（上）～1（下） */
  y: number;
  /** 濃淡 0～1 */
  v: number;
}
export function dnaPlan(d: ForensicDoc): { suspects: Band[][]; evidence: Band[] } {
  const r = createRandom(`dna-${d.seed}`);
  const SLOTS = 34;
  const y = (k: number) => 0.06 + (k / (SLOTS - 1)) * 0.88;
  const roll = (n: number, avoid: ReadonlySet<number>) => {
    const s = new Set<number>();
    for (let i = 0; i < 200 && s.size < n; i++) {
      const k = r.int(0, SLOTS - 1);
      /* 緊鄰的兩條會糊成一條 */
      if (!avoid.has(k) && !s.has(k - 1) && !s.has(k + 1)) s.add(k);
    }
    return s;
  };
  const COUNT = 11;
  const real = roll(COUNT, new Set());
  const share = { easy: 2, normal: 5, hard: 9 }[d.level];
  const who = d.suspects.findIndex((s) => s.id === d.culprit);
  const same = new Set<string>([[...real].sort().join()]);
  const lane = (s: ReadonlySet<number>): Band[] =>
    [...s].sort((a, b) => a - b).map((k) => ({ y: y(k), v: r.range(0.55, 1) }));
  const suspects = d.suspects.map((_, i) => {
    if (i === who) return lane(real);
    for (;;) {
      const kept = [...real].sort(() => r.next() - 0.5).slice(0, share);
      const near = new Set([...real, ...kept.flatMap((k) => [k - 1, k + 1])]);
      const mine = new Set([...kept, ...roll(COUNT - kept.length, near)]);
      const key = [...mine].sort().join();
      if (same.has(key)) continue;
      same.add(key);
      return lane(mine);
    }
  });
  /* 殘缺：有的條帶淡到快看不見（不會全部消失） */
  const evidence = lane(real).map((b) => ({
    y: b.y,
    v: r.next() < (d.loss / 100) * 0.6 ? b.v * 0.14 : b.v * r.range(0.6, 0.95),
  }));
  return { suspects, evidence };
}

/* ---------- 彈頭 ---------- */
export const MARKS = 180;
/** 橫向的深淺，0～1 */
export function bulletPlan(d: ForensicDoc): { suspects: number[][]; evidence: number[] } {
  const r = createRandom(`bullet-${d.seed}`);
  const roll = (): number[] => {
    const v = new Array<number>(MARKS).fill(0.5);
    for (let i = 0; i < 44; i++) {
      const at = r.int(0, MARKS - 1);
      const w = r.int(1, 5);
      const k = r.signed() * 0.42;
      for (let x = at; x < Math.min(MARKS, at + w); x++) v[x] = v[x]! + k;
    }
    return v.map((x) => Math.min(1, Math.max(0, x + r.signed() * 0.05)));
  };
  const real = roll();
  const like = { easy: 0, normal: 0.3, hard: 0.6 }[d.level];
  const who = d.suspects.findIndex((s) => s.id === d.culprit);
  const suspects = d.suspects.map((_, i) => {
    if (i === who) return real;
    const own = roll();
    /* 像的部分一段一段地借 */
    for (let at = 0; at < MARKS; at += 18)
      if (r.next() < like) for (let x = at; x < Math.min(MARKS, at + 18); x++) own[x] = real[x]!;
    /* 至少有三段完全不一樣 */
    const fresh = roll();
    for (let n = 0; n < 3; n++) {
      const at = r.int(0, 9) * 18;
      for (let x = at; x < at + 18; x++) own[x] = fresh[x]!;
    }
    return own;
  });
  return { suspects, evidence: real };
}
