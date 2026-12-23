/**
 * 一格畫面的圖形清單：把「在哪裡放什麼」收集成三種圖層，交給 renderer 著色。純計算，不碰瀏覽器。
 *   lump   有立體感的團塊（煙、岩石、爆炸的火球）
 *   liquid 會黏在一起的流體（火、水、能量）
 *   ink    平塗的銳利圖形（閃光、線、環）
 * 改寫自 koukaniFX（852wa，Apache-2.0）的 fx-lib.js。
 */
import {
  abs,
  atan2,
  clamp,
  cos,
  each,
  floor,
  hypot,
  lerp,
  line,
  max,
  PI,
  type Point,
  polar,
  type Rand,
  rush,
  sin,
  TAU,
} from './math';
import { CORE, DARK, LIGHT, type Look, MID, type Rgb, type Tone } from './types';

export const BLOB_STRIDE = 9;
export const INK_STRIDE = 10;
/** 流體的三種著色 */
export type LiquidStyle = 'fire' | 'energy' | 'water';
export interface LumpLayer {
  kind: 'lump';
  /** true＝會從火的顏色冷卻成煙；false＝一直是同一種材質 */
  burning: boolean;
  /** 爆炸的中心：靠近這裡的面比較亮 */
  light: Point;
  data: number[];
}
export interface LiquidLayer {
  kind: 'liquid';
  style: LiquidStyle;
  /** 往上流的紋路一輪重複幾次（循環的火才接得起來） */
  period: number;
  breakup: number;
  /** 紋路流動的時間 */
  time: number;
  data: number[];
}
export interface InkLayer {
  kind: 'ink';
  data: number[];
}
export interface WipeLayer {
  kind: 'wipe';
  uniforms: Record<string, number | readonly number[]>;
}
export interface FlameLayer {
  kind: 'flame';
  uniforms: Record<string, number | readonly number[]>;
}
export type Layer = LumpLayer | LiquidLayer | InkLayer | WipeLayer | FlameLayer;

/** 由外到內四層：越外面越暗、越粗 */
export type Nest = readonly (readonly [width: number, tone: Tone])[];
export const GLOWING: Nest = [
  [1.6, DARK],
  [1.15, MID],
  [0.72, LIGHT],
  [0.36, CORE],
];

export interface Placement {
  look: Look;
  /** 進度，給旋轉與扭轉用 */
  t: number;
  loop: boolean;
  aspect: number;
  scale?: number;
  x?: number;
  y?: number;
}

export class Scene {
  readonly layers: Layer[] = [];
  /** 畫面座標 = 這裡的座標 × scale */
  readonly scale: number;
  readonly aspect: number;
  readonly #look: Look;
  readonly #t: number;
  readonly #ox: number;
  readonly #oy: number;
  readonly #sx: number;
  readonly #turn: number;
  readonly #twist: number;
  readonly #rise: number;
  readonly #tones: readonly Rgb[];

  constructor(p: Placement, tones: readonly Rgb[], layers: Layer[] = []) {
    const { look, t, loop } = p;
    this.layers = layers;
    this.#look = look;
    this.#t = t;
    this.#tones = tones;
    this.aspect = p.aspect;
    this.scale = (0.42 + look.size * 0.84) * (p.scale ?? 1);
    this.#ox = p.x ?? 0;
    this.#oy = p.y ?? 0;
    this.#sx = 2 ** (look.stretch * 0.9);
    /* 循環的特效轉整數圈才接得起來 */
    const spin = loop ? Math.round(look.spin * 2) * TAU * t : look.spin * PI * 1.5 * rush(t, 2);
    this.#turn = look.angle * PI + spin;
    this.#twist = look.twist * 1.7 * (loop ? 1 : 0.35 + 0.65 * t);
    this.#rise = loop ? 0 : look.lift * t * t * 0.8;
  }
  /** 在這裡的座標裡，走多遠才會碰到畫面外 */
  get reach(): number {
    return (hypot(max(1, this.aspect), 1) * 1.18) / this.scale;
  }
  #angleAt(x: number, y: number): number {
    return this.#twist ? this.#turn + this.#twist * hypot(x * this.#sx, y / this.#sx) : this.#turn;
  }
  place(x: number, y: number): Point {
    const a = this.#angleAt(x, y);
    const c = cos(a);
    const s = sin(a);
    const u = x * this.#sx;
    const v = y / this.#sx;
    return [
      (u * c - v * s) * this.scale + this.#ox,
      (u * s + v * c + this.#rise) * this.scale + this.#oy,
    ];
  }
  /** 一顆橢圓；太小就不放 */
  #blob(data: number[], x: number, y: number, rx: number, ry: number, rot: number, rest: number[]) {
    if (rx < 0.002 || ry < 0.002) return;
    const [u, v] = this.place(x, y);
    const k = this.scale;
    data.push(u, v, rx * k, ry * k, rot + this.#angleAt(x, y), ...rest);
  }

  lumps(opts: { burning?: boolean; light?: Point } = {}): LumpBrush {
    const layer: LumpLayer = {
      kind: 'lump',
      burning: opts.burning ?? false,
      light: opts.light ? this.place(...opts.light) : [0, -0.2],
      data: [],
    };
    this.layers.push(layer);
    return new LumpBrush((x, y, rx, ry, rot, rest) =>
      this.#blob(layer.data, x, y, rx, ry, rot, rest),
    );
  }
  liquid(
    style: LiquidStyle,
    opts: { period?: number; breakup?: number; time?: number } = {},
  ): LiquidBrush {
    const layer: LiquidLayer = {
      kind: 'liquid',
      style,
      period: opts.period ?? 4,
      breakup: opts.breakup ?? 0,
      time: opts.time ?? this.#t,
      data: [],
    };
    this.layers.push(layer);
    return (x, y, rx, ry, rot = 0, weight = 1, life = 0) =>
      this.#blob(layer.data, x, y, rx, ry, rot, [0, weight, life, 0]);
  }
  ink(): InkBrush {
    const layer: InkLayer = { kind: 'ink', data: [] };
    this.layers.push(layer);
    return new InkBrush(layer.data, (p) => this.place(p[0], p[1]), this.#tones, this.#look.line);
  }
  wipe(uniforms: WipeLayer['uniforms']): void {
    this.layers.push({ kind: 'wipe', uniforms });
  }
  flame(uniforms: FlameLayer['uniforms']): void {
    this.layers.push({ kind: 'flame', uniforms });
  }
}

/** 流體的一滴：weight 越大越亮，life 越大越容易被撕開 */
export type LiquidBrush = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot?: number,
  weight?: number,
  life?: number,
) => void;

export interface Puff {
  /** 前後順序：大的在前面 */
  depth?: number;
  /** 熱度：1.1 以上是白的，0.4 以下就冷成煙 */
  heat?: number;
  /** 0＝完整，1＝已經散掉 */
  gone?: number;
  roll?: number;
  bumps?: number;
}
export class LumpBrush {
  readonly #put: (x: number, y: number, rx: number, ry: number, rot: number, r: number[]) => void;
  constructor(
    put: (x: number, y: number, rx: number, ry: number, rot: number, r: number[]) => void,
  ) {
    this.#put = put;
  }
  ball(
    x: number,
    y: number,
    rx: number,
    ry: number,
    o: { rot?: number; depth?: number; heat?: number; gone?: number; seed?: number } = {},
  ): void {
    const gone = clamp(o.gone ?? 0);
    if (gone < 1)
      this.#put(x, y, rx, ry, o.rot ?? 0, [o.depth ?? 0, o.heat ?? 0, gone, o.seed ?? 0]);
  }
  /** 一團煙：一顆大的，外面長出一圈小的 */
  puff(rand: Rand, id: number, x: number, y: number, r: number, o: Puff = {}): void {
    const { depth = 0, heat = 0, gone = 0, roll = 0, bumps = 6 } = o;
    if (gone >= 1) return;
    this.ball(x, y, r, r, { rot: rand(id, 90) * TAU, depth, heat, gone, seed: rand(id, 91) });
    each(bumps, (j) => {
      const k = id * 31 + j;
      const [bx, by] = polar(
        (j / bumps) * TAU + rand(id, 92) * TAU + roll,
        r * (0.66 + 0.22 * rand(k, 94)),
        x,
        y,
      );
      const br = r * (0.36 + 0.3 * rand(k, 93));
      this.ball(bx, by, br, br, {
        depth: depth + (rand(k, 95) - 0.62) * r * 0.9,
        heat: heat + (rand(k, 96) - 0.5) * 0.12,
        /* 外圍先散掉 */
        gone: gone > 0 ? gone + 0.12 : 0,
        seed: rand(k, 97),
      });
    });
  }
}

export interface InkStyle {
  /** 0＝實心，1＝被侵蝕光 */
  cut?: number;
  seed?: number;
}
type Width = number | ((u: number) => number);
const widthAt = (w: Width, u: number): number => (typeof w === 'number' ? w : w(u));

export class InkBrush {
  readonly #data: number[];
  readonly #place: (p: Point) => Point;
  readonly #tones: readonly Rgb[];
  /** 線的粗細設定（結晶的外框用） */
  readonly lineWidth: number;
  constructor(
    data: number[],
    place: (p: Point) => Point,
    tones: readonly Rgb[],
    lineWidth: number,
  ) {
    this.#data = data;
    this.#place = place;
    this.#tones = tones;
    this.lineWidth = lineWidth;
  }
  /** 填滿兩條邊線之間 */
  band(a: readonly Point[], b: readonly Point[], tone: Tone, style: InkStyle = {}): void {
    const n = a.length - 1;
    const c = this.#tones[tone]!;
    const { cut = 0, seed = 0 } = style;
    const A = a.map(this.#place);
    const B = b.map(this.#place);
    const vertex = (p: Point, u: number, side: number) =>
      this.#data.push(p[0], p[1], u, side, c[0], c[1], c[2], 1, cut, seed);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const v = (i + 1) / n;
      vertex(A[i]!, u, 1);
      vertex(B[i]!, u, -1);
      vertex(A[i + 1]!, v, 1);
      vertex(A[i + 1]!, v, 1);
      vertex(B[i]!, u, -1);
      vertex(B[i + 1]!, v, -1);
    }
  }
  /** 沿著折線畫；width 是半寬 */
  stroke(pts: readonly Point[], width: Width, tone: Tone, style?: InkStyle): void {
    const n = pts.length;
    if (n < 2) return;
    const a: Point[] = [];
    const b: Point[] = [];
    pts.forEach((p, i) => {
      const from = pts[max(0, i - 1)]!;
      const to = pts[Math.min(n - 1, i + 1)]!;
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const k = widthAt(width, i / (n - 1)) / (hypot(dx, dy) || 1);
      a.push([p[0] - dy * k, p[1] + dx * k]);
      b.push([p[0] + dy * k, p[1] - dx * k]);
    });
    this.band(a, b, tone, style);
  }
  /** 同一條線疊幾層，外暗內亮 */
  nested(
    pts: readonly Point[],
    width: (u: number) => number,
    nest: Nest,
    style: (tone: Tone) => InkStyle = () => ({}),
  ): void {
    for (const [k, tone] of nest) this.stroke(pts, (u) => width(u) * k, tone, style(tone));
  }
  /** 從 (x, y) 往 angle 方向的針，belly 是最粗的位置 */
  needle(
    x: number,
    y: number,
    angle: number,
    from: number,
    to: number,
    width: number,
    tone: Tone,
    belly = 0.25,
    style?: InkStyle,
  ): void {
    if (to <= from || width <= 0) return;
    this.stroke(
      line(8, (u) => polar(angle, lerp(from, to, u), x, y)),
      (u) => width * (u < belly ? u / belly : ((1 - u) / (1 - belly)) ** 1.15),
      tone,
      style,
    );
  }
  /** 橢圓環（或一段弧）；width 往內長 */
  ring(
    x: number,
    y: number,
    rx: number,
    ry: number,
    width: Width,
    tone: Tone,
    style?: InkStyle & { from?: number; to?: number },
  ): void {
    if (rx < 0.001) return;
    const { from = 0, to = TAU } = style ?? {};
    const edge = (inset: (u: number) => number) =>
      line(72, (u) => {
        const a = lerp(from, to, u);
        const w = inset(u);
        return [x + cos(a) * max(0, rx - w), y + sin(a) * max(0, ry - (w * ry) / rx)];
      });
    this.band(
      edge(() => 0),
      edge((u) => widthAt(width, u)),
      tone,
      style,
    );
  }
  /** 不規則的多角光；valley 是凹下去的比例 */
  burst(
    rand: Rand,
    x: number,
    y: number,
    r: number,
    points: number,
    shape: number,
    tone: Tone,
    valley = 0.45,
  ): void {
    const n = points * 2;
    const rim = line(n, (_, i) => {
      const j = i % n;
      const len =
        j % 2 ? valley * (0.8 + 0.4 * rand(j, shape + 1)) : 0.65 + 0.7 * rand(j, shape + 2);
      return polar((j / n) * TAU + (rand(j, shape) - 0.5) * 0.25, r * len, x, y);
    });
    this.band(
      rim,
      rim.map(() => [x, y] as const),
      tone,
    );
  }
  /** 圓點 */
  dot(x: number, y: number, r: number, tone: Tone): void {
    const rim = line(20, (u) => polar(u * TAU, r, x, y));
    this.band(
      rim,
      rim.map(() => [x, y] as const),
      tone,
    );
  }
  /** 十字的閃光；tall 是上下比左右長多少 */
  glint(x: number, y: number, r: number, tone: Tone, tall = 1.7, thick = 0.18, turn = 0): void {
    for (let i = 0; i < 4; i++)
      this.needle(x, y, turn + (i * PI) / 2, 0, r * (i % 2 ? tall : 1), r * thick, tone, 0);
  }
  /** 閃電：從 a 到 b 一直對半折 */
  static fork(rand: Rand, a: Point, b: Point, use: number, jag: number, depth = 5): Point[] {
    let pts: Point[] = [a, b];
    for (let d = 0; d < depth; d++) {
      const next: Point[] = [pts[0]!];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1]!;
        const q = pts[i]!;
        const at = 0.38 + 0.24 * rand(i + d * 50, use + 1);
        const off = (rand(i + d * 50, use) - 0.5) * jag * 2;
        next.push(
          [lerp(p[0], q[0], at) - (q[1] - p[1]) * off, lerp(p[1], q[1], at) + (q[0] - p[0]) * off],
          q,
        );
      }
      pts = next;
    }
    return pts;
  }
}

/** 折線上 0～1 的位置 */
export function along(pts: readonly Point[], u: number): Point {
  const x = clamp(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, floor(x));
  const a = pts[i]!;
  const b = pts[i + 1]!;
  return [lerp(a[0], b[0], x - i), lerp(a[1], b[1], x - i)];
}
export const heading = (a: Point, b: Point): number => atan2(b[1] - a[1], b[0] - a[0]);
export const side = (i: number): 1 | -1 => (abs(i) % 2 ? 1 : -1);
