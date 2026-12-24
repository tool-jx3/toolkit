/**
 * 粒子的路徑（純計算）：每一顆的位置只跟「走到路的幾分之幾」有關，走完就從頭來（頭尾都在畫面外）。
 * 走得慢、一輪走不完整條路的，就讓好幾顆排在同一條路上，一輪各往前一個位置，最後剛好接上，所以不管多慢都沒有接縫。
 */
import { createRandom } from '@/core/timeline/random';
import { isLight, type Weather, type WeatherDoc } from './model';

export interface Track {
  /** 起點（px）與整條路的位移 */
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** 同一條路上有幾顆、一輪走幾條路 */
  copies: number;
  turns: number;
  phase: number;
  /** 0（遠）～1（近） */
  depth: number;
  size: number;
  /** 左右擺：幅度（px）、整條路擺幾次、從哪裡開始 */
  sway: number;
  waves: number;
  swayAt: number;
  /** 整條路轉幾圈 */
  spin: number;
  /** 0～1，配色與形狀用 */
  tone: number;
}
interface Style {
  /** 畫面 1280 × 720、密度 100% 時幾顆 */
  count: number;
  /** 大小（px）的範圍；遠的小、近的大 */
  size: readonly [number, number];
  /** 每秒幾 px */
  speed: readonly [number, number];
  /** 往上飄 */
  rise?: boolean;
  /** 風對它的影響 */
  wind: number;
  sway: number;
  waves: readonly [number, number];
  spin: number;
}
/** 沿著一條路走的（螢火蟲、光塵在原地繞，流星另外算） */
const STYLES: Record<Exclude<Weather, 'fireflies' | 'dust' | 'meteors' | 'fog'>, Style> = {
  rain: {
    count: 260,
    size: [30, 96],
    speed: [900, 1700],
    wind: 1,
    sway: 0,
    waves: [0, 0],
    spin: 0,
  },
  storm: {
    count: 400,
    size: [44, 130],
    speed: [1300, 2300],
    wind: 1.5,
    sway: 0,
    waves: [0, 0],
    spin: 0,
  },
  snow: {
    count: 190,
    size: [2.2, 9.5],
    speed: [38, 120],
    wind: 1,
    sway: 22,
    waves: [1, 4],
    spin: 1,
  },
  petals: {
    count: 64,
    size: [14, 42],
    speed: [60, 130],
    wind: 1.4,
    sway: 58,
    waves: [2, 4],
    spin: 2.4,
  },
  leaves: {
    count: 40,
    size: [22, 62],
    speed: [80, 165],
    wind: 1.3,
    sway: 74,
    waves: [2, 4],
    spin: 2,
  },
  embers: {
    count: 110,
    size: [2, 7],
    speed: [70, 210],
    rise: true,
    wind: 1,
    sway: 30,
    waves: [2, 6],
    spin: 0,
  },
  bubbles: {
    count: 46,
    size: [8, 44],
    speed: [45, 120],
    rise: true,
    wind: 0.5,
    sway: 20,
    waves: [2, 5],
    spin: 0,
  },
  confetti: {
    count: 120,
    size: [11, 25],
    speed: [110, 230],
    wind: 0.9,
    sway: 34,
    waves: [2, 6],
    spin: 3,
  },
};
const lerp = (r: readonly [number, number], t: number) => r[0] + (r[1] - r[0]) * t;

/** 速度與路長 → 一輪走幾條路、同一條路上排幾顆 */
export function pace(
  length: number,
  speed: number,
  seconds: number,
): { copies: number; turns: number } {
  const q = (speed * seconds) / length;
  if (q >= 0.75) return { copies: 1, turns: Math.max(1, Math.round(q)) };
  const copies = Math.min(24, Math.max(2, Math.round(1 / Math.max(0.01, q))));
  return { copies, turns: 1 / copies };
}
/** 一輪的第 t 秒，路上第 j 顆走到哪裡（0～1） */
export function progress(k: Track, j: number, t: number, seconds: number): number {
  const p = k.phase + j / k.copies + (k.turns * t) / seconds;
  return p - Math.floor(p + 1e-9);
}
const scaleOf = (d: WeatherDoc) => Math.sqrt((d.width * d.height) / (1280 * 720));

export function tracks(d: WeatherDoc): Track[] {
  const r = createRandom(`weather-${d.kind}-${d.seed}`);
  const area = (d.width * d.height) / (1280 * 720);
  const px = scaleOf(d) * (d.size / 100);
  const out: Track[] = [];
  const { kind } = d;
  /* 彩光有自己的走法（glints.ts） */
  if (isLight(kind)) return [];
  if (kind === 'fog') {
    /* 橫著飄的霧團 */
    const total = Math.max(3, Math.round(12 * (d.amount / 100)));
    for (let n = 0; n < total; n++) {
      const depth = r.next();
      const size = (170 + 260 * depth) * px;
      const pad = size * 1.7;
      const length = d.width + pad * 2;
      const dir = d.wind < 0 ? -1 : 1;
      const speed = (16 + 30 * depth + Math.abs(d.wind) * 1.6) * scaleOf(d) * (d.speed / 100);
      const p = pace(length, speed, d.seconds);
      out.push({
        x: dir > 0 ? -pad : d.width + pad,
        y: d.height * (0.1 + (0.95 * (n + r.range(0.1, 0.9))) / total),
        dx: length * dir,
        dy: 0,
        ...p,
        phase: r.next(),
        depth,
        size,
        sway: r.range(40, 110) * px,
        waves: r.range(0.7, 2.3),
        swayAt: r.next(),
        spin: 0,
        tone: r.next(),
      });
    }
    return out.sort((a, b) => a.depth - b.depth);
  }
  if (kind === 'fireflies' || kind === 'dust') {
    /* 在原地附近繞圈：dx、dy 是繞的半徑，turns 是一輪繞幾圈，waves 是一輪亮幾次 */
    const total = Math.round((kind === 'dust' ? 110 : 40) * area * (d.amount / 100));
    for (let n = 0; n < total; n++) {
      const depth = r.next();
      const reach = (kind === 'dust' ? 40 : 84) * px * r.range(0.5, 1.2) * (d.speed / 100);
      out.push({
        x: r.range(0, d.width),
        y: r.range(0, d.height),
        dx: reach * (1 + Math.abs(d.wind) / 60),
        dy: reach * r.range(0.4, 0.9),
        copies: 1,
        turns: r.next() < 0.5 ? 1 : -1,
        phase: r.next(),
        depth,
        size: (kind === 'dust' ? 1.2 + 3 * depth : 3.4 + 4.4 * depth) * px,
        sway: r.range(0.2, 0.5),
        waves: r.int(1, 3),
        swayAt: r.next(),
        spin: 0,
        tone: r.next(),
      });
    }
    return out;
  }
  if (kind === 'meteors') {
    /* turns：在一輪的哪個時候出現；spin：花多久（秒） */
    const total = Math.max(1, Math.round(9 * (d.amount / 100) * (d.seconds / 6)));
    for (let n = 0; n < total; n++) {
      const depth = r.next();
      const len = (420 + 560 * depth) * scaleOf(d);
      const a = ((58 - d.wind * 0.6 + r.signed() * 4) * Math.PI) / 180;
      out.push({
        x: r.range(0.02, 0.95) * d.width,
        y: r.range(-0.05, 0.42) * d.height,
        dx: Math.sin(a) * len,
        dy: Math.cos(a) * len,
        copies: 1,
        turns: 1,
        phase: (n + r.range(0.1, 0.9)) / total,
        depth,
        size: (2.2 + 3 * depth) * px,
        sway: 0,
        waves: 0,
        swayAt: 0,
        spin: Math.min(d.seconds * 0.8, (0.55 + 0.6 * r.next()) / (d.speed / 100)),
        tone: r.next(),
      });
    }
    return out;
  }
  const s = STYLES[kind];
  const total = Math.round(s.count * area * (d.amount / 100));
  for (let n = 0; n < total; ) {
    /* 遠的多、近的少 */
    const depth = r.next() ** 1.25;
    const size = lerp(s.size, depth) * px * r.range(0.85, 1.15);
    const pad = size * 1.5 + s.sway * px * 0.3 + 4;
    const length = d.height + pad * 2;
    const speed = lerp(s.speed, depth) * r.range(0.9, 1.1) * scaleOf(d) * (d.speed / 100);
    const p = pace(length, speed, d.seconds);
    const dx = Math.tan((d.wind * s.wind * Math.PI) / 180 / 1.6) * length;
    out.push({
      x: r.range(Math.min(0, -dx), d.width + Math.max(0, -dx)),
      y: s.rise ? d.height + pad : -pad,
      dx,
      dy: s.rise ? -length : length,
      ...p,
      phase: r.next(),
      depth,
      size,
      sway: s.sway * px * r.range(0.5, 1),
      waves: s.waves[1] ? r.range(s.waves[0], s.waves[1]) : 0,
      swayAt: r.next(),
      spin: s.spin * r.signed(),
      tone: r.next(),
    });
    n += p.copies;
  }
  return out.sort((a, b) => a.depth - b.depth);
}
/** 打雷：一輪一次，閃兩下；回傳 0～1 的亮度 */
export function flash(t: number, seconds: number): number {
  const x = t - seconds * 0.55;
  if (x < 0 || x > 0.9) return 0;
  const hit = (at: number, fall: number) => (x < at ? 0 : Math.exp(-(x - at) * fall));
  return Math.min(1, Math.max(hit(0, 16) * 0.7, hit(0.16, 6))) * (1 - x / 0.9);
}
