/**
 * 剪影風景（2026-12-23，剪影背景、明信片、標題畫面共用）：天空、太陽或月亮、一層一層往前變深的剪影。
 * 回傳分好層的圖元（遠到近），可以整張畫，也可以一層存一張。決定性亂數，純資料。
 */
import type { Shape } from './index';
import {
  circle,
  createRandom,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  type Random,
  radial,
  rect,
  smooth,
} from './kit';

export const SCENES = [
  'mountain',
  'forest',
  'city',
  'village',
  'sea',
  'ruins',
  'desert',
  'snow',
] as const;
export type SceneKind = (typeof SCENES)[number];
export const TIMES = ['dawn', 'day', 'dusk', 'night', 'blood', 'storm'] as const;
export type SceneTime = (typeof TIMES)[number];
export const SCENE_LABEL: Readonly<Record<SceneKind, string>> = {
  mountain: '山',
  forest: '森林',
  city: '城市',
  village: '村莊',
  sea: '海邊',
  ruins: '廢墟',
  desert: '沙漠',
  snow: '雪地',
};
export const TIME_LABEL: Readonly<Record<SceneTime, string>> = {
  dawn: '清晨',
  day: '白天',
  dusk: '黃昏',
  night: '夜晚',
  blood: '血月',
  storm: '陰天',
};
export const SCENE_OPTIONS = SCENES.map((value) => ({ value, label: SCENE_LABEL[value] }));
export const TIME_OPTIONS = TIMES.map((value) => ({ value, label: TIME_LABEL[value] }));

export interface SceneOptions {
  scene: SceneKind;
  time: SceneTime;
  seed: number | string;
  /** 霧，0～100 */
  mist: number;
  /** 幾層剪影，2～6 */
  layers: number;
  /** 太陽、月亮的位置（0～1）；null 是不要 */
  light: { x: number; y: number } | null;
  /** 雲，0～100 */
  clouds: number;
  /** 前景的草與枝葉 */
  front: boolean;
  /** 有人住的地方亮燈、煙、船、鳥這些小東西 */
  details: boolean;
}
export interface SceneLayer {
  id: string;
  name: string;
  items: Shape[];
}
interface Tone {
  /** 天空由上到下 */
  sky: readonly [string, string, string];
  far: string;
  near: string;
  light: string;
  glow: string;
  mist: string;
  stars: number;
  /** 窗戶亮的比例與顏色 */
  lit: number;
  window: string;
  moon: boolean;
  cloud: string;
}
export const TONES: Readonly<Record<SceneTime, Tone>> = {
  dawn: {
    sky: ['#4d6fa3', '#d9a7b0', '#fbdcae'],
    far: '#c39aa6',
    near: '#2b2c46',
    light: '#fff3d2',
    glow: '#ffdf9e',
    mist: '#fbe3cf',
    stars: 0,
    lit: 0.12,
    window: '#ffdf96',
    moon: false,
    cloud: '#fff1e4',
  },
  day: {
    sky: ['#3f86c9', '#8ec3e6', '#dff0f4'],
    far: '#a5c4cf',
    near: '#1f4147',
    light: '#fffdf0',
    glow: '#fff7cf',
    mist: '#eef7f8',
    stars: 0,
    lit: 0,
    window: '#cfe6ee',
    moon: false,
    cloud: '#ffffff',
  },
  dusk: {
    sky: ['#2c2350', '#b5475b', '#f7a14c'],
    far: '#a8505c',
    near: '#170f26',
    light: '#ffe7a3',
    glow: '#ff9d3c',
    mist: '#e8875a',
    stars: 0.15,
    lit: 0.45,
    window: '#ffd06b',
    moon: false,
    cloud: '#f5916b',
  },
  night: {
    sky: ['#060a1c', '#14244a', '#34507d'],
    far: '#2b4168',
    near: '#04060f',
    light: '#f4f1dc',
    glow: '#9db8e8',
    mist: '#5b7cad',
    stars: 1,
    lit: 0.4,
    window: '#ffcf70',
    moon: true,
    cloud: '#4a6592',
  },
  blood: {
    sky: ['#120308', '#4b0d17', '#a02a22'],
    far: '#64161d',
    near: '#070204',
    light: '#ff5a3c',
    glow: '#d42a1c',
    mist: '#8c241f',
    stars: 0.3,
    lit: 0.08,
    window: '#ff8a3c',
    moon: true,
    cloud: '#6d1a1c',
  },
  storm: {
    sky: ['#2b343b', '#5a676d', '#9aa5a3'],
    far: '#76847f',
    near: '#141b1d',
    light: '#e6e9e2',
    glow: '#cdd5cf',
    mist: '#aab5b1',
    stars: 0,
    lit: 0.2,
    window: '#f0cf86',
    moon: false,
    cloud: '#424d53',
  },
};

/** 一維的雜訊，-1～1，at 每加 1 換一個起伏 */
function noise1(r: Random): (at: number) => number {
  const table = Array.from({ length: 128 }, () => r.signed());
  const at = (i: number) => table[((i % 128) + 128) % 128]!;
  const wave = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return at(i) * (1 - u) + at(i + 1) * u;
  };
  return (x) =>
    wave(x) * 0.55 +
    wave(x * 2.1 + 17) * 0.27 +
    wave(x * 4.7 + 41) * 0.13 +
    wave(x * 11 + 73) * 0.05;
}
interface Land {
  w: number;
  h: number;
  /** 圖的短邊÷1080：細節的大小 */
  k: number;
  r: Random;
}
type Height = (x: number) => number;
const outline = (L: Land, y: Height, step = 8): string => {
  const pts: Pt[] = [];
  const s = step * L.k;
  for (let x = -s; x < L.w + s; x += s) pts.push([x, y(x)]);
  pts.push([L.w + s, y(L.w + s)], [L.w + s, L.h + 4], [-s, L.h + 4]);
  return polygon(pts);
};
const ridge = (L: Land, base: number, amp: number, wave: number, sharp = false): Height => {
  const n = noise1(L.r);
  const off = L.r.range(0, 60);
  return (x) => {
    const v = n(off + x / (wave * L.k));
    return base - amp * (sharp ? 1 - Math.abs(v) * 2.4 : v);
  };
};
/** 針葉樹 */
function pine(x: number, y: number, h: number, r: Random): string {
  const w = h * r.range(0.17, 0.25);
  const n = Math.max(4, Math.round(h / 16));
  const m = Math.min(12, n);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 1; i <= m; i++) {
    const t = i / m;
    const yy = y - h + h * 0.94 * t;
    const half = w * t ** 0.82;
    left.push([x - half * r.range(0.85, 1.12), yy], [x - half * 0.48, yy - h * 0.012]);
    right.push([x + half * r.range(0.85, 1.12), yy], [x + half * 0.48, yy - h * 0.012]);
  }
  return `${polygon([[x, y - h], ...right, ...left.reverse()])}M${num(x - h * 0.017)} ${num(y - h * 0.1)}h${num(h * 0.034)}V${num(y + h * 0.05)}h${num(-h * 0.034)}Z`;
}
const disc = (x: number, y: number, a: number): string =>
  `M${num(x - a)} ${num(y)}a${num(a)} ${num(a)} 0 1 1 ${num(a * 2)} 0a${num(a)} ${num(a)} 0 1 1 ${num(-a * 2)} 0Z`;
/** 闊葉樹 */
function leafy(x: number, y: number, h: number, r: Random): string {
  let d = `M${num(x - h * 0.035)} ${num(y + h * 0.05)}L${num(x - h * 0.02)} ${num(y - h * 0.5)}h${num(h * 0.04)}L${num(x + h * 0.035)} ${num(y + h * 0.05)}Z`;
  for (let i = 0; i < 9; i++) {
    const a = r.range(0, Math.PI * 2);
    const q = r.range(0, 0.2) * h;
    d += disc(
      x + Math.cos(a) * q * 1.15,
      y - h * 0.66 + Math.sin(a) * q * 0.9,
      h * r.range(0.11, 0.2),
    );
  }
  return d;
}
/** 枯樹：一直分岔的枝條（用線畫） */
function bare(x: number, y: number, h: number, r: Random, k: number): Shape[] {
  const byWidth = new Map<number, string>();
  const grow = (x0: number, y0: number, len: number, a: number, w: number, depth: number) => {
    const x1 = x0 + Math.cos(a) * len;
    const y1 = y0 + Math.sin(a) * len;
    const bend = r.signed() * len * 0.14;
    const key = Math.max(1, Math.round(w));
    byWidth.set(
      key,
      `${byWidth.get(key) ?? ''}M${num(x0)} ${num(y0)}Q${num((x0 + x1) / 2 + bend)} ${num((y0 + y1) / 2 - bend)} ${num(x1)} ${num(y1)}`,
    );
    if (depth <= 0) return;
    const n = depth > 3 ? 2 : r.int(2, 3);
    for (let i = 0; i < n; i++)
      grow(
        x1,
        y1,
        len * r.range(0.6, 0.82),
        a + (i - (n - 1) / 2) * r.range(0.5, 0.85) + r.signed() * 0.15,
        w * 0.64,
        depth - 1,
      );
  };
  grow(x, y, h * 0.3, -Math.PI / 2 + r.signed() * 0.12, h * 0.052, 5);
  return [...byWidth].map(([w, d]) => ({
    type: 'path' as const,
    d,
    stroke: 'INK',
    width: Math.max(w, 1.2 * k),
    cap: 'round' as const,
  }));
}
/** 草 */
function grass(L: Land, y: Height, tall: number, gap: number): string {
  let d = '';
  for (let x = -10; x < L.w + 10; x += gap * L.k * L.r.range(0.5, 1.5)) {
    const h = tall * L.k * L.r.range(0.35, 1);
    const lean = L.r.signed() * h * 0.5;
    const b = 2.6 * L.k;
    const y0 = y(x) + 6 * L.k;
    d += `M${num(x - b)} ${num(y0)}Q${num(x + lean * 0.2)} ${num(y0 - h * 0.6)} ${num(x + lean)} ${num(y0 - h)}Q${num(x + lean * 0.4 + b)} ${num(y0 - h * 0.5)} ${num(x + b)} ${num(y0)}Z`;
  }
  return d;
}
interface Block {
  body: string;
  /** 亮著的窗 */
  windows: string;
}
/** 一排大樓 */
function skyline(L: Land, base: number, tall: number, wide: number, lit: number): Block {
  const { r, k } = L;
  let body = '';
  let windows = '';
  for (let x = -40 * k; x < L.w; ) {
    const w = wide * k * r.range(0.6, 1.5);
    const h = tall * (r.next() < 0.18 ? r.range(1.1, 1.6) : r.range(0.35, 1));
    const y = base - h;
    body += `M${num(x)} ${num(L.h + 4)}V${num(y)}h${num(w)}V${num(L.h + 4)}Z`;
    const top = r.int(0, 5);
    if (top === 0) {
      body += `M${num(x + w * 0.46)} ${num(y)}v${num(-h * 0.22)}h${num(w * 0.05)}v${num(h * 0.22)}Z`;
    } else if (top === 1) {
      body += `M${num(x + w * 0.2)} ${num(y + 1)}v${num(-w * 0.22)}h${num(w * 0.6)}v${num(w * 0.22)}Z`;
    } else if (top === 2) {
      body += `M${num(x)} ${num(y + 1)}L${num(x + w / 2)} ${num(y - w * 0.4)}L${num(x + w)} ${num(y + 1)}Z`;
    } else if (top === 3) {
      body += `M${num(x + w * 0.62)} ${num(y + 1)}v${num(-22 * k)}h${num(26 * k)}v${num(22 * k)}Z`;
    }
    if (lit > 0) {
      const s = Math.max(3 * k, wide * k * 0.075);
      const gx = s * 1.9;
      const gy = s * 2.3;
      const cols = Math.floor((w - gx) / gx);
      const ox = (w - (cols * gx - (gx - s))) / 2;
      for (let yy = y + gy; yy < Math.min(L.h, base + 40 * k); yy += gy)
        for (let c = 0; c < cols; c++)
          if (r.next() < lit * 0.55)
            windows += `M${num(x + ox + c * gx)} ${num(yy)}h${num(s)}v${num(s * 1.25)}h${num(-s)}Z`;
    }
    x += w + (r.next() < 0.3 ? r.range(4, 30) * k : 0);
  }
  return { body, windows };
}
/** 斜屋頂的房子 */
function house(
  x: number,
  y: number,
  w: number,
  r: Random,
  lit: number,
): Block & { chimney: Pt | null } {
  const h = w * r.range(0.5, 0.75);
  const roof = w * r.range(0.42, 0.62);
  const e = w * 0.09;
  let body = `M${num(x)} ${num(y + 60)}V${num(y - h)}h${num(w)}V${num(y + 60)}Z${polygon([
    [x - e, y - h + 2],
    [x + w / 2, y - h - roof],
    [x + w + e, y - h + 2],
  ])}`;
  let chimney: Pt | null = null;
  if (r.next() < 0.55) {
    const cx = x + w * 0.74;
    chimney = [cx + w * 0.045, y - h - roof * 0.92];
    body += `M${num(cx)} ${num(y - h)}V${num(y - h - roof * 0.9)}h${num(w * 0.09)}V${num(y - h)}Z`;
  }
  let windows = '';
  const s = w * 0.13;
  for (const f of [0.18, 0.44, 0.7])
    if (r.next() < lit * 1.5)
      windows += `M${num(x + w * f)} ${num(y - h * 0.72)}h${num(s)}v${num(s * 1.15)}h${num(-s)}Z`;
  return { body, windows, chimney };
}
/** 傾頹的石柱、拱門、塔 */
function ruin(x: number, y: number, s: number, r: Random): { d: string; w: number } {
  const kind = r.int(0, 3);
  if (kind === 0) {
    /* 一排柱子，有的斷了 */
    const n = r.int(3, 5);
    const gap = s * 0.27;
    let d = '';
    const hs = Array.from({ length: n }, () => (r.next() < 0.55 ? s : s * r.range(0.3, 0.75)));
    hs.forEach((h, i) => {
      const cx = x + i * gap;
      const w = s * 0.085;
      const chip = h < s ? s * 0.05 : 0;
      d += `M${num(cx - w)} ${num(y + 50)}V${num(y - h + chip)}L${num(cx - w * 0.2)} ${num(y - h - chip)}L${num(cx + w)} ${num(y - h + chip * 0.4)}V${num(y + 50)}Z`;
      d += `M${num(cx - w * 1.5)} ${num(y + 20)}v${num(-s * 0.05 - 20)}h${num(w * 3)}v${num(s * 0.05 + 20)}Z`;
      if (h >= s)
        d += `M${num(cx - w * 1.5)} ${num(y - h + 1)}v${num(-s * 0.05)}h${num(w * 3)}v${num(s * 0.05)}Z`;
    });
    for (let i = 0; i + 1 < n; i++)
      if (hs[i]! >= s && hs[i + 1]! >= s)
        d += `M${num(x + i * gap - s * 0.12)} ${num(y - s * 1.04)}v${num(-s * 0.09)}h${num(gap + s * 0.24)}v${num(s * 0.09)}Z`;
    return { d, w: gap * n };
  }
  if (kind === 1) {
    /* 拱門（中間挖空：反方向繞） */
    const [w, h, t] = [s * 0.72, s * 1.05, s * 0.17];
    const rr = w / 2 - t;
    return {
      d: `M${num(x)} ${num(y + 50)}V${num(y - h * 0.94)}L${num(x + w * 0.2)} ${num(y - h)}L${num(x + w * 0.55)} ${num(y - h * 0.97)}L${num(x + w)} ${num(y - h * 0.86)}V${num(y + 50)}H${num(x + w - t)}V${num(y - h * 0.45)}A${num(rr)} ${num(rr)} 0 0 0 ${num(x + t)} ${num(y - h * 0.45)}V${num(y + 50)}Z`,
      w,
    };
  }
  /* 斷掉的塔 */
  const [w, h] = [s * 0.36, s * r.range(1.1, 1.6)];
  const pts: Pt[] = [
    [x - w * 0.06, y + 50],
    [x, y - h],
  ];
  const n = 7;
  const slope = r.signed() * h * 0.22;
  for (let i = 1; i <= n; i++)
    pts.push(
      [x + (w * (i - 0.5)) / n, y - h - slope * (i / n) - (i % 2 ? h * 0.045 : 0)],
      [x + (w * i) / n, y - h - slope * (i / n) + r.range(-0.03, 0.03) * h],
    );
  pts.push([x + w * 1.06, y + 50]);
  return { d: polygon(pts), w };
}
const cloudPath = (x: number, y: number, w: number, r: Random): string => {
  let d = '';
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = w * 0.13 * (0.45 + Math.sin(t * Math.PI) * r.range(0.6, 1.1));
    const cx = x + (t - 0.5) * w * 0.8;
    d += `M${num(cx - a * 1.4)} ${num(y)}a${num(a * 1.4)} ${num(a)} 0 0 1 ${num(a * 2.8)} 0Z`;
  }
  return `${d}M${num(x - w * 0.52)} ${num(y)}q${num(w * 0.5)} ${num(w * 0.05)} ${num(w * 1.04)} 0q${num(-w * 0.5)} ${num(-w * 0.05)} ${num(-w * 1.04)} 0Z`;
};
const birdsPath = (L: Land, x: number, y: number): string => {
  let d = '';
  for (let i = 0; i < 7; i++) {
    const bx = x + L.r.signed() * 150 * L.k;
    const by = y + L.r.signed() * 60 * L.k;
    const s = L.r.range(7, 15) * L.k;
    d += `M${num(bx - s)} ${num(by - s * 0.35)}Q${num(bx - s * 0.4)} ${num(by - s * 0.55)} ${num(bx)} ${num(by)}Q${num(bx + s * 0.4)} ${num(by - s * 0.55)} ${num(bx + s)} ${num(by - s * 0.35)}`;
  }
  return d;
};

export function sceneLayers(w: number, h: number, o: SceneOptions): SceneLayer[] {
  const T = TONES[o.time];
  const k = Math.min(w, h) / 1080;
  const root = `${o.scene}-${o.seed}`;
  const land = (key: string): Land => ({ w, h, k, r: createRandom(`${root}-${key}`) });
  const n = Math.min(6, Math.max(2, Math.round(o.layers)));
  const horizon = h * (o.scene === 'sea' ? 0.62 : o.scene === 'forest' ? 0.5 : 0.58);
  const white = o.scene === 'snow';

  /* 天空 */
  const s = land('sky');
  const sky: Shape[] = [
    rect(0, 0, w, h, {
      fill: linear(0, 0, 0, horizon * 1.12, [0, T.sky[0]], [0.6, T.sky[1]], [1, T.sky[2]]),
    }),
  ];
  if (T.stars) {
    const dots: [string, string] = ['', ''];
    const count = Math.round(((w * h) / 5200 / (k * k)) * T.stars * 0.9);
    for (let i = 0; i < count; i++) {
      const y = s.r.next() ** 1.5 * horizon;
      const a = s.r.range(0.5, i % 23 ? 1.5 : 2.6) * k;
      dots[i % 3 ? 0 : 1] += disc(s.r.range(0, w), y, a);
    }
    sky.push(
      path(dots[0], { fill: '#ffffff', opacity: 0.5 }),
      path(dots[1], { fill: '#ffffff', opacity: 0.92 }),
    );
  }
  const lx = o.light ? o.light.x * w : 0;
  const ly = o.light ? o.light.y * h : 0;
  if (o.light) {
    const big = (T.moon ? 62 : 70) * k * (o.time === 'blood' ? 1.9 : 1);
    sky.push(
      circle(lx, ly, big * 8, {
        fill: radial(
          lx,
          ly,
          big * 8,
          [0, `${T.glow}b0`],
          [0.18, `${T.glow}66`],
          [0.5, `${T.glow}22`],
          [1, `${T.glow}00`],
        ),
      }),
      circle(lx, ly, big, { fill: T.light, opacity: o.time === 'storm' ? 0.55 : 1 }),
    );
    if (T.moon) {
      const m = createRandom(`${root}-moon`);
      sky.push(
        path(
          Array.from({ length: 6 }, () => {
            const a = m.range(0, 6.28);
            const q = m.range(0.1, 0.62) * big;
            return disc(lx + Math.cos(a) * q, ly + Math.sin(a) * q, big * m.range(0.09, 0.24));
          }).join(''),
          { fill: mix(T.light, T.sky[1], 0.5), opacity: 0.28 },
        ),
      );
    }
  }
  const clouds = Math.round(o.clouds / 9);
  for (let i = 0; i < clouds; i++) {
    const t = s.r.next();
    const y = horizon * (0.12 + t * 0.72);
    sky.push(
      path(cloudPath(s.r.range(0, w), y, s.r.range(240, 720) * k * (1.25 - t * 0.6), s.r), {
        fill: T.cloud,
        opacity: s.r.range(0.14, 0.42) * (o.time === 'storm' ? 1.6 : 1),
      }),
    );
  }
  if (o.details && !['night', 'blood'].includes(o.time))
    sky.push(
      path(birdsPath(s, w * s.r.range(0.2, 0.8), horizon * 0.5), {
        stroke: mix(T.far, T.near, 0.6),
        width: 2.6 * k,
        cap: 'round',
      }),
    );
  const out: SceneLayer[] = [{ id: 'sky', name: '天空', items: sky }];

  const tone = (t: number) => {
    const c = mix(T.far, T.near, t ** 0.85);
    return white ? mix(mix(T.light, T.far, 0.25), mix(T.near, T.sky[1], 0.45), t * 0.55) : c;
  };
  /** 沒有雪的東西（樹、房子） */
  const dark = (t: number) => mix(T.far, T.near, Math.min(1, t * 0.85 + 0.15) ** 0.8);
  const mist = (t: number, y: number): Shape[] =>
    o.mist > 0 && t < 0.99
      ? [
          rect(0, y - 40 * k, w, h - y + 40 * k, {
            fill: linear(
              0,
              y - 40 * k,
              0,
              Math.min(h, y + 300 * k),
              [0, `${T.mist}00`],
              [
                1,
                `${T.mist}${Math.round((o.mist / 100) * (1 - t * 0.55) * 215)
                  .toString(16)
                  .padStart(2, '0')}`,
              ],
            ),
          }),
        ]
      : [];
  const paint = (items: Shape[], c: string): Shape[] =>
    items.map((i) => ('stroke' in i && i.stroke === 'INK' ? { ...i, stroke: c } : i));

  if (o.scene === 'sea') {
    const water = land('water');
    const items: Shape[] = [
      rect(0, horizon, w, h - horizon, {
        fill: linear(
          0,
          horizon,
          0,
          h,
          [0, mix(T.sky[2], T.far, 0.35)],
          [0.35, mix(T.sky[1], T.near, 0.35)],
          [1, mix(T.sky[0], T.near, 0.72)],
        ),
      }),
    ];
    let glint = '';
    let waves = '';
    for (let i = 0; i < 190; i++) {
      const t = water.r.next() ** 1.4;
      const y = horizon + 6 * k + t * (h - horizon);
      const len = (12 + t * 130) * k * water.r.range(0.4, 1.2);
      const x = water.r.range(-60, w);
      waves += `M${num(x)} ${num(y)}q${num(len / 2)} ${num(-3 * k * (1 + t))} ${num(len)} 0`;
      if (o.light) {
        const gx = lx + water.r.signed() * (30 + t * 200) * k;
        glint += `M${num(gx - len * 0.4)} ${num(y)}h${num(len * 0.8)}`;
      }
    }
    items.push(path(waves, { stroke: T.sky[2], width: 1.8 * k, opacity: 0.25, cap: 'round' }));
    if (glint)
      items.push(path(glint, { stroke: T.light, width: 3.4 * k, opacity: 0.5, cap: 'round' }));
    out.push({ id: 'water', name: '海面', items });
  }
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 1 : i / (n - 1);
    const L = land(`layer${i}`);
    const { r } = L;
    const c = tone(t);
    const d = dark(t);
    const base = horizon + (h * 0.36 * i) / (n - 1) + (o.scene === 'sea' ? 0 : -h * 0.05);
    const last = i === n - 1;
    const items: Shape[] = [];
    const solid = (y: Height, step?: number, fill = c) =>
      items.push(path(outline(L, y, step), { fill }));
    const windows = (dd: string) => {
      if (dd && o.details) items.push(path(dd, { fill: mix(T.window, c, (1 - t) * 0.45) }));
    };
    const trees = (
      y: Height,
      count: number,
      tall: number,
      kind: (x: number, y: number, h: number, r: Random) => string,
    ) => {
      let p = '';
      for (let j = 0; j < count; j++) {
        const x = r.range(-30, w + 30);
        p += kind(x, y(x) + 4 * k, tall * k * r.range(0.5, 1.1), r);
      }
      if (p) items.push(path(p, { fill: white ? d : c }));
    };
    if (o.scene === 'mountain' || o.scene === 'snow') {
      const high = t < 0.55;
      const y = ridge(L, base, h * (high ? 0.23 - t * 0.12 : 0.06), high ? 330 : 520, high);
      solid(y, high ? 7 : 12);
      if (t > 0.3) trees(y, Math.round(w / (k * (last ? 46 : 26))), 40 + t * 190, pine);
    } else if (o.scene === 'forest') {
      const y = ridge(L, base + h * 0.08, h * 0.05, 460);
      solid(y, 12);
      trees(y, Math.round(w / (k * (18 + t * 40))), 130 + t * 420, i % 2 && !last ? leafy : pine);
      if (last) {
        /* 最前面幾棵只看得到樹幹 */
        for (const side of [0, 1]) {
          const cnt = r.int(1, 2);
          for (let j = 0; j < cnt; j++) {
            const x = side ? w - r.range(-20, 0.2 * w) : r.range(-20, 0.2 * w);
            const tw = r.range(38, 86) * k;
            items.push(
              path(
                `M${num(x - tw * 0.8)} ${num(h + 4)}Q${num(x - tw * 0.4)} ${num(h * 0.7)} ${num(x - tw * 0.36)} -4H${num(x + tw * 0.36)}Q${num(x + tw * 0.4)} ${num(h * 0.7)} ${num(x + tw * 0.9)} ${num(h + 4)}Z`,
                { fill: c },
              ),
              ...Array.from({ length: 5 }, (): Shape => {
                const y0 = h * r.range(0.04, 0.5);
                const dir = r.next() < 0.5 ? -1 : 1;
                const len = r.range(110, 330) * k;
                return path(
                  `M${num(x)} ${num(y0)}q${num(dir * len * 0.5)} ${num(-len * 0.1)} ${num(dir * len)} ${num(-len * 0.34)}M${num(x + dir * len * 0.45)} ${num(y0 - len * 0.1)}q${num(dir * len * 0.2)} ${num(len * 0.05)} ${num(dir * len * 0.42)} ${num(len * 0.12)}`,
                  { stroke: c, width: r.range(5, 11) * k, cap: 'round' },
                );
              }),
            );
          }
        }
      }
    } else if (o.scene === 'city') {
      const b = skyline(
        L,
        base + h * 0.12,
        h * (0.34 - t * 0.08),
        62 + t * 96,
        T.lit * (0.35 + t * 0.65),
      );
      items.push(path(b.body, { fill: c }));
      windows(b.windows);
      if (last && o.details) {
        /* 電線桿與電線 */
        const ys = h * 0.68;
        const poles = [w * r.range(0.05, 0.2), w * r.range(0.5, 0.65), w * 1.1];
        items.push(
          path(
            poles
              .slice(0, 2)
              .map(
                (x) =>
                  `M${num(x)} ${num(h + 4)}V${num(ys - 40 * k)}M${num(x - 56 * k)} ${num(ys)}h${num(112 * k)}M${num(x - 40 * k)} ${num(ys + 34 * k)}h${num(80 * k)}`,
              )
              .join(''),
            { stroke: c, width: 9 * k },
          ),
          path(
            [-48, 0, 48]
              .map((dx) => {
                const p = [-w * 0.3, ...poles].map((x) => x + dx * k);
                return p
                  .slice(1)
                  .map(
                    (x, j) =>
                      `M${num(p[j]!)} ${num(ys)}Q${num((p[j]! + x) / 2)} ${num(ys + 74 * k)} ${num(x)} ${num(ys)}`,
                  )
                  .join('');
              })
              .join(''),
            { stroke: c, width: 2.6 * k },
          ),
        );
      }
    } else if (o.scene === 'village') {
      const y = ridge(L, base, h * (t < 0.3 ? 0.1 : 0.035), t < 0.3 ? 380 : 620, t < 0.3);
      solid(y, 10);
      if (t >= 0.3) {
        trees(y, Math.round(w / (k * 120)), 60 + t * 150, r.next() < 0.5 ? leafy : pine);
        let body = '';
        let win = '';
        const smoke: Pt[] = [];
        const size = (54 + t * 130) * k;
        for (let x = r.range(0, size); x < w - size; x += size * r.range(1.05, 2.9)) {
          const b = house(x, y(x + size / 2) + 8 * k, size * r.range(0.8, 1.15), r, T.lit || 0);
          body += b.body;
          win += b.windows;
          if (b.chimney && r.next() < 0.6) smoke.push(b.chimney);
        }
        if (i === n - 2 || (n === 2 && last)) {
          /* 鐘塔 */
          const x = w * r.range(0.3, 0.7);
          const yy = y(x);
          const s2 = size * 0.62;
          body += `M${num(x)} ${num(yy + 40)}v${num(-s2 * 3.2 - 40)}h${num(s2)}V${num(yy + 40)}Z${polygon(
            [
              [x - s2 * 0.14, yy - s2 * 3.18],
              [x + s2 / 2, yy - s2 * 4.9],
              [x + s2 * 1.14, yy - s2 * 3.18],
            ],
          )}`;
          if (T.lit) win += disc(x + s2 / 2, yy - s2 * 2.7, s2 * 0.2);
        }
        items.push(path(body, { fill: white ? d : c }));
        windows(win);
        if (o.details)
          items.push(
            ...smoke.map(([x, yy]) =>
              path(
                `M${num(x)} ${num(yy)}q${num(16 * k)} ${num(-34 * k)} ${num(-4 * k)} ${num(-66 * k)}t${num(22 * k)} ${num(-84 * k)}`,
                { stroke: T.mist, width: 13 * k, opacity: 0.2, cap: 'round' },
              ),
            ),
          );
      }
    } else if (o.scene === 'sea') {
      if (!last && t < 0.45) {
        /* 遠方的島 */
        const cx = w * r.range(0.05, 0.95);
        const half = w * r.range(0.1, 0.26);
        const n1 = noise1(r);
        const y = (x: number) => {
          const u = (x - cx) / half;
          const b = Math.max(0, 1 - u * u);
          return horizon + 3 * k - b * h * 0.09 * (0.7 + 0.5 * n1(x / (110 * k)));
        };
        const pts: Pt[] = [];
        for (let x = cx - half; x <= cx + half; x += 10 * k) pts.push([x, y(x)]);
        items.push(
          path(polygon([...pts, [cx + half, horizon + 4 * k], [cx - half, horizon + 4 * k]]), {
            fill: mix(c, T.sky[2], 0.12),
          }),
        );
      } else if (last) {
        /* 近處的崖與燈塔 */
        const flip = o.light ? o.light.x < 0.5 : r.next() < 0.5;
        const X = (v: number) => (flip ? w - v : v);
        const n1 = noise1(r);
        const wide = w * r.range(0.3, 0.42);
        const pts: Pt[] = [[X(-10), h + 4]];
        for (let v = -10; v <= wide; v += 9 * k) {
          const u = Math.max(0, v / wide);
          pts.push([X(v), h * (0.66 + 0.36 * u ** 2.6) + n1(v / (60 * k)) * 26 * k * (0.4 + u)]);
        }
        pts.push([X(wide + 30 * k), h + 4]);
        items.push(path(polygon(pts), { fill: c }));
        const bx = X(wide * 0.36);
        const by = h * 0.69;
        const s2 = 34 * k;
        items.push(
          path(
            `${polygon([
              [bx - s2, by + 30 * k],
              [bx - s2 * 0.6, by - s2 * 7],
              [bx + s2 * 0.6, by - s2 * 7],
              [bx + s2, by + 30 * k],
            ])}${polygon([
              [bx - s2 * 0.95, by - s2 * 7],
              [bx + s2 * 0.95, by - s2 * 7],
              [bx + s2 * 0.95, by - s2 * 7.35],
              [bx - s2 * 0.95, by - s2 * 7.35],
            ])}${polygon([
              [bx - s2 * 0.62, by - s2 * 8.5],
              [bx, by - s2 * 9.4],
              [bx + s2 * 0.62, by - s2 * 8.5],
            ])}M${num(bx - s2 * 0.44)} ${num(by - s2 * 7.3)}v${num(-s2 * 1.25)}h${num(s2 * 0.1)}v${num(s2 * 1.25)}ZM${num(bx + s2 * 0.34)} ${num(by - s2 * 7.3)}v${num(-s2 * 1.25)}h${num(s2 * 0.1)}v${num(s2 * 1.25)}Z`,
            { fill: c },
          ),
        );
        if (o.details && T.lit) {
          const ly2 = by - s2 * 7.9;
          const dir = flip ? -1 : 1;
          items.push(
            path(
              polygon([
                [bx, ly2 - 5 * k],
                [bx + dir * w * 0.62, ly2 - 120 * k],
                [bx + dir * w * 0.62, ly2 + 40 * k],
                [bx, ly2 + 5 * k],
              ]),
              {
                fill: linear(
                  bx,
                  0,
                  bx + dir * w * 0.62,
                  0,
                  [0, `${T.window}aa`],
                  [1, `${T.window}00`],
                ),
              },
            ),
            circle(bx, ly2, s2 * 0.42, { fill: T.window }),
          );
        }
      } else if (o.details && i === n - 2) {
        /* 帆船 */
        const x = w * (o.light && o.light.x > 0.5 ? r.range(0.12, 0.4) : r.range(0.6, 0.88));
        const yy = horizon + h * 0.045;
        const s2 = 46 * k;
        items.push(
          path(
            `M${num(x - s2 * 1.5)} ${num(yy - s2 * 0.42)}Q${num(x)} ${num(yy - s2 * 0.1)} ${num(x + s2 * 1.7)} ${num(yy - s2 * 0.55)}L${num(x + s2 * 1.15)} ${num(yy)}H${num(x - s2 * 1.1)}Z${[
              -0.7, 0.15, 0.9,
            ]
              .map((m, j) => {
                const [mx, mh] = [x + m * s2, s2 * [1.7, 2.3, 1.6][j]!];
                return `M${num(mx - 2 * k)} ${num(yy - s2 * 0.3)}v${num(-mh)}h${num(4 * k)}v${num(mh)}ZM${num(mx - s2 * 0.36)} ${num(yy - s2 * 0.62)}Q${num(mx - s2 * 0.1)} ${num(yy - mh * 0.6)} ${num(mx - s2 * 0.3)} ${num(yy - mh * 0.98)}H${num(mx + s2 * 0.3)}Q${num(mx + s2 * 0.5)} ${num(yy - mh * 0.6)} ${num(mx + s2 * 0.34)} ${num(yy - s2 * 0.62)}Z`;
              })
              .join('')}`,
            { fill: mix(T.far, T.near, 0.75) },
          ),
        );
      }
    } else if (o.scene === 'ruins') {
      const far = t < 0.3;
      const y = ridge(L, base, h * (far ? 0.12 : 0.045), far ? 360 : 560, far);
      solid(y, 10);
      if (!far) {
        const size = (130 + t * 250) * k;
        let p = '';
        const list: Shape[] = [];
        for (let x = r.range(-0.2, 0.5) * size; x < w; ) {
          const b = ruin(x, y(x) + 6 * k, size * r.range(0.7, 1.1), r);
          p += b.d;
          x += b.w + size * r.range(0.35, 1.5);
          if (r.next() < 0.45) {
            list.push(...bare(x, y(x) + 8 * k, size * r.range(0.8, 1.2), r, k));
            x += size * 0.4;
          }
        }
        items.push(path(p, { fill: c }), ...paint(list, c));
      }
    } else {
      /* 沙漠 */
      const n1 = noise1(r);
      if (i === 0) {
        const y: Height = (x) =>
          base + h * 0.03 - Math.min(h * 0.12, Math.max(0, n1(x / (260 * k)) * h * 0.42));
        solid(y, 6);
        if (o.details) {
          const px = w * r.range(0.2, 0.75);
          const s2 = h * 0.17;
          for (const [dx, q] of [
            [0, 1],
            [s2 * 1.5, 0.68],
          ] as const) {
            const [x, b] = [px + dx, base + h * 0.05];
            items.push(
              path(
                polygon([
                  [x - s2 * q, b],
                  [x, b - s2 * q * 1.05],
                  [x + s2 * q, b],
                ]),
                { fill: mix(c, T.near, 0.16) },
              ),
              path(
                polygon([
                  [x, b - s2 * q * 1.05],
                  [x + s2 * q, b],
                  [x + s2 * q * 0.22, b],
                ]),
                {
                  fill: mix(c, T.light, 0.3),
                  opacity: 0.6,
                },
              ),
            );
          }
        }
      } else {
        const peaks: Pt[] = [];
        for (let x = -w * 0.2; x < w * 1.3; x += w * r.range(0.16, 0.34))
          peaks.push([
            x,
            base + h * 0.03 - (peaks.length % 2 ? 1 : 0.12) * h * r.range(0.05, 0.11),
          ]);
        const crest = smooth(peaks);
        const end = peaks.at(-1)!;
        items.push(
          path(`${crest}L${num(end[0])} ${num(h + 4)}H${num(peaks[0]![0])}Z`, { fill: c }),
        );
        /* 受光的那一面 */
        for (let j = 1; j + 1 < peaks.length; j += 2) {
          const [a, b] = [peaks[j]!, peaks[j + 1]!];
          items.push(
            path(
              `M${num(a[0])} ${num(a[1])}Q${num(a[0] + (b[0] - a[0]) * 0.55)} ${num(a[1] + (b[1] - a[1]) * 0.2)} ${num(b[0])} ${num(b[1])}Q${num(a[0] + (b[0] - a[0]) * 0.4)} ${num(b[1] + h * 0.06)} ${num(a[0] - 60 * k)} ${num(b[1] + h * 0.15)}Q${num(a[0] + 40 * k)} ${num(a[1] + h * 0.06)} ${num(a[0])} ${num(a[1])}Z`,
              { fill: mix(c, T.sky[2], 0.3), opacity: 0.3 },
            ),
          );
        }
        if (last && o.details)
          for (let j = 0; j < 3; j++) {
            const x = w * r.range(0.04, 0.96);
            const s2 = r.range(90, 190) * k;
            const y = h * r.range(0.88, 0.97);
            items.push(
              path(
                `M${num(x)} ${num(y)}v${num(-s2)}M${num(x)} ${num(y - s2 * 0.4)}h${num(-s2 * 0.26)}v${num(-s2 * 0.3)}M${num(x)} ${num(y - s2 * 0.55)}h${num(s2 * 0.24)}v${num(-s2 * 0.24)}`,
                {
                  stroke: mix(T.near, '#000000', 0.2),
                  width: s2 * 0.13,
                  cap: 'round',
                  join: 'round',
                },
              ),
            );
          }
      }
    }
    items.push(...mist(t, base));
    if (items.length)
      out.push({
        id: `land${i + 1}`,
        name: last ? '近景' : i ? `中景${n > 3 ? i : ''}` : '遠景',
        items,
      });
  }
  if (white) {
    const f = land('flakes');
    let d = '';
    for (let i = 0; i < 260; i++)
      d += disc(f.r.range(0, w), f.r.range(0, h), f.r.range(1.2, 5) * k);
    out.push({ id: 'flakes', name: '雪', items: [path(d, { fill: '#ffffff', opacity: 0.75 })] });
  }
  if (o.front) {
    const L = land('front');
    const y = ridge(L, h * 0.975, h * 0.02, 420);
    const c = mix(T.near, '#000000', 0.35);
    const items: Shape[] = [path(outline(L, y, 12) + grass(L, y, 120, 9), { fill: c })];
    if (o.scene !== 'desert' && o.scene !== 'city') {
      /* 上角垂下來的枝葉 */
      const side = L.r.next() < 0.5 ? 0 : 1;
      let leaves = '';
      let twigs = '';
      for (let i = 0; i < 9; i++) {
        const len = L.r.range(180, 460) * k;
        const a = L.r.range(0.12, 1.1);
        const x0 = -20 * k;
        const y0 = L.r.range(-40, 60) * k;
        const at = (t: number): Pt => {
          const x = x0 + Math.cos(a) * len * t;
          return [side ? w - x : x, y0 + Math.sin(a) * len * t + t * t * 60 * k];
        };
        const [p0, p1, p2] = [at(0), at(0.5), at(1)];
        twigs += `M${num(p0[0])} ${num(p0[1])}Q${num(p1[0])} ${num(p1[1])} ${num(p2[0])} ${num(p2[1])}`;
        for (let t = 0.15; t < 1; t += 0.07) {
          const [x, yy] = at(t);
          const s2 = L.r.range(16, 34) * k;
          const b = L.r.range(0, 6.28);
          const [ex, ey] = [x + Math.cos(b) * s2, yy + Math.sin(b) * s2];
          const [nx, ny] = [Math.cos(b + 1.57) * s2 * 0.32, Math.sin(b + 1.57) * s2 * 0.32];
          leaves += `M${num(x)} ${num(yy)}Q${num((x + ex) / 2 + nx)} ${num((yy + ey) / 2 + ny)} ${num(ex)} ${num(ey)}Q${num((x + ex) / 2 - nx)} ${num((yy + ey) / 2 - ny)} ${num(x)} ${num(yy)}Z`;
        }
      }
      items.push(path(twigs, { stroke: c, width: 4 * k, cap: 'round' }), path(leaves, { fill: c }));
    }
    out.push({ id: 'front', name: '前景', items });
  }
  return out;
}
export const scenery = (w: number, h: number, o: SceneOptions): Shape[] =>
  sceneLayers(w, h, o).flatMap((l) => l.items);
