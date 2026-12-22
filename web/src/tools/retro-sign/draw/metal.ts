/**
 * 鐵板的老化（琺瑯、側掛的鐵板、霓虹的底板、燈箱的外框共用）：
 * 掉瓷／掉漆從孔、邊緣、角落和被砸過的地方開始，露出黑鐵再生鏽；鏽水往外滲、往下流。
 */
import {
  BAND,
  type Box,
  blurField,
  clamp01,
  edgeDistance,
  mixRgb,
  type PixelRow,
  type Rgb,
  ramp,
  type Sheet,
  type Soft,
  shade,
  softRow,
  type Work,
} from './kit';
import { grain, rand } from './noise';

export interface Spot {
  x: number;
  y: number;
  /** 半徑（單位） */
  r: number;
}

export interface MetalWear {
  box: Box;
  radius: number;
  /** 釘孔、鉚釘：最先生鏽的地方 */
  holes: readonly Spot[];
  seed: number;
  /** 掉瓷／掉漆、生鏽、霧掉褪色、水漬（各 0～1） */
  chip: number;
  rust: number;
  fade: number;
  stain: number;
  /** 琺瑯（掉的邊緣厚、亮）或烤漆（薄、捲起來） */
  coat: 'enamel' | 'paint';
}

const RUST: readonly (readonly [number, Rgb])[] = [
  [0, [38, 25, 20]],
  [0.25, [66, 37, 25]],
  [0.5, [98, 52, 30]],
  [0.75, [132, 74, 40]],
  [1, [172, 108, 62]],
];

/** 鏽的顏色：t 越大越亮、越橘 */
export function rustColor(t: number): Rgb {
  const v = clamp01(t);
  for (let i = 1; i < RUST.length; i++) {
    const [b, cb] = RUST[i];
    if (v <= b) {
      const [a, ca] = RUST[i - 1];
      return mixRgb(ca, cb, (v - a) / (b - a));
    }
  }
  return RUST[RUST.length - 1][1];
}

const LUT = 64;
let rustLut: Float32Array | null = null;
function rustTable(): Float32Array {
  if (!rustLut) {
    rustLut = new Float32Array((LUT + 1) * 3);
    for (let i = 0; i <= LUT; i++) rustLut.set(rustColor(i / LUT), i * 3);
  }
  return rustLut;
}

/** 離得越遠越小（d2、r2 是距離與半徑的平方） */
const near = (d2: number, r2: number): number => 1 / (1 + d2 / r2);

/** 掉瓷的範圍（0～1，和圖層一樣大） */
function* chipMap(s: Sheet, w: MetalWear): Work<Float32Array<ArrayBuffer>> {
  const { box: b, radius, seed, chip } = w;
  const out = new Float32Array(s.w * s.h);
  if (chip <= 0) return out;
  const coarse = grain(seed, 21, { size: 74 });
  const fine = grain(seed, 22, { size: 17 });
  const n1 = new Float32Array(s.w);
  const n2 = new Float32Array(s.w);
  const step = 1 / s.k;
  const corners = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h],
  ].map(([x, y], i) => ({ x, y, dy2: 0, p: 0.35 + 0.85 * rand(seed, 23, i) ** 1.5 }));
  /* 被石頭砸過的地方 */
  const hits = Array.from({ length: 3 + Math.round(chip * 9) }, (_, i) => ({
    x: b.x + b.w * (0.04 + 0.92 * rand(seed, 24, i)),
    y: b.y + b.h * (0.04 + 0.92 * rand(seed, 25, i)),
    r: (6 + 17 * rand(seed, 26, i) ** 2) * (0.7 + chip * 1.1),
    p: 0.55 + 0.45 * rand(seed, 27, i),
    dy2: 0,
  }));
  const holes = w.holes.map((h, i) => ({ ...h, dy2: 0, p: 0.7 + 0.5 * rand(seed, 28, i) }));
  const edgeR = 5 + chip * 22;
  const cornerR = 20 + chip * 74;
  const holeR = 6 + chip * 30;
  const limit = 1.02 - 0.57 * chip ** 0.68;
  for (let row = 0; row < s.h; row++) {
    if (row % BAND === 0) yield;
    const y = (s.py + row + 0.5) * step;
    if (y < b.y - 2 || y > b.y + b.h + 2) continue;
    const x0 = (s.px + 0.5) * step;
    coarse(n1, s.w, x0, y, step);
    fine(n2, s.w, x0, y, step);
    /* 這一列用得到的（太遠的不影響結果） */
    const live = hits.filter((h) => Math.abs(h.y - y) < h.r * 3);
    const close = holes.filter((h) => Math.abs(h.y - y) < holeR * 5);
    for (const list of [corners, live, close]) for (const c of list) c.dy2 = (y - c.y) ** 2;
    for (let i = 0; i < s.w; i++) {
      const x = x0 + i * step;
      const d = edgeDistance(b, radius, x, y);
      if (d < -1) continue;
      let p = 0.62 * near(d * d, edgeR * edgeR);
      for (let j = 0; j < 4; j++) {
        const c = corners[j];
        const dx = x - c.x;
        const q = c.p * near(dx * dx + c.dy2, cornerR * cornerR);
        if (q > p) p = q;
      }
      for (let j = 0; j < close.length; j++) {
        const h = close[j];
        const dx = x - h.x;
        const e = Math.sqrt(dx * dx + h.dy2) - h.r;
        const q = e > 0 ? h.p * near(e * e, holeR * holeR) : h.p;
        if (q > p) p = q;
      }
      for (let j = 0; j < live.length; j++) {
        const h = live[j];
        const dx = x - h.x;
        const q = h.p * near(dx * dx + h.dy2, h.r * h.r);
        if (q > p) p = q;
      }
      const v = p + (n1[i] - 0.5) * (0.42 + chip * 0.36) + (n2[i] - 0.5) * 0.26;
      out[row * s.w + i] = ramp(v, limit, limit + 0.035 + 0.02 * step);
    }
  }
  return out;
}

/** 鏽水：從掉瓷的地方往外滲、往下流（低解析度） */
function bleed(chip: Float32Array, s: Sheet, w: MetalWear): Soft {
  const cell = 5;
  const f = Math.max(1, Math.round(cell * s.k));
  const cw = Math.ceil(s.w / f);
  const ch = Math.ceil(s.h / f);
  const from = new Float32Array(cw * ch);
  for (let y = 0; y < s.h; y++) {
    const to = Math.floor(y / f) * cw;
    for (let x = 0; x < s.w; x++) from[to + Math.floor(x / f)] += chip[y * s.w + x];
  }
  const inv = 1 / (f * f);
  for (let i = 0; i < from.length; i++) from[i] = Math.min(1, from[i] * inv * 1.6);
  const around = blurField(from.slice(), cw, ch, 1 + w.rust * 2.2);
  const lines = grain(w.seed, 31, { size: 26, sy: 14 });
  const n = new Float32Array(cw);
  const flow = new Float32Array(cw);
  const out = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    lines(n, cw, s.px / s.k, s.py / s.k + (y * f) / s.k, f / s.k);
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      /* 每一直條流得不一樣遠 */
      const keep = 0.8 + 0.19 * clamp01(n[x] * 1.5 - 0.25) * (0.6 + 0.4 * w.rust);
      flow[x] = Math.max(flow[x] * keep, from[i] * (0.35 + 0.65 * n[x]));
      out[i] = Math.max(around[i] * 0.9, flow[x] * 0.95);
    }
  }
  return {
    data: blurField(out, cw, ch, 0.8),
    w: cw,
    h: ch,
    x: s.px / s.k,
    y: s.py / s.k,
    cell: f / s.k,
  };
}

/** 把老化畫進圖層（圖層已經畫好全新的板子） */
export function* weatherMetal(s: Sheet, w: MetalWear): Work<void> {
  const { box: b, seed } = w;
  const enamel = w.coat === 'enamel';
  const chip = yield* chipMap(s, w);
  const stainMap = w.rust > 0 ? bleed(chip, s, w) : null;
  const lut = rustTable();
  const rowOf = () => new Float32Array(s.w);
  const soft = rowOf();
  const n1 = rowOf();
  const n2 = rowOf();
  const n3 = rowOf();
  const n4 = rowOf();
  const patches = grain(seed, 41, { size: 34 });
  const grit = grain(seed, 42, { size: 7 });
  const cloud = grain(seed, 43, { size: 260 });
  const drips = grain(seed, 44, { size: 52, sy: 22 });
  const off = Math.max(1, Math.round(1.3 * s.k));
  yield* shade(s, (r: PixelRow) => {
    const { data, n } = r;
    patches(n1, n, r.x, r.y, r.step);
    grit(n2, n, r.x, r.y, r.step);
    cloud(n3, n, r.x, r.y, r.step);
    drips(n4, n, r.x, r.y, r.step);
    if (stainMap) softRow(soft, stainMap, n, r.x, r.y, r.step);
    const down = clamp01((r.y - b.y) / b.h);
    const up = Math.max(0, r.row - off) * s.w;
    const lo = Math.min(s.h - 1, r.row + off) * s.w;
    const here = r.row * s.w;
    for (let i = 0, p = r.at; i < n; i++, p += 4) {
      if (data[p + 3] === 0) continue;
      let R = data[p];
      let G = data[p + 1];
      let B = data[p + 2];
      /* 霧掉、褪色：往灰白走，上半部曬得多 */
      if (w.fade > 0) {
        const f = w.fade * (0.34 + 0.4 * n3[i]) * (1 - 0.35 * down);
        const g = R * 0.3 + G * 0.59 + B * 0.11;
        R += (g * 0.55 + 96 - R) * f * 0.62;
        G += (g * 0.55 + 92 - G) * f * 0.62;
        B += (g * 0.55 + 84 - B) * f * 0.62;
      }
      /* 水漬與灰：直的水痕，越下面越髒 */
      if (w.stain > 0) {
        const t =
          w.stain *
          (0.26 * ramp(n4[i], 0.45, 1) * (0.35 + 0.65 * down) + 0.42 * down * down * (0.3 + n3[i]));
        R += (66 - R) * t;
        G += (56 - G) * t;
        B += (44 - B) * t;
      }
      /* 滲出來的鏽水 */
      if (stainMap) {
        const v = clamp01(soft[i] * (0.75 + 0.6 * (n1[i] - 0.3)) * (0.55 + 0.6 * w.rust));
        const m = v * 0.86;
        R += (R * 0.3 + 62 - R) * m;
        G += (G * 0.22 + 30 - G) * m;
        B += (B * 0.12 + 12 - B) * m;
      }
      const c = chip[here + i];
      const l = Math.max(0, i - off);
      const q = Math.min(s.w - 1, i + off);
      const slope = chip[up + l] - chip[lo + q];
      if (c < 1) {
        /* 掉瓷的邊：琺瑯斷面亮、烤漆捲起來有影子 */
        const rim = Math.max(chip[up + i], chip[lo + i], chip[here + l], chip[here + q]) - c;
        if (rim > 0) {
          const lit = enamel ? 62 : 26;
          R += (rim * (lit + 60 * -slope)) / 1.2;
          G += (rim * (lit + 60 * -slope)) / 1.2;
          B += (rim * (lit * 0.9 + 60 * -slope)) / 1.2;
        }
      }
      if (c > 0) {
        /* 露出來的地方：邊上是黑的底釉，裡面是鏽 */
        const inner = clamp01(
          (chip[here + l] + chip[here + q] + chip[up + i] + chip[lo + i]) / 4 - 0.4,
        );
        const age = clamp01(w.rust * 1.25);
        const t = clamp01(0.16 + 0.5 * n1[i] * (0.5 + 0.7 * age) + (n2[i] - 0.5) * 0.34);
        const j = Math.round(t * LUT) * 3;
        const mix = age * inner * 1.7;
        const m = mix > 1 ? 1 : mix;
        const base = enamel ? 30 : 58;
        let cr = base + (lut[j] - base) * m;
        let cg = base - 1 + (lut[j + 1] - base + 1) * m;
        let cb = base + 1 + (lut[j + 2] - base - 1) * m;
        /* 凹下去的深度：左上暗、右下亮 */
        const e = 1 - slope * -0.55 - (slope > 0 ? slope * 0.1 : 0);
        cr *= e;
        cg *= e;
        cb *= e;
        R += (cr - R) * c;
        G += (cg - G) * c;
        B += (cb - B) * c;
      }
      data[p] = R;
      data[p + 1] = G;
      data[p + 2] = B;
    }
  });
}

/** 釘孔、鉚釘、螺絲頭 */
export function drawBolt(
  s: Sheet,
  at: Spot,
  kind: 'hole' | 'rivet' | 'screw',
  rust: number,
  seed: number,
): void {
  const { ctx } = s;
  const { x, y, r } = at;
  const tone = rustColor(0.35 + 0.35 * rand(seed, 51, Math.round(x)));
  const steel: Rgb = [178, 172, 160];
  const c = mixRgb(steel, tone, clamp01(rust * 1.5));
  const css = (f: number) =>
    `rgb(${c.map((v) => Math.round(clamp01((v * f) / 255) * 255)).join()})`;
  const disc = (cx: number, cy: number, q: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.arc(cx, cy, q, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  if (kind === 'hole') {
    /* 孔的金屬圈，裡面是釘子的頭 */
    disc(x, y, r * 1.5, 'rgba(20,14,10,.55)');
    disc(x, y, r * 1.25, css(0.62));
    disc(x, y, r * 1.02, 'rgb(22,17,14)');
    disc(x + r * 0.05, y + r * 0.05, r * 0.8, css(0.5));
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 0.8);
    g.addColorStop(0, css(1.3));
    g.addColorStop(0.55, css(0.85));
    g.addColorStop(1, css(0.4));
    disc(x, y, r * 0.74, g);
    return;
  }
  disc(x + r * 0.18, y + r * 0.3, r * 1.16, 'rgba(0,0,0,.42)');
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, css(1.45));
  g.addColorStop(0.45, css(1));
  g.addColorStop(1, css(0.45));
  disc(x, y, r, g);
  if (kind === 'screw') {
    const a = rand(seed, 52, Math.round(x + y)) * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(16,12,10,.75)';
    ctx.fillRect(-r * 0.75, -r * 0.13, r * 1.5, r * 0.26);
    ctx.restore();
  }
}
