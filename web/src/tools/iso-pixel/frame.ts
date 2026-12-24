/** 每一格重畫會動的：水、瀑布、火、煙、下雨下雪。全部照進度 0～1 走，頭尾接得起來 */
import { hash, type Rgb, rgbOf } from './paint';
import { bayer, type Rendered } from './render';

export const FPS = 8;
export type Weather = 'none' | 'petals' | 'leaves' | 'snow' | 'rain' | 'fireflies';
export interface FrameOptions {
  /** 一輪幾格 */
  frames: number;
  weather: Weather;
  amount: number;
  time: 'day' | 'dusk' | 'night';
  /** null＝透明 */
  back: string | null;
  seconds: number;
}
const WATER = ['#2f7088', '#3f87a0', '#57a3b5', '#82c4cb', '#c9ecea', '#f2fbf8'].map(rgbOf);
const FLAME = ['#c8422c', '#f07a2a', '#ffb93f', '#fff0a6'].map(rgbOf);
const mod = (a: number, b: number) => ((a % b) + b) % b;

export function drawFrame(r: Rendered, frame: number, o: FrameOptions): Uint8ClampedArray {
  const { width: w, height: h } = r;
  const out = new Uint8ClampedArray(r.rgba);
  const p = frame / o.frames;
  const turn = p * Math.PI * 2;
  if (o.back) {
    const c = rgbOf(o.back);
    for (let i = 0; i < w * h; i++)
      if (!out[i * 4 + 3]) {
        out[i * 4] = c[0];
        out[i * 4 + 1] = c[1];
        out[i * 4 + 2] = c[2];
        out[i * 4 + 3] = 255;
      }
  }
  const put = (x: number, y: number, c: Rgb, alpha = 1) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    if (alpha < 1 && out[i + 3])
      for (let k = 0; k < 3; k++) out[i + k]! += (c[k]! - out[i + k]!) * alpha;
    else {
      out[i] = c[0];
      out[i + 1] = c[1];
      out[i + 2] = c[2];
      out[i + 3] = 255;
    }
  };
  const q = r.water;
  /* 一輪往下流幾次（40 像素一個循環） */
  const drop = Math.max(1, Math.round(o.seconds * 1.4)) * 40;
  for (let j = 0; j < q.at.length; j++) {
    const at = q.at[j]!;
    const px = at % w;
    const py = (at / w) | 0;
    const u = q.u[j]!;
    const v = q.v[j]!;
    let c: number;
    if (q.kind[j]) {
      const col = Math.floor(u * 16);
      const up = v * 20;
      const fast = hash(col, 1, 7) > 0.5 ? drop : drop / 2;
      const k =
        mod(Math.floor((up + p * fast + hash(col, 2, 9) * 40) / 3), Math.round(40 / 3) + 0.0001) |
        0;
      const a = hash(
        col >> 1,
        Math.floor(mod(up + p * fast + hash(col >> 1, 4, 9) * 40, 40) / 5),
        13,
      );
      const foam = 2.5 + Math.sin(col * 0.9 + turn * 3) * 1.5 + hash(col, 5, 1) * 2;
      c = up < foam ? 5 : a > 0.66 ? 5 : a > 0.42 ? 4 : a > 0.16 ? 3 : 2;
      void k;
    } else {
      const d = q.shore[j]!;
      const wave = Math.sin((u + v) * 3.1 + turn) * 0.035 + Math.sin((u - v) * 4.3 - turn) * 0.03;
      const ring = 0.3 + Math.sin(turn + (u - v) * 0.7) * 0.07;
      const deep = d > 1.4 + wave * 3 + bayer(px, py) * 0.5 ? 0 : d > 0.62 + wave * 2 ? 1 : 2;
      c = deep;
      if (d < 0.1 + wave) c = 5;
      else if (Math.abs(d - ring - wave) < 0.032) c = 4;
      else {
        /* 水面的反光：一小段一小段橫線，亮一下就換地方 */
        const cw = 14;
        const row = py >> 2;
        const sx = px + Math.floor(hash(row, 3, 5) * cw);
        const cell = Math.floor(sx / cw);
        const life = mod(p + hash(cell, row, 17), 1);
        const len = 3 + hash(cell, row, 19) * 7;
        const grow = Math.min(1, life * 7, (0.42 - life) * 7);
        const mid = mod(sx, cw) - cw / 2;
        if (
          (py & 3) === 1 &&
          hash(cell, row, 23) > 0.5 &&
          life < 0.42 &&
          Math.abs(mid) < (len / 2) * grow
        )
          c = Math.min(4, deep + 2);
        else if (Math.sin(u * 5.2 + v * 2.1 + turn) + Math.sin(v * 6.3 - u * 1.7 - turn * 2) > 1.55)
          c = deep + 1;
      }
    }
    const e = WATER[c]!;
    for (let k = 0; k < 3; k++) out[at * 4 + k] = (e[k]! * q.light[j * 3 + k]!) / 128;
  }
  const seen = (x: number, y: number, z: number) =>
    x >= 0 && y >= 0 && x < w && y < h && r.depth[y * w + x]! <= z + 0.3;
  r.fires.forEach((f, n) => {
    const s = f.size;
    if (f.kind === 'fire') {
      const tall = Math.max(3, Math.round(9 * s));
      const wide = Math.max(1, 3.2 * s);
      for (let y = 0; y < tall; y++) {
        const k = y / tall;
        const sway = Math.round(Math.sin(turn * 4 + n + k * 4) * k * 1.6 * s);
        const flick = 0.72 + 0.28 * Math.sin(turn * 6 + n * 2.1 + y * 0.9);
        const half = wide * (k < 0.25 ? 0.7 + k * 1.2 : 1 - (k - 0.25) * 1.25) * flick;
        for (let x = -Math.ceil(wide); x <= Math.ceil(wide); x++) {
          const d = Math.abs(x) / Math.max(0.4, half);
          if (d > 1) continue;
          const heat = (1 - d) * 0.75 + (1 - k) * 0.6;
          const c = FLAME[heat > 0.95 ? 3 : heat > 0.6 ? 2 : heat > 0.32 ? 1 : 0]!;
          const [qx, qy] = [f.px + x + sway, f.py - y];
          if (seen(qx, qy, f.z + y / 20)) put(qx, qy, c);
        }
      }
    } else if (f.kind === 'smoke') {
      const c = rgbOf(o.time === 'night' ? '#6a7088' : '#e6e2da');
      for (let k = 0; k < 4; k++) {
        const life = mod(p + k / 4, 1);
        const rad = 1.5 + life * 3.6;
        const cx = f.px + Math.sin(life * 5 + n) * 2.5 + life * 7;
        const cy = f.py - 2 - life * 26;
        for (let y = -5; y <= 5; y++)
          for (let x = -5; x <= 5; x++) {
            if (x * x + y * y > rad * rad) continue;
            const [qx, qy] = [Math.round(cx + x), Math.round(cy + y)];
            if (bayer(qx, qy) > 1.15 - life) continue;
            if (seen(qx, qy, f.z + (f.py - qy) / 20)) put(qx, qy, c, 0.75);
          }
      }
    } else {
      const spray = f.kind === 'spray';
      const c = rgbOf(spray ? '#eafaf8' : '#ffffff');
      for (let k = 0; k < (spray ? 26 : 6); k++) {
        const life = mod(p * 3 + hash(k, n, 31), 1);
        const a = hash(k, n, 37) * 6.283;
        const far = spray ? life * 13 * s : 4;
        const x = Math.round(f.px + Math.cos(a) * far);
        const y = Math.round(
          f.py +
            Math.sin(a) * far * 0.5 -
            (spray ? (4 * life * (1 - life) * 14 - life * 13) * s : life * 12 * s),
        );
        if (seen(x, y, f.z + 0.6)) put(x, y, c, spray ? 0.9 : 1 - life);
      }
    }
  });
  weather(o, w, h, p, put);
  return out;
}
function weather(
  o: FrameOptions,
  w: number,
  h: number,
  p: number,
  put: (x: number, y: number, c: Rgb, a?: number) => void,
): void {
  if (o.weather === 'none' || !o.amount) return;
  const area = (w * h) / 100_000;
  const many = (o.amount / 50) * area;
  const turn = p * Math.PI * 2;
  if (o.weather === 'rain') {
    const c = rgbOf('#d5e8f2');
    for (let k = 0; k < many * 55; k++) {
      const laps = Math.max(1, Math.round(o.seconds * (1.1 + hash(k, 1, 41) * 0.5)));
      const tall = h + 30;
      const y = mod(hash(k, 2, 43) * tall + p * laps * tall, tall) - 15;
      const x = mod(hash(k, 3, 47) * (w + 60) - y * 0.22, w + 60) - 30;
      for (let i = 0; i < 7; i++) put(Math.round(x + i * 0.22), Math.round(y - i), c, 0.5);
    }
    return;
  }
  if (o.weather === 'fireflies') {
    for (let k = 0; k < many * 12; k++) {
      const a = hash(k, 1, 53) * 6.283;
      const x = Math.round(hash(k, 2, 59) * w + Math.sin(turn + a) * 9);
      const y = Math.round(hash(k, 3, 61) * h + Math.sin(turn * 2 + a) * 5);
      const on = Math.sin(turn * (1 + (k % 2)) + a * 3);
      if (on < -0.1) continue;
      const c = rgbOf(on > 0.6 ? '#fffbc0' : '#cfe86a');
      put(x, y, c);
      if (on > 0.4)
        for (const [i, j] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          put(x + i, y + j, rgbOf('#d8ec7a'), 0.45);
    }
    return;
  }
  const colors = (
    o.weather === 'snow'
      ? ['#ffffff', '#eef5fa']
      : o.weather === 'petals'
        ? ['#f6c3d2', '#eea3bb', '#fbe3ea']
        : ['#d0803c', '#b9552f', '#e0b04a']
  ).map(rgbOf);
  for (let k = 0; k < many * (o.weather === 'snow' ? 42 : 20); k++) {
    const laps = Math.max(1, Math.round(o.seconds * (0.22 + hash(k, 1, 67) * 0.2)));
    const tall = h + 20;
    const y = mod(hash(k, 2, 71) * tall + p * laps * tall, tall) - 10;
    const a = hash(k, 3, 73) * 6.283;
    const x =
      mod(
        hash(k, 4, 79) * (w + 40) +
          Math.sin(turn * 2 + a) * 7 +
          (o.weather === 'snow' ? 0 : y * 0.3),
        w + 40,
      ) - 20;
    const c = colors[k % colors.length]!;
    const [qx, qy] = [Math.round(x), Math.round(y)];
    put(qx, qy, c);
    if (o.weather !== 'snow' || k % 3 === 0)
      put(qx + (Math.sin(turn * 3 + a) > 0 ? 1 : 0), qy + 1, c);
    if (o.weather !== 'snow') put(qx + 1, qy, c);
  }
}
