/**
 * 彩光粒子的配方與路徑（純計算）：每一顆從淡入到淡出算一生，一生剛好是整數輪，每輪都有同樣多顆在同樣的地方，
 * 所以頭尾接得起來；慢的不用排成一串（和天氣粒子的走法不同，彩光的顆數少，排成一串看得出來）。
 */
import { createRandom } from '@/core/timeline/random';
import type { Light, WeatherDoc } from './model';

export type Form =
  | 'shard'
  | 'shatter'
  | 'flake'
  | 'foil'
  | 'petal'
  | 'disc'
  | 'ring'
  | 'drop'
  | 'dot'
  | 'star';
type Pair = readonly [number, number];
interface Layer {
  form: Form;
  /** 1280 × 720、多寡 100% 時幾顆 */
  count: number;
  /** 半徑或半長（px）、每秒幾 px：遠～近 */
  size: Pair;
  speed: Pair;
  /** 離鏡頭多遠：0（遠）～1（近） */
  depth: Pair;
  /** 多亮：1 左右是有顏色的光，3 以上中間會白掉 */
  power: Pair;
  /** 每秒翻幾次面、轉幾圈 */
  tumble?: number;
  spin?: number;
  /** 用哪個顏色：主色、第二色、兩個都有 */
  tint: 'main' | 'second' | 'both';
  /** 一閃一閃：每秒幾次 */
  twinkle?: number;
}
interface Recipe {
  /** 色散：乘上使用者調的強度 */
  chroma: number;
  /** 每一顆的色相最多偏幾度 */
  hue: number;
  layers: readonly Layer[];
}
const DUST: Layer = {
  form: 'dot',
  count: 60,
  size: [0.9, 2.3],
  speed: [6, 34],
  depth: [0.1, 0.8],
  power: [1.4, 4],
  tint: 'main',
  twinkle: 0.4,
};
/** 失焦的大光斑，很淡 */
const HAZE: Layer = {
  form: 'disc',
  count: 6,
  size: [34, 84],
  speed: [20, 70],
  depth: [0.82, 1],
  power: [0.14, 0.5],
  tint: 'main',
};
export const RECIPES: Record<Light, Recipe> = {
  prism: {
    chroma: 1,
    hue: 26,
    layers: [
      HAZE,
      {
        form: 'shard',
        count: 26,
        size: [20, 78],
        speed: [8, 46],
        depth: [0.12, 0.72],
        power: [0.5, 2.4],
        tumble: 0.075,
        spin: 0.025,
        tint: 'second',
      },
      {
        form: 'shard',
        count: 5,
        size: [80, 140],
        speed: [30, 80],
        depth: [0.84, 1],
        power: [0.16, 0.42],
        tumble: 0.05,
        spin: 0.03,
        tint: 'both',
      },
      {
        form: 'disc',
        count: 13,
        size: [2.6, 26],
        speed: [16, 90],
        depth: [0.2, 0.85],
        power: [1.1, 3.4],
        tint: 'main',
      },
      {
        form: 'drop',
        count: 2.4,
        size: [70, 150],
        speed: [70, 130],
        depth: [0.88, 1],
        power: [0.6, 2.4],
        tint: 'main',
        spin: 0.02,
      },
      DUST,
    ],
  },
  glass: {
    chroma: 0.9,
    hue: 16,
    layers: [
      { ...HAZE, count: 4 },
      {
        form: 'shatter',
        count: 46,
        size: [3, 10],
        speed: [22, 70],
        depth: [0.05, 0.6],
        power: [1.4, 4],
        tumble: 0.3,
        spin: 0.12,
        tint: 'both',
      },
      {
        form: 'shatter',
        count: 28,
        size: [16, 74],
        speed: [26, 96],
        depth: [0.2, 0.68],
        power: [1.4, 3.4],
        tumble: 0.14,
        spin: 0.07,
        tint: 'both',
      },
      {
        form: 'shatter',
        count: 3,
        size: [90, 170],
        speed: [80, 150],
        depth: [0.86, 1],
        power: [0.6, 1.6],
        tumble: 0.08,
        spin: 0.05,
        tint: 'main',
      },
      { ...DUST, count: 40 },
    ],
  },
  frost: {
    chroma: 0.9,
    hue: 30,
    layers: [
      { ...HAZE, count: 7 },
      {
        form: 'flake',
        count: 90,
        size: [2.2, 11],
        speed: [10, 52],
        depth: [0.05, 0.85],
        power: [0.9, 3],
        tumble: 0.24,
        spin: 0.06,
        tint: 'both',
      },
      {
        form: 'star',
        count: 16,
        size: [16, 70],
        speed: [8, 36],
        depth: [0.2, 0.6],
        power: [1.2, 3.4],
        tint: 'both',
        twinkle: 0.32,
      },
      { ...DUST, count: 130 },
    ],
  },
  gold: {
    chroma: 0.35,
    hue: 9,
    layers: [
      { ...HAZE, count: 5, power: [0.08, 0.22] },
      {
        form: 'disc',
        count: 18,
        size: [5, 30],
        speed: [18, 64],
        depth: [0.7, 1],
        power: [0.5, 2.2],
        tint: 'both',
      },
      {
        form: 'foil',
        count: 170,
        size: [2, 9.5],
        speed: [8, 46],
        depth: [0.05, 0.8],
        power: [1.4, 4],
        tumble: 0.34,
        spin: 0.1,
        tint: 'both',
      },
      {
        form: 'star',
        count: 7,
        size: [16, 60],
        speed: [8, 30],
        depth: [0.3, 0.6],
        power: [1.6, 4],
        tint: 'main',
        twinkle: 0.3,
      },
      { ...DUST, count: 220, tint: 'both', size: [1.1, 2.8] },
    ],
  },
  bokeh: {
    chroma: 0.55,
    hue: 42,
    layers: [
      { ...HAZE, count: 9, size: [80, 170], tint: 'both' },
      {
        form: 'ring',
        count: 30,
        size: [16, 92],
        speed: [8, 40],
        depth: [0.1, 1],
        power: [0.2, 1.5],
        tint: 'both',
        twinkle: 0.1,
      },
      { ...DUST, count: 26, tint: 'both' },
    ],
  },
  stars: {
    chroma: 0.8,
    hue: 16,
    layers: [
      { ...HAZE, count: 5 },
      {
        form: 'star',
        count: 58,
        size: [12, 110],
        speed: [6, 34],
        depth: [0.2, 0.62],
        power: [1.2, 4],
        tint: 'both',
        twinkle: 0.34,
      },
      { ...DUST, count: 90, tint: 'both' },
    ],
  },
  lightpetals: {
    chroma: 0.75,
    hue: 16,
    layers: [
      { ...HAZE, count: 6 },
      {
        form: 'petal',
        count: 40,
        size: [11, 46],
        speed: [24, 84],
        depth: [0.1, 0.7],
        power: [0.9, 3],
        tumble: 0.14,
        spin: 0.07,
        tint: 'both',
      },
      {
        form: 'petal',
        count: 3,
        size: [70, 110],
        speed: [90, 150],
        depth: [0.88, 1],
        power: [0.4, 1],
        tumble: 0.08,
        spin: 0.05,
        tint: 'main',
      },
      { ...DUST, count: 60 },
    ],
  },
};
/** 對焦在這個距離，離得越遠越糊 */
const FOCUS = 0.42;
/** 一生至少幾秒：太短會一直閃 */
const MIN_LIFE = 5;
export interface Glint {
  form: Form;
  /** 0～1，挑形狀用 */
  variant: number;
  /** 走到一半時的位置與每秒的位移（px） */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 一輪的幾分之幾時出現；一生幾輪（同時看得到的有幾顆） */
  birth: number;
  copies: number;
  size: number;
  /** 糊的半徑（px） */
  blur: number;
  power: number;
  second: boolean;
  /** 色相偏多少：-1～1 */
  hue: number;
  turn: number;
  spin: number;
  flip: number;
  tumble: number;
  sway: number;
  swayRate: number;
  twinkle: number;
}
export interface Pose {
  x: number;
  y: number;
  /** 弧度 */
  turn: number;
  /** 正對鏡頭 1、側面 0 */
  face: number;
  alpha: number;
}
const lerp = (r: Pair, t: number) => r[0] + (r[1] - r[0]) * t;
const ease = (t: number) => {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
};

export function glints(d: WeatherDoc, kind: Light): Glint[] {
  const { width: W, height: H, seconds: T } = d;
  const k = Math.sqrt((W * H) / (1280 * 720));
  const px = k * (d.size / 100);
  const copies = Math.max(1, Math.ceil(MIN_LIFE / T - 1e-9));
  const life = copies * T;
  const aim = (d.angle * Math.PI) / 180;
  const out: Glint[] = [];
  for (const [n, layer] of RECIPES[kind].layers.entries()) {
    const r = createRandom(`glint-${kind}-${n}-${d.seed}`);
    /* 畫面大小不影響顆數：顆粒跟著畫面放大 */
    const total = layer.count * (d.amount / 100);
    /* 顆數算「畫面裡」的：走得快的要從畫面外開始排 */
    for (let seen = 0, guard = 0; seen < total && guard < 4000; guard++) {
      /* 遠的多、近的少 */
      const near = r.next() ** 1.6;
      const depth = lerp(layer.depth, near);
      const size = lerp(layer.size, near) * px * r.range(0.8, 1.2);
      const speed = lerp(layer.speed, near) * k * (d.speed / 100) * r.range(0.75, 1.25);
      const a = aim + r.signed() * 0.42;
      const [vx, vy] = [Math.sin(a) * speed, -Math.cos(a) * speed];
      const [ex, ey] = [(Math.abs(vx) * life) / 2 + size, (Math.abs(vy) * life) / 2 + size];
      const far = Math.abs(depth - FOCUS);
      const share = (W * H) / ((W + 2 * ex) * (H + 2 * ey));
      const glint: Glint = {
        form: layer.form,
        variant: r.next(),
        x: r.range(-ex, W + ex),
        y: r.range(-ey, H + ey),
        vx,
        vy,
        birth: r.next(),
        copies,
        size,
        blur: layer.form === 'dot' ? 0 : (d.dof / 100) * k * (depth > FOCUS ? 130 : 9) * far ** 1.7,
        power: lerp(layer.power, r.next() ** 1.5),
        second: layer.tint === 'both' ? r.next() < 0.5 : layer.tint === 'second',
        hue: r.signed(),
        /* 碎片大多順著同一個斜角，看起來才像同一陣光 */
        turn:
          layer.form === 'star'
            ? 0
            : layer.form === 'shard'
              ? 0.75 + r.signed() * 0.8
              : r.next() * 7,
        spin: (layer.spin ?? 0) * r.signed() * Math.PI * 2 * (d.speed / 100),
        flip: r.next(),
        tumble: (layer.tumble ?? 0) * r.range(0.5, 1.4) * (d.speed / 100),
        sway: (4 + 16 * near) * px * r.next(),
        swayRate: r.range(0.05, 0.16),
        twinkle: (layer.twinkle ?? 0) * r.range(0.6, 1.5),
      };
      /* 最後不滿一顆的部分用機率決定，很少的那種才不會每次都多一顆 */
      if (total - seen < share && r.next() > (total - seen) / share) break;
      seen += share;
      out.push(glint);
    }
  }
  return out;
}
/** 一輪的第 t 秒，第 j 顆的樣子（0 ≤ j < copies） */
export function poseAt(g: Glint, j: number, t: number, T: number): Pose {
  const lap = t / T - g.birth;
  const age = (lap - Math.floor(lap + 1e-9) + j) * T;
  const life = g.copies * T;
  const u = age / life;
  const wave = Math.sin(Math.PI * 2 * (g.swayRate * age + g.flip));
  const blink = g.twinkle ? 0.5 + 0.5 * Math.sin(Math.PI * 2 * (g.twinkle * age + g.flip)) : 1;
  return {
    x: g.x + g.vx * (age - life / 2) + (g.vy ? g.sway * wave : 0),
    y: g.y + g.vy * (age - life / 2) + g.sway * 0.4 * wave,
    turn: g.turn + g.spin * age,
    face: g.tumble ? Math.abs(Math.cos(Math.PI * 2 * (g.flip + g.tumble * age))) : 1,
    alpha: ease(u / 0.18) * ease((1 - u) / 0.18) * (0.12 + 0.88 * blink ** 1.5),
  };
}
