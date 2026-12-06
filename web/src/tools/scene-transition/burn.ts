/**
 * 紙張燃燒（2026-12-05，參考くま。「演出APNGメーカー」的「紙が燃える」的行為：燒的方向、燒過的顏色或圖、火星與灰；
 * 程式與畫法本站自己做）。
 *
 * 每個像素有一個「燒到的時間」T（0～1）：起火的位置（沿方向、從中心、到處起火）＋雲狀的雜訊，讓燒的邊緣不規則。
 * 燒的前緣 f 隨進度從 0 之前走到 1 之後；每個像素離前緣的距離（px，用 T 的斜率換算）決定它的樣子：
 * - 前緣還沒到：原本的樣子；前緣前面一段（焦痕寬，跟著邊緣柔和度）慢慢烤焦變暗；
 * - 前緣上：一條發亮的火線（邊緣發光的顏色，中心偏白熱）；
 * - 燒過：蓋上時是顏色（或使用者選的圖），火線後面一段有零星的餘燼。
 * 揭開時是另一條前緣（trail）把顏色（紙）燒掉、露出畫面；掃過、蓋上再揭開的回程就是兩條前緣一起走。
 * 火星（亮的小點往上飄）與灰（暗的小片翻著往上飄）從前緣經過的地方冒出來，量跟著「火星與灰」。
 */
import { fbm2, hashUnit } from '@/core/timeline';
import type { Direction8 } from '@/core/transition';
import { FxLayer, type PixelSource, type Rgb } from './fxlayer';

export type BurnSpread = 'direction' | 'center' | 'spots';

export interface BurnParams {
  spread: BurnSpread;
  direction: Direction8;
  center: readonly [number, number];
  seed: number;
  /** 反向順序 */
  reverse: boolean;
  /** 邊緣柔和度 1～255：焦痕的寬度 */
  softness: number;
  /** 0～100：火星與灰的量 */
  sparks: number;
  /** 火線的顏色（null＝不發光：沒有火線、火星與餘燼，只有焦痕與灰） */
  glow: Rgb | null;
  /** 動作時間（秒）：火星飄動的速度 */
  duration: number;
}

/** 一格：lead＝把畫面燒成顏色的前緣、trail＝把顏色燒掉的前緣（進度 0～1；沒有時 ±Infinity） */
export interface BurnFrame {
  lead: number;
  trail: number;
  color: Rgb;
}

/** 焦痕（烤焦的紙）、白熱的火線中心、餘燼、灰的顏色 */
const CHAR: Rgb = [38, 22, 12];
const HOT: Rgb = [255, 244, 214];
const EMBER: Rgb = [196, 52, 10];
const ASH: Rgb = [70, 66, 62];

/** 燒的時間圖：在較小的格子上算（最寬 640），再雙線性放大到畫面大小 */
function burnField(W: number, H: number, p: BurnParams): { T: Float32Array; G: Float32Array } {
  const gw = Math.min(W, 640);
  const gh = Math.max(2, Math.round((gw * H) / W));
  const g = new Float32Array(gw * gh);
  const cx = p.center[0];
  const cy = p.center[1];
  const aspect = W / H;
  const far =
    Math.max(
      Math.hypot(cx * aspect, cy),
      Math.hypot((1 - cx) * aspect, cy),
      Math.hypot(cx * aspect, 1 - cy),
      Math.hypot((1 - cx) * aspect, 1 - cy),
    ) || 1;
  /* 到處起火：4～6 個起火點，各自晚一點點起火 */
  const spots: [number, number, number][] = [];
  if (p.spread === 'spots') {
    const k = 4 + Math.floor(hashUnit(p.seed, 900, 1) * 3);
    for (let i = 0; i < k; i++)
      spots.push([
        0.1 + 0.8 * hashUnit(p.seed, 901 + i, 2),
        0.12 + 0.76 * hashUnit(p.seed, 901 + i, 3),
        i === 0 ? 0 : 0.05 + 0.3 * hashUnit(p.seed, 901 + i, 4),
      ]);
  }
  const lambda = gh / 3;
  let lo = Infinity;
  let hi = -Infinity;
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const u = (x + 0.5) / gw;
      const v = (y + 0.5) / gh;
      let b: number;
      if (p.spread === 'center') b = Math.hypot((u - cx) * aspect, v - cy) / far;
      else if (p.spread === 'spots') {
        b = Infinity;
        for (const [sx, sy, delay] of spots)
          b = Math.min(b, delay + Math.hypot((u - sx) * aspect, v - sy) / (0.9 * aspect));
      } else {
        const d = p.direction;
        const fx = d.endsWith('left') ? 1 - u : u;
        const fy = d.startsWith('up') ? 1 - v : v;
        b = d === 'right' || d === 'left' ? fx : d === 'down' || d === 'up' ? fy : (fx + fy) / 2;
      }
      /* 雲狀的雜訊先把座標扭一下（邊緣會捲起來），再疊上去 */
      const qx = x / lambda;
      const qy = y / lambda;
      const wx = fbm2(p.seed * 7 + 11, qx * 0.7, qy * 0.7, { octaves: 3 }) - 0.5;
      const wy = fbm2(p.seed * 7 + 17, qx * 0.7, qy * 0.7, { octaves: 3 }) - 0.5;
      const n = fbm2(p.seed * 7 + 3, qx + 1.2 * wx, qy + 1.2 * wy) - 0.5;
      const t = b + 0.42 * n;
      g[y * gw + x] = t;
      if (t < lo) lo = t;
      if (t > hi) hi = t;
    }
  const span = hi - lo || 1;
  for (let i = 0; i < g.length; i++) {
    const t = (g[i] - lo) / span;
    g[i] = p.reverse ? 1 - t : t;
  }
  /* 放大到畫面大小；斜率（每 px 的變化）一起算 */
  const T = new Float32Array(W * H);
  const G = new Float32Array(W * H);
  const sx = gw / W;
  const sy = gh / H;
  const at = (x: number, y: number) =>
    g[(y < 0 ? 0 : y >= gh ? gh - 1 : y) * gw + (x < 0 ? 0 : x >= gw ? gw - 1 : x)];
  for (let y = 0; y < H; y++) {
    const fy = (y + 0.5) * sy - 0.5;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = (x + 0.5) * sx - 0.5;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const a = at(x0, y0);
      const b = at(x0 + 1, y0);
      const c = at(x0, y0 + 1);
      const d = at(x0 + 1, y0 + 1);
      const i = y * W + x;
      T[i] = a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
      const dx = (b - a + (d - c - b + a) * ty) * sx;
      const dy = (c - a + (d - c - b + a) * tx) * sy;
      G[i] = Math.hypot(dx, dy);
    }
  }
  return { T, G };
}

/**
 * 燒到的時間圖與斑點只跟尺寸、起火的位置、方向、中心、花紋、反向順序有關：記住最後一組，
 * 改顏色、柔和度、火星與灰、時間等其他設定時不用重算（預覽改設定時的長任務，2026-12-06）。
 */
let lastField: { key: string; T: Float32Array; G: Float32Array; speck: Float32Array } | null = null;

function cachedField(W: number, H: number, p: BurnParams) {
  const key = JSON.stringify([W, H, p.spread, p.direction, p.center, p.seed, p.reverse]);
  if (lastField?.key === key) return lastField;
  const { T, G } = burnField(W, H, p);
  /* 餘燼與焦痕的斑點（細的雜訊） */
  const u = H / 360;
  const speck = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      speck[y * W + x] = hashUnit(
        p.seed,
        Math.floor(x / (1.6 * u)),
        Math.floor(y / (1.6 * u)) + 7919,
      );
  lastField = { key, T, G, speck };
  return lastField;
}

interface Particle {
  x: number;
  y: number;
  t: number;
  spark: boolean;
  size: number;
  rise: number;
  drift: number;
  phase: number;
  life: number;
  spin: number;
}

export class BurnScene {
  readonly width: number;
  readonly height: number;
  private readonly p: BurnParams;
  private readonly T: Float32Array;
  private readonly G: Float32Array;
  private readonly layer: FxLayer;
  private readonly unit: number;
  /** 前緣的位置換算：f＝−mS ＋ 進度 ×（1 ＋ mS ＋ mE），讓 0 時什麼都沒有、1 時全部燒過 */
  private readonly mS: number;
  private readonly mE: number;
  private readonly wS: number;
  private readonly wL: number;
  private readonly wE: number;
  private readonly gMin: number;
  private readonly speck: Float32Array;
  private readonly particles: Particle[];
  private readonly image: PixelSource | null;

  constructor(W: number, H: number, p: BurnParams, image: PixelSource | null) {
    this.width = W;
    this.height = H;
    this.p = p;
    this.image = image && image.width === W && image.height === H ? image : null;
    const { T, G, speck } = cachedField(W, H, p);
    this.T = T;
    this.G = G;
    this.layer = new FxLayer(W, H);
    this.unit = H / 360;
    const u = this.unit;
    this.wS = (4 + (Math.max(1, Math.min(255, p.softness)) / 255) * 46) * u;
    this.wL = 1.6 * u;
    this.wE = 16 * u;
    /* 斜率的高百分位（前緣前後的帶寬換回 T 的單位） */
    const sample: number[] = [];
    for (let i = 0; i < G.length; i += 97) sample.push(G[i]);
    sample.sort((a, b) => a - b);
    const gHi = sample[Math.floor(sample.length * 0.98)] ?? 1 / Math.max(W, H);
    this.gMin = (sample[Math.floor(sample.length * 0.02)] ?? 0) * 0.5 + 1e-7;
    this.mS = (this.wS + 3 * this.wL) * gHi;
    this.mE = (this.wE + 3 * this.wL) * gHi;
    this.speck = speck;
    /* 火星與灰：位置隨機，燒到那裡時冒出來 */
    const count = Math.round((Math.max(0, Math.min(100, p.sparks)) / 50) * 150);
    this.particles = [];
    for (let i = 0; i < count; i++) {
      const r = (k: number) => hashUnit(p.seed + 31, i, k);
      const x = r(1) * W;
      const y = r(2) * H;
      const spark = r(3) < 0.68;
      this.particles.push({
        x,
        y,
        t: T[Math.min(H - 1, Math.floor(y)) * W + Math.min(W - 1, Math.floor(x))],
        spark,
        size: (spark ? 1.2 + 1.5 * r(4) : 2 + 2.6 * r(4)) * u,
        rise: (spark ? 240 + 220 * r(5) : 110 + 100 * r(5)) * u,
        drift: (r(6) - 0.5) * 30 * u,
        phase: r(7) * Math.PI * 2,
        life: spark ? 0.45 + 0.7 * r(8) : 0.8 + 0.9 * r(8),
        spin: (r(9) - 0.5) * 8,
      });
    }
  }

  /** 進度 → 前緣在 T 上的位置 */
  private front(level: number): number {
    if (level === Infinity) return Infinity;
    if (level === -Infinity) return -Infinity;
    return -this.mS + level * (1 + this.mS + this.mE);
  }

  paint(frame: BurnFrame, out: Uint8ClampedArray): void {
    const { color } = frame;
    const L = this.layer;
    L.clear();
    const W = this.width;
    const H = this.height;
    const N = W * H;
    const img = this.image?.data ?? null;
    /* 兩端：什麼都沒有（蓋上的第一格、揭開的最後一格）／整片（蓋上的最後一格、揭開的第一格） */
    if (frame.lead <= 0 || frame.trail >= 1) {
      L.toRgba(out, color);
      return;
    }
    if (frame.lead >= 1 && frame.trail <= 0) {
      for (let i = 0; i < N; i++) {
        L.r[i] = img ? img[i * 4] : color[0];
        L.g[i] = img ? img[i * 4 + 1] : color[1];
        L.b[i] = img ? img[i * 4 + 2] : color[2];
        L.a[i] = img ? img[i * 4 + 3] / 255 : 1;
      }
      L.toRgba(out, color);
      return;
    }
    const fa = this.front(frame.lead);
    const fb = this.front(frame.trail);
    const glow = this.p.glow;
    const { wS, wL, wE, gMin } = this;
    const T = this.T;
    const G = this.G;
    const sp = this.speck;
    const [cr, cg, cb] = color;
    const { r: LR, g: LG, b: LB, a: LA } = L;
    for (let i = 0; i < N; i++) {
      const t = T[i];
      const gi = G[i] > gMin ? G[i] : gMin;
      const dA = (fa - t) / gi;
      const dB = (fb - t) / gi;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      if (dA < 0) {
        /* 前緣還沒到：原本的畫面（透明），前面一段烤焦 */
        if (dA > -wS) {
          const k = 1 + dA / wS;
          const s = k * k * (0.7 + 0.45 * sp[i]);
          a = s > 0.92 ? 0.92 : s;
          r = CHAR[0] * (1 - 0.4 * k);
          g = CHAR[1] * (1 - 0.4 * k);
          b = CHAR[2] * (1 - 0.4 * k);
        }
      } else if (dB < 0) {
        /* 燒過、還沒被第二條前緣燒掉：顏色（或圖） */
        if (img) {
          r = img[i * 4];
          g = img[i * 4 + 1];
          b = img[i * 4 + 2];
          a = img[i * 4 + 3] / 255;
        } else {
          r = cr;
          g = cg;
          b = cb;
          a = 1;
        }
        /* 第二條前緣前面：紙烤焦變暗 */
        if (dB > -wS) {
          const k = 1 + dB / wS;
          const s = k * k * (0.75 + 0.35 * sp[i]);
          const m = s > 1 ? 1 : s;
          r += (CHAR[0] * 0.5 - r) * m;
          g += (CHAR[1] * 0.5 - g) * m;
          b += (CHAR[2] * 0.5 - b) * m;
        }
        /* 第一條前緣後面：還在悶燒的一段（暗紅），越靠近火線越亮，帶著零星的亮點 */
        if (glow && dA < wE) {
          const k = (1 - dA / wE) ** 2;
          const q = k * (0.45 + (sp[i] > 0.5 ? ((sp[i] - 0.5) / 0.5) * 0.55 : 0));
          const ec = k > 0.6 ? glow : EMBER;
          r += (ec[0] - r) * q;
          g += (ec[1] - g) * q;
          b += (ec[2] - b) * q;
        }
      }
      /* 火線：兩條前緣上各一條 */
      if (glow) {
        const d = Math.abs(dA) < Math.abs(dB) ? dA : dB;
        if (d > -8 * wL && d < 8 * wL) {
          /* 外圈：發光的顏色往外暈開；中心：白熱 */
          const outer = Math.exp(-((d / (3 * wL)) ** 2)) * 0.9;
          const core = Math.exp(-((d / wL) ** 2));
          r += (glow[0] - r) * outer;
          g += (glow[1] - g) * outer;
          b += (glow[2] - b) * outer;
          const h = core * 0.92;
          r += (HOT[0] - r) * h;
          g += (HOT[1] - g) * h;
          b += (HOT[2] - b) * h;
          const halo = outer > core ? outer : core;
          a = a > halo ? a : halo;
        }
      }
      if (a > 0) {
        LR[i] = r;
        LG[i] = g;
        LB[i] = b;
        LA[i] = a;
      }
    }
    this.paintParticles(frame);
    L.toRgba(out, color);
  }

  /** 火星與灰：前緣經過時冒出來，往上飄、左右搖、慢慢消失 */
  private paintParticles(frame: BurnFrame): void {
    if (!this.particles.length) return;
    const L = this.layer;
    const glow = this.p.glow;
    const scale = 1 + this.mS + this.mE;
    const fronts = [frame.lead, frame.trail].filter((v) => Number.isFinite(v) && v > 0);
    for (const level of fronts) {
      const f = this.front(level);
      for (const q of this.particles) {
        if (q.spark && !glow) continue;
        /* 前緣經過這裡之後過了多久（秒） */
        const age = ((f - q.t) / scale) * this.p.duration;
        if (age <= 0 || age >= q.life) continue;
        const k = age / q.life;
        const x = q.x + Math.sin(q.phase + age * 5) * q.drift * k + q.drift * age;
        /* 一開始衝得快，慢慢變慢 */
        const y = q.y - q.rise * age * (1 - 0.45 * k);
        const fade = 1 - k;
        if (q.spark) {
          const flick = 0.65 + 0.35 * Math.sin(q.phase * 3 + age * 31);
          const c: Rgb = [
            HOT[0] + ((glow as Rgb)[0] - HOT[0]) * k,
            HOT[1] + ((glow as Rgb)[1] - HOT[1]) * k,
            HOT[2] + ((glow as Rgb)[2] - HOT[2]) * k,
          ];
          L.dot(x, y, q.size * 2.4, c, 0.4 * fade * flick, 1);
          L.dot(x, y, q.size, c, fade * flick, 0.6);
        } else {
          const a = q.phase + age * q.spin;
          const s = q.size;
          const ca = Math.cos(a) * s;
          const sa = Math.sin(a) * s;
          const flat = 0.45 + 0.35 * Math.abs(Math.sin(age * 4 + q.phase));
          L.fillPolygon(
            [
              x - ca,
              y - sa,
              x - sa * flat,
              y + ca * flat,
              x + ca,
              y + sa,
              x + sa * flat * 0.6,
              y - ca * flat * 0.6,
            ],
            ASH,
            0.85 * fade,
          );
        }
      }
    }
  }
}
