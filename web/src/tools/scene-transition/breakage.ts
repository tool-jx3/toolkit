/**
 * 玻璃與牆的碎裂（2026-12-05，參考くま。「演出APNGメーカー」的「ガラスが割れる」「ガラスが砕ける」「壁にひびが入る」「壁が壊れる」
 * 的行為：裂開的段數與先後、震動、碎片的去向、煙；程式、裂痕與碎片的形狀本站自己做，見 cracks.ts）。
 *
 * 進度（速度曲線換算後、乘上推進比例）0～1 上的時間表（反向順序把先後顛倒）：
 * - 玻璃裂開（glassCrack）：0.04、0.16、0.28 三段由外往內「砰」地裂開（閃一下、震動），細碎屑往下掉；最後停在裂開的樣子。
 * - 玻璃粉碎（glass）：「從裂開的樣子」第一格就裂好了、停到 0.3，碎片由撞擊點往外依序脫落（0.3～0.62）；
 *   「先裂開再碎掉」先照上面三段裂開，0.42～0.68 脫落。碎片往外、往前飛、往下掉、淡出（0.3 內）。
 *   蓋上＝碎掉的是畫面前的玻璃（透明，或使用者選的圖），後面是顏色；揭開＝碎掉的是一片顏色（或圖），後面是畫面。
 * - 牆面龜裂（wallCrack）：一整片顏色；「一擊」0.04 時裂痕一次出現、一道光沿著裂痕往外跑、震動、小碎塊往下掉；
 *   「慢慢裂開」裂痕從撞擊點往外長（0～0.8）。裂痕是牆上的縫（透明）。最後停在裂開的牆。
 * - 牆面崩塌（wallBreak）：先照「一擊」「慢慢裂開」裂開（或不先裂開），再從撞擊點往外一塊塊崩落：
 *   碎塊往前（往畫面外）飛、變大、帶著殘影，牆的位置露出畫面；煙積在畫面下方，最後散掉（1 時完全透明）。
 */
import { hashUnit } from '@/core/timeline';
import { type FracturePattern, glassPattern, type Piece, wallPattern } from './cracks';
import { affineAbout, FxLayer, type PixelSource, type Rgb } from './fxlayer';
import { blurCoverage } from './raster';

export type BreakShape = 'glassCrack' | 'glass' | 'wallCrack' | 'wallBreak';

export interface BreakParams {
  /** glass：'cracked'｜'shatter'；wallCrack：'bang'｜'run'；wallBreak：'bang'｜'run'｜'none' */
  option: string;
  center: readonly [number, number];
  /** 玻璃：放射的裂痕條數；牆：碎塊數 */
  count: number;
  /** 0～100：震動 */
  shake: number;
  seed: number;
  reverse: boolean;
  /** 邊緣柔和度 1～255：裂痕的光暈（玻璃）、縫的邊緣（牆） */
  softness: number;
  /** 揭開（玻璃：碎掉的是一片顏色）；其他是蓋上 */
  reveal: boolean;
  /** 裂痕的顏色（玻璃） */
  line: Rgb;
  /** 光（牆的一擊、玻璃裂痕的光暈）；null＝不發光 */
  glow: Rgb | null;
}

export interface BreakFrame {
  level: number;
  color: Rgb;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** 時間表（進度） */
export const BREAK_TIMING = {
  /** 玻璃三段裂開的時間（由外往內） */
  glassBangs: [0.04, 0.16, 0.28],
  /** 玻璃粉碎：碎片開始脫落的範圍（從裂開的樣子／先裂開再碎掉）、每片飛多久 */
  glassRelease: [0.3, 0.62],
  glassReleaseAfterCrack: [0.42, 0.68],
  glassFly: 0.3,
  /** 牆：一擊的時間、慢慢裂開的範圍（龜裂、崩塌前） */
  wallBang: 0.04,
  wallRunCrack: [0, 0.8],
  wallRunBreak: [0, 0.28],
  /** 牆面崩塌：脫落的範圍（不先裂開／先裂開）、每塊飛多久 */
  wallRelease: [0.1, 0.45],
  wallReleaseAfterCrack: [0.3, 0.58],
  wallFly: 0.4,
} as const;

/** 震動：每一次「砰」之後快速衰減的抖動（整數 px） */
function shakeAt(
  level: number,
  bangs: readonly number[],
  amp: number,
  seed: number,
): [number, number] {
  let dx = 0;
  let dy = 0;
  for (let k = 0; k < bangs.length; k++) {
    const t = level - bangs[k];
    if (t < 0 || t > 0.25) continue;
    const d = Math.exp(-t / 0.05);
    dx += amp * d * Math.sin(t * 157 + hashUnit(seed, k, 1) * 6.28);
    dy += amp * d * Math.cos(t * 131 + hashUnit(seed, k, 2) * 6.28);
  }
  return [Math.round(dx), Math.round(dy)];
}

/** 每個像素屬於哪一片（-1：沒有） */
function pieceIndexMap(pat: FracturePattern, layer: FxLayer): Int16Array {
  const W = pat.width;
  const map = new Int16Array(W * pat.height).fill(-1);
  const buf = new Float64Array(256);
  pat.pieces.forEach((p, idx) => {
    const n = p.pts.length >> 1;
    const pts = n * 2 <= buf.length ? buf : new Float64Array(n * 2);
    pts.set(p.pts);
    layer.raster.fill(pts, n, (y, x0, x1, row) => {
      const o = y * W;
      for (let x = x0; x < x1; x++) if (row[x] >= 0.5 && map[o + x] < 0) map[o + x] = idx;
    });
  });
  return map;
}

/** 把裂痕畫成覆蓋率（0～1）；from/to：只畫出現順序在這個範圍的段 */
function crackCoverage(
  pat: FracturePattern,
  layer: FxLayer,
  pick: (order: number) => boolean,
  out: Float32Array,
): void {
  const W = pat.width;
  const q = new Float64Array(8);
  const sink = (y: number, x0: number, x1: number, row: Float32Array) => {
    const o = y * W;
    for (let x = x0; x < x1; x++) {
      const a = row[x] > 1 ? 1 : row[x];
      if (a > 0) out[o + x] = out[o + x] + a * (1 - out[o + x]);
    }
  };
  for (const s of pat.segments) {
    if (!pick(s.order)) continue;
    quad(q, s.x0, s.y0, s.x1, s.y1, s.width);
    layer.raster.fill(q, 4, sink);
  }
  for (const g of pat.glints) {
    if (!pick(g.order)) continue;
    const a = g.alpha;
    layer.raster.fill(Float64Array.from(g.pts), g.pts.length >> 1, (y, x0, x1, row) => {
      const o = y * W;
      for (let x = x0; x < x1; x++) {
        const c = (row[x] > 1 ? 1 : row[x]) * a;
        if (c > 0) out[o + x] = out[o + x] + c * (1 - out[o + x]);
      }
    });
  }
}

function quad(q: Float64Array, x0: number, y0: number, x1: number, y1: number, width: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const hw = Math.max(0.35, width / 2);
  const nx = (-dy / len) * hw;
  const ny = (dx / len) * hw;
  /* 兩端各延長半個寬，接頭不留縫 */
  const ex = (dx / len) * hw;
  const ey = (dy / len) * hw;
  q[0] = x0 - ex + nx;
  q[1] = y0 - ey + ny;
  q[2] = x1 + ex + nx;
  q[3] = y1 + ey + ny;
  q[4] = x1 + ex - nx;
  q[5] = y1 + ey - ny;
  q[6] = x0 - ex - nx;
  q[7] = y0 - ey - ny;
}

/** 覆蓋率加上光暈：max(原本, k × 模糊後) */
function withHalo(cov: Float32Array, W: number, H: number, radius: number, k: number): void {
  if (radius < 1 || k <= 0) return;
  const blur = cov.slice();
  blurCoverage(blur, W, H, radius);
  for (let i = 0; i < cov.length; i++) {
    const h = blur[i] * k;
    if (h > cov[i]) cov[i] = h > 1 ? 1 : h;
  }
}

/** 只記有覆蓋的像素：位置（x、y）與覆蓋率 */
interface Sparse {
  xs: Int32Array;
  ys: Int32Array;
  cov: Float32Array;
}

function sparseOf(dense: Float32Array, W: number): Sparse {
  let n = 0;
  for (let i = 0; i < dense.length; i++) if (dense[i] > 0.01) n++;
  const xs = new Int32Array(n);
  const ys = new Int32Array(n);
  const cov = new Float32Array(n);
  for (let i = 0, k = 0; i < dense.length; i++)
    if (dense[i] > 0.01) {
      xs[k] = i % W;
      ys[k] = (i - (i % W)) / W;
      cov[k++] = dense[i];
    }
  return { xs, ys, cov };
}

interface Flying {
  piece: Piece;
  release: number;
}

export class BreakScene {
  readonly width: number;
  readonly height: number;
  private readonly shape: BreakShape;
  private readonly p: BreakParams;
  private readonly pat: FracturePattern;
  private readonly layer: FxLayer;
  private readonly unit: number;
  private readonly image: PixelSource | null;
  /** 玻璃：三段的裂痕（只記有覆蓋的像素）；牆：整面的裂痕覆蓋率 */
  private stages: Sparse[] = [];
  private wallMap: Float32Array | null = null;
  private pieceMap: Int16Array | null = null;
  private releases: Float32Array = new Float32Array(0);
  /** 最後一片脫落的時間（沒有分到碎片的像素在這時候一起消失） */
  private lastRelease = 1;
  private flying: Flying[] = [];
  private smokeMap: Float32Array | null = null;
  private smokeW = 0;
  private smokeH = 0;

  constructor(shape: BreakShape, W: number, H: number, p: BreakParams, image: PixelSource | null) {
    this.shape = shape;
    this.width = W;
    this.height = H;
    this.p = p;
    this.unit = H / 360;
    this.image = image && image.width === W && image.height === H ? image : null;
    this.layer = new FxLayer(W, H);
    const glassy = shape === 'glassCrack' || shape === 'glass';
    this.pat = glassy
      ? glassPattern(W, H, {
          center: p.center,
          rays: p.count,
          seed: p.seed,
          unit: this.unit,
          reverse: p.reverse,
        })
      : wallPattern(W, H, { center: p.center, cells: p.count, seed: p.seed, unit: this.unit });
    if (glassy) {
      const halo = (0.004 + (Math.max(1, Math.min(255, p.softness)) / 255) * 0.04) * H;
      for (const st of [0, 0.5, 1]) {
        const cov = new Float32Array(W * H);
        crackCoverage(this.pat, this.layer, (o) => o === st, cov);
        withHalo(cov, W, H, halo, 0.55);
        this.stages.push(sparseOf(cov, W));
      }
    } else {
      const cov = new Float32Array(W * H);
      crackCoverage(this.pat, this.layer, () => true, cov);
      const soft = (Math.max(1, Math.min(255, p.softness)) / 255) * 0.012 * H;
      if (soft >= 1) blurCoverage(cov, W, H, soft);
      this.wallMap = cov;
    }
    if (shape === 'glass' || shape === 'wallBreak') this.prepareRelease();
    if (shape === 'wallBreak') this.prepareSmoke();
  }

  /* ---------- 脫落的先後 ---------- */

  private releaseRange(): readonly [number, number] {
    if (this.shape === 'glass')
      return this.p.option === 'shatter'
        ? BREAK_TIMING.glassReleaseAfterCrack
        : BREAK_TIMING.glassRelease;
    return this.p.option === 'none' ? BREAK_TIMING.wallRelease : BREAK_TIMING.wallReleaseAfterCrack;
  }

  private prepareRelease(): void {
    const [r0, r1] = this.releaseRange();
    const span = r1 - r0;
    const ps = this.pat.pieces;
    let maxDist = 0;
    for (const q of ps) maxDist = Math.max(maxDist, Math.min(1, q.dist));
    this.releases = new Float32Array(ps.length);
    this.flying = ps.map((piece, i) => {
      const d = Math.min(1, piece.dist) / (maxDist || 1);
      const o = this.p.reverse ? 1 - d : d;
      const release = r0 + (o * 0.88 + piece.rand[0] * 0.12) * span;
      this.releases[i] = release;
      return { piece, release };
    });
    this.lastRelease = this.releases.reduce((a, b) => Math.max(a, b), r0);
    this.pieceMap = pieceIndexMap(this.pat, this.layer);
  }

  /** 牆面崩塌的煙：畫面下方的雲狀濃度（小格子，畫的時候放大） */
  private prepareSmoke(): void {
    const sw = 96;
    const sh = Math.max(2, Math.round((sw * this.height) / this.width));
    const m = new Float32Array(sw * sh);
    const seed = this.p.seed;
    for (let y = 0; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        const v = y / sh;
        const floor = smooth((v - 0.42) / 0.38);
        let n = 0;
        let amp = 1;
        let f = 1 / 18;
        let norm = 0;
        for (let o = 0; o < 4; o++) {
          const gx = x * f + o * 13.1;
          const gy = y * f * 1.4 + o * 7.7;
          const ix = Math.floor(gx);
          const iy = Math.floor(gy);
          const tx = smooth(gx - ix);
          const ty = smooth(gy - iy);
          const h = (a: number, b: number) => hashUnit(seed + o * 101, a, b);
          const top = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * tx;
          const bot = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * tx;
          n += amp * (top + (bot - top) * ty);
          norm += amp;
          amp *= 0.5;
          f *= 2;
        }
        m[y * sw + x] = floor * clamp01((n / norm - 0.3) * 2.2);
      }
    this.smokeMap = m;
    this.smokeW = sw;
    this.smokeH = sh;
  }

  /* ---------- 一格 ---------- */

  paint(frame: BreakFrame, out: Uint8ClampedArray): void {
    const L = this.layer;
    L.clear();
    switch (this.shape) {
      case 'glassCrack':
        this.paintGlassCrack(frame);
        break;
      case 'glass':
        this.paintGlass(frame);
        break;
      case 'wallCrack':
        this.paintWallCrack(frame);
        break;
      default:
        this.paintWallBreak(frame);
    }
    L.toRgba(out, frame.color);
  }

  private shakeAmp(): number {
    return (Math.max(0, Math.min(100, this.p.shake)) / 50) * 0.011 * this.height;
  }

  /** 玻璃的裂痕（已經裂開的段）疊上去；gone：這個像素的碎片已經脫落（不畫） */
  private drawGlassCracks(
    level: number,
    all: boolean,
    off: [number, number],
    gone: ((i: number) => boolean) | null,
    line: Rgb,
  ): void {
    const L = this.layer;
    const W = this.width;
    const H = this.height;
    const bangs = BREAK_TIMING.glassBangs;
    const glow = this.p.glow;
    const [ox, oy] = off;
    for (let s = 0; s < 3; s++) {
      const at = bangs[s];
      if (!all && level < at) continue;
      /* 剛裂開時閃一下：亮度加倍 */
      /* 0.2 以後不再閃（之後的影格完全相同，可以合併、檔案小） */
      const flash = all || level - at > 0.2 ? 0 : Math.exp(-(level - at) / 0.05) * 0.8;
      const { xs, ys, cov } = this.stages[s];
      for (let k = 0; k < cov.length; k++) {
        const x = xs[k] + ox;
        const y = ys[k] + oy;
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const i = y * W + x;
        if (gone?.(i)) continue;
        const c = cov[k];
        const a = c * (1 + flash) > 1 ? 1 : c * (1 + flash);
        if (glow && c < 0.6) {
          const col = mix(line, glow, 1 - c / 0.6);
          L.blend(i, col[0], col[1], col[2], a);
        } else L.blend(i, line[0], line[1], line[2], a);
      }
    }
  }

  /** 細碎屑：每一段裂開時從那一段的裂痕上掉下來 */
  private drawCrumbs(level: number, bangs: readonly number[], color: Rgb, perBang: number): void {
    const segs = this.pat.segments;
    if (!segs.length) return;
    const H = this.height;
    const u = this.unit;
    for (let k = 0; k < bangs.length; k++) {
      const age = level - bangs[k];
      if (age <= 0) continue;
      for (let j = 0; j < perBang; j++) {
        const r = (n: number) => hashUnit(this.p.seed + 77, k * 1000 + j, n);
        const s = segs[Math.floor(r(1) * segs.length)];
        const t = r(2);
        /* 碎屑很快掉出去（散在畫面各處的小變化會讓每一格都要整張重存，掉完就不再變） */
        const life = 0.14 + 0.16 * r(3);
        const a = age - r(4) * 0.04;
        if (a <= 0 || a >= life) continue;
        const x = s.x0 + (s.x1 - s.x0) * t + (r(5) - 0.5) * 40 * u * a;
        const y = s.y0 + (s.y1 - s.y0) * t + 5 * H * a * a;
        const sz = (0.8 + 1.8 * r(6)) * u;
        const rot = r(7) * 6.28 + a * 12;
        const c = Math.cos(rot) * sz;
        const sn = Math.sin(rot) * sz;
        this.layer.fillPolygon(
          [x + c, y + sn, x - sn * 0.6, y + c * 0.6, x - c * 0.8, y - sn * 0.8],
          color,
          0.9 * (1 - a / life),
        );
      }
    }
  }

  /** 玻璃裂開：沒有一片顏色，「顏色」就是裂痕的顏色（雙色閃換照常換） */
  private paintGlassCrack({ level, color }: BreakFrame): void {
    if (level <= 0) return;
    const bangs = BREAK_TIMING.glassBangs;
    const off = shakeAt(level, bangs, this.shakeAmp(), this.p.seed);
    this.drawGlassCracks(level, false, off, null, color);
    this.drawCrumbs(level, bangs, color, 26);
  }

  /** 第 i 片從開始脫落經過了多少（0～1；≤ 0：還在，≥ 1：飛完了） */
  private age(i: number, level: number, fly: number): number {
    return (level - this.releases[i]) / fly;
  }

  private paintGlass({ level, color }: BreakFrame): void {
    const L = this.layer;
    const W = this.width;
    const H = this.height;
    const N = W * H;
    const reveal = this.p.reveal;
    const img = this.image?.data ?? null;
    if (level >= 1) {
      /* 蓋上：整片顏色；揭開：全部透明 */
      if (!reveal) for (let i = 0; i < N; i++) L.blend(i, color[0], color[1], color[2], 1);
      return;
    }
    const cracked = this.p.option !== 'shatter';
    const bangs = BREAK_TIMING.glassBangs;
    const fly = BREAK_TIMING.glassFly;
    const map = this.pieceMap as Int16Array;
    const rel = this.releases;
    const last = this.lastRelease;
    const gone = (i: number) => {
      const k = map[i];
      return k >= 0 ? level >= rel[k] : level >= last;
    };
    const { r: LR, g: LG, b: LB, a: LA } = L;
    for (let i = 0; i < N; i++) {
      const k = map[i];
      const g = level >= (k >= 0 ? rel[k] : last);
      /* 揭開：還在的地方是顏色（或圖）；蓋上：脫落的地方是顏色、還在的玻璃是圖（沒有圖時透明） */
      const usePic = img && !g;
      const fill = reveal ? !g : g || usePic;
      if (!fill) continue;
      if (usePic && img) {
        LR[i] = img[i * 4];
        LG[i] = img[i * 4 + 1];
        LB[i] = img[i * 4 + 2];
        LA[i] = img[i * 4 + 3] / 255;
      } else {
        LR[i] = color[0];
        LG[i] = color[1];
        LB[i] = color[2];
        LA[i] = 1;
      }
    }
    const off = cracked
      ? ([0, 0] as [number, number])
      : shakeAt(level, bangs, this.shakeAmp(), this.p.seed);
    if (cracked || level >= bangs[0]) this.drawGlassCracks(level, cracked, off, gone, this.p.line);
    if (!cracked) this.drawCrumbs(level, bangs, this.p.line, 14);
    /* 飛出去的碎片 */
    const line = this.p.line;
    const u = this.unit;
    for (let i = 0; i < this.flying.length; i++) {
      const a = this.age(i, level, fly);
      if (a <= 0 || a >= 1) continue;
      const { piece } = this.flying[i];
      const m = this.glassMotion(piece, a);
      const alpha = 1 - smooth((a - 0.45) / 0.55);
      if (reveal) {
        const shade = mix(color, line, 0.05 + 0.16 * piece.rand[4]);
        if (img)
          L.fillPolygonImage(piece.pts, m, this.image as PixelSource, alpha, {
            color: line,
            amount: 0.05 + 0.12 * piece.rand[4],
          });
        else L.fillPolygon(piece.pts, shade, alpha, m);
      } else if (img) {
        L.fillPolygonImage(piece.pts, m, this.image as PixelSource, alpha, {
          color: line,
          amount: 0.06 + 0.1 * piece.rand[4],
        });
      } else {
        L.fillPolygon(piece.pts, line, alpha * (0.06 + 0.16 * piece.rand[4]), m);
      }
      this.strokePiece(piece, m, line, alpha * 0.6, 1.1 * u, 3);
    }
    /* 細細的閃光：碎片脫落時留下的亮點 */
    for (let i = 0; i < this.flying.length; i++) {
      const a = this.age(i, level, fly);
      if (a <= 0 || a >= 0.9) continue;
      const { piece } = this.flying[i];
      for (let j = 0; j < 2; j++) {
        const r = (n: number) => hashUnit(this.p.seed + 5, i * 4 + j, n);
        const x = piece.cx + (r(1) - 0.5) * 30 * u + (r(2) - 0.5) * 60 * u * a;
        const y = piece.cy + (r(3) - 0.5) * 20 * u + 0.25 * H * a * a;
        const tw = 0.5 + 0.5 * Math.sin(r(4) * 6.28 + a * 40);
        L.dot(x, y, (0.9 + 1.2 * r(5)) * u, line, (1 - a / 0.9) * tw, 0.8);
      }
    }
  }

  /** 玻璃碎片：往外、往前（變大）、往下掉、轉一點 */
  private glassMotion(q: Piece, a: number) {
    const { px, py, reach } = this.pat;
    const dx = q.cx - px;
    const dy = q.cy - py;
    const d = Math.hypot(dx, dy);
    const ang = d > 1e-6 ? Math.atan2(dy, dx) : q.rand[1] * 6.28;
    const out = reach * (0.18 + 0.4 * q.rand[1]) * a;
    const fall = this.height * (0.4 + 0.5 * q.rand[2]) * a * a;
    const scale = 1 + (0.3 + 0.7 * q.rand[3]) * a;
    const rot = (q.rand[5] - 0.5) * 3 * a;
    return affineAbout(q.cx, q.cy, scale, rot, Math.cos(ang) * out, Math.sin(ang) * out + fall);
  }

  /** 碎片的邊（only：只畫第幾條邊之前的，省時間） */
  private strokePiece(
    q: Piece,
    m: ReturnType<typeof affineAbout>,
    color: Rgb,
    alpha: number,
    width: number,
    only = Infinity,
  ) {
    const n = q.pts.length >> 1;
    for (let k = 0; k < n && k < only; k++) {
      const x0 = q.pts[k * 2];
      const y0 = q.pts[k * 2 + 1];
      const x1 = q.pts[((k + 1) % n) * 2];
      const y1 = q.pts[((k + 1) % n) * 2 + 1];
      this.layer.line(
        m.a * x0 + m.c * y0 + m.e,
        m.b * x0 + m.d * y0 + m.f,
        m.a * x1 + m.c * y1 + m.e,
        m.b * x1 + m.d * y1 + m.f,
        width,
        color,
        alpha,
      );
    }
  }

  /* ---------- 牆 ---------- */

  /** 慢慢裂開：從撞擊點往外長到 grow（0～1.05）的縫（覆蓋率） */
  private grownCracks(grow: number): Float32Array {
    const W = this.width;
    const cov = new Float32Array(W * this.height);
    const q = new Float64Array(8);
    const sink = (y: number, x0: number, x1: number, row: Float32Array) => {
      const o = y * W;
      for (let x = x0; x < x1; x++) {
        const a = row[x] > 1 ? 1 : row[x];
        if (a > 0) cov[o + x] = cov[o + x] + a * (1 - cov[o + x]);
      }
    };
    const rev = this.p.reverse;
    for (const s of this.pat.segments) {
      const near = rev ? 1 - s.far : s.near;
      const far = rev ? 1 - s.near : s.far;
      if (grow <= near) continue;
      const k = far - near < 1e-6 ? 1 : clamp01((grow - near) / (far - near));
      const [ax, ay, bx, by] = rev ? [s.x1, s.y1, s.x0, s.y0] : [s.x0, s.y0, s.x1, s.y1];
      quad(q, ax, ay, ax + (bx - ax) * k, ay + (by - ay) * k, s.width);
      this.layer.raster.fill(q, 4, sink);
    }
    return cov;
  }

  /** 一擊時沿著裂痕往外跑的光（0～1）：像素 (x, y) */
  private lightAt(x: number, y: number, t: number): number {
    const d0 = Math.hypot(x + 0.5 - this.pat.px, y + 0.5 - this.pat.py) / this.pat.reach;
    const d = this.p.reverse ? 1 - d0 : d0;
    const k = Math.exp(-(((d - t / 0.3) / 0.12) ** 2));
    return k * (1 - smooth((t - 0.25) / 0.17));
  }

  /**
   * 牆（還在的部分）：顏色，縫是透明的；cracks 照 (ox, oy) 錯開（震動）取；一擊的光經過時縫亮起來。
   * gone：這個像素的碎塊已經脫落（牆面崩塌）。
   */
  private drawWall(
    color: Rgb,
    cracks: Float32Array | null,
    ox: number,
    oy: number,
    level: number,
    gone: Int16Array | null,
  ): void {
    const L = this.layer;
    const W = this.width;
    const H = this.height;
    const glow = this.p.glow;
    const t = level - BREAK_TIMING.wallBang;
    const lit = this.p.option === 'bang' && !!glow && t >= 0 && t <= 0.42;
    const rel = this.releases;
    const last = this.lastRelease;
    const [cr, cg, cb] = color;
    const { r: R, g: G, b: B, a: A } = L;
    for (let y = 0; y < H; y++) {
      const sy = y - oy;
      const rowOk = !!cracks && sy >= 0 && sy < H;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (gone) {
          const k = gone[i];
          if (level >= (k >= 0 ? rel[k] : last)) continue;
        }
        const sx = x - ox;
        const c = rowOk && sx >= 0 && sx < W ? (cracks as Float32Array)[sy * W + sx] : 0;
        R[i] = cr;
        G[i] = cg;
        B[i] = cb;
        if (c <= 0) {
          A[i] = 1;
          continue;
        }
        const light = lit ? this.lightAt(sx, sy, t) : 0;
        if (light > 0.003) {
          const k = Math.min(1, light * 1.4);
          R[i] = cr + ((glow as Rgb)[0] - cr) * k;
          G[i] = cg + ((glow as Rgb)[1] - cg) * k;
          B[i] = cb + ((glow as Rgb)[2] - cb) * k;
          A[i] = 1 - c + c * light;
        } else A[i] = 1 - c;
      }
    }
  }

  /** 小碎塊：從縫上掉下來 */
  private drawChips(level: number, from: number, color: Rgb, count: number, spread = 0.06): void {
    const segs = this.pat.segments;
    if (!segs.length) return;
    const H = this.height;
    const u = this.unit;
    const chip = mix(color, [255, 255, 255], 0.14);
    for (let j = 0; j < count; j++) {
      const r = (n: number) => hashUnit(this.p.seed + 91, j, n);
      const start = from + r(1) * spread;
      const a = level - start;
      const life = 0.14 + 0.16 * r(2);
      if (a <= 0 || a >= life) continue;
      const s = segs[Math.floor(r(3) * segs.length)];
      const t = r(4);
      const x = s.x0 + (s.x1 - s.x0) * t;
      const y = s.y0 + (s.y1 - s.y0) * t + 5 * H * a * a;
      const sz = (1 + 1.6 * r(5)) * u;
      this.layer.dot(x, y, sz, chip, 0.9 * (1 - a / life), 0.4);
    }
  }

  private wallGrowth(level: number, range: readonly number[]): number {
    return clamp01((level - range[0]) / (range[1] - range[0])) * 1.05;
  }

  private paintWallCrack({ level, color }: BreakFrame): void {
    const bang = this.p.option !== 'run';
    if (bang) {
      const [ox, oy] = shakeAt(level, [BREAK_TIMING.wallBang], this.shakeAmp(), this.p.seed);
      this.drawWall(
        color,
        level >= BREAK_TIMING.wallBang ? this.wallMap : null,
        ox,
        oy,
        level,
        null,
      );
    } else {
      const cracks =
        level > 0 ? this.grownCracks(this.wallGrowth(level, BREAK_TIMING.wallRunCrack)) : null;
      this.drawWall(color, cracks, 0, 0, level, null);
    }
    /* 慢慢裂開時邊裂邊掉 */
    this.drawChips(
      level,
      bang ? BREAK_TIMING.wallBang : 0.05,
      color,
      bang ? 50 : 70,
      bang ? 0.06 : 0.6,
    );
  }

  private paintWallBreak({ level, color }: BreakFrame): void {
    if (level >= 1) return;
    const L = this.layer;
    const H = this.height;
    const option = this.p.option;
    const map = this.pieceMap as Int16Array;
    const fly = BREAK_TIMING.wallFly;
    const [r0] = this.releaseRange();
    /* 先裂開（一擊：裂開時震動；慢慢裂開：從撞擊點往外長） */
    let cracks: Float32Array | null = null;
    let [ox, oy] = [0, 0];
    if (option === 'bang' && level >= BREAK_TIMING.wallBang) {
      cracks = this.wallMap;
      if (level < r0)
        [ox, oy] = shakeAt(level, [BREAK_TIMING.wallBang], this.shakeAmp(), this.p.seed);
    } else if (option === 'run' && level > 0)
      cracks = this.grownCracks(this.wallGrowth(level, BREAK_TIMING.wallRunBreak));
    const off = level >= r0 ? shakeAt(level, [r0], this.shakeAmp() * 0.7, this.p.seed + 3) : [0, 0];
    this.drawWall(color, cracks, ox, oy, level, map);
    if (option !== 'none')
      this.drawChips(
        level,
        option === 'bang' ? BREAK_TIMING.wallBang : 0.03,
        color,
        40,
        option === 'bang' ? 0.06 : 0.2,
      );
    /* 飛出去的碎塊（帶殘影） */
    const u = this.unit;
    const edge = mix(color, [255, 255, 255], 0.22);
    for (let i = 0; i < this.flying.length; i++) {
      const a = this.age(i, level, fly);
      if (a <= 0 || a >= 1) continue;
      const { piece } = this.flying[i];
      const alpha = 1 - smooth((a - 0.35) / 0.65);
      const shade = mix(
        color,
        piece.rand[4] < 0.5 ? [0, 0, 0] : [255, 255, 255],
        0.06 + 0.12 * piece.rand[6],
      );
      /* 殘影 */
      if (a > 0.06 && a < 0.5)
        L.fillPolygon(piece.pts, shade, alpha * 0.28, this.wallMotion(piece, a - 0.06, off));
      const m = this.wallMotion(piece, a, off);
      L.fillPolygon(piece.pts, shade, alpha, m);
      /* 受光的一條邊 */
      this.strokePiece(piece, m, edge, alpha * 0.6, 1.2 * u * (1 + 1.5 * a), 1);
    }
    /* 剛開始崩落時中心冒出的粉塵 */
    for (let j = 0; j < 70; j++) {
      const r = (n: number) => hashUnit(this.p.seed + 13, j, n);
      const a = (level - (r0 - 0.03 + r(1) * 0.12)) / 0.3;
      if (a <= 0 || a >= 1) continue;
      const ang = r(2) * 6.28;
      const dist = this.pat.reach * (0.02 + 0.3 * r(3)) * Math.sqrt(a);
      L.dot(
        this.pat.px + Math.cos(ang) * dist,
        this.pat.py + Math.sin(ang) * dist + 0.1 * H * a * a,
        (0.8 + 1.4 * r(4)) * u,
        edge,
        0.8 * (1 - a),
        0.6,
      );
    }
    this.drawSmoke(level, r0);
  }

  /** 牆的碎塊：往外、往前（變大很多）、轉、往下掉一點；off：崩落時的震動 */
  private wallMotion(q: Piece, a: number, off: readonly number[]) {
    const { px, py, reach } = this.pat;
    const dx = q.cx - px;
    const dy = q.cy - py;
    const d = Math.hypot(dx, dy);
    const ang = d > 1e-6 ? Math.atan2(dy, dx) : q.rand[1] * 6.28;
    const out = reach * (0.25 + 0.55 * q.rand[1]) * a ** 1.3;
    const scale = 1 + (0.5 + 1.1 * q.rand[3]) * a ** 1.5;
    const rot = (q.rand[5] - 0.5) * 2.2 * a;
    const fall = this.height * 0.3 * q.rand[2] * a * a;
    return affineAbout(
      q.cx,
      q.cy,
      scale,
      rot,
      Math.cos(ang) * out + off[0],
      Math.sin(ang) * out + fall + off[1],
    );
  }

  /** 煙：崩落開始後湧起、積在下方、慢慢往上與往旁邊散，1 時消失 */
  private drawSmoke(level: number, r0: number): void {
    const map = this.smokeMap;
    if (!map) return;
    /* 0.9 時散完（最後幾格不再變，可以合併） */
    const env = smooth((level - r0) / 0.22) * (1 - smooth((level - 0.5) / 0.4));
    if (env <= 0) return;
    const L = this.layer;
    const W = this.width;
    const H = this.height;
    const sw = this.smokeW;
    const sh = this.smokeH;
    const drift = (level - r0) * 6;
    const rise = (level - r0) * 4;
    const col: Rgb = [184, 180, 174];
    /* 上面四成沒有煙（濃度圖是 0），略過；煙很柔，每 2 × 2 個像素算一次 */
    const top = Math.max(0, Math.floor(((0.4 * sh - rise) / sh) * H) & ~1);
    for (let y = top; y < H; y += 2) {
      const fy = ((y + 1) / H) * sh + rise;
      const y0 = Math.min(sh - 1, Math.max(0, Math.floor(fy)));
      const y1 = Math.min(sh - 1, y0 + 1);
      const ty = fy - Math.floor(fy);
      for (let x = 0; x < W; x += 2) {
        const fx = ((x + 1) / W) * sw + drift;
        const xi = Math.floor(fx);
        const x0 = ((xi % sw) + sw) % sw;
        const x1 = (x0 + 1) % sw;
        const tx = fx - xi;
        const t0 = map[y0 * sw + x0] + (map[y0 * sw + x1] - map[y0 * sw + x0]) * tx;
        const b0 = map[y1 * sw + x0] + (map[y1 * sw + x1] - map[y1 * sw + x0]) * tx;
        const v = (t0 + (b0 - t0) * ty) * env * 0.8;
        if (v <= 0.003) continue;
        for (let dy = 0; dy < 2 && y + dy < H; dy++)
          for (let dx = 0; dx < 2 && x + dx < W; dx++)
            L.blend((y + dy) * W + x + dx, col[0], col[1], col[2], v);
      }
    }
  }
}
