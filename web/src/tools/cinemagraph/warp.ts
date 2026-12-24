/** 把圖自己的像素推來推去的動作：水面、流動、搖擺、呼吸、火焰。範圍的邊不動，所以接得回原本的圖。 */
import type { Layer } from '@/core/vector/stage';
import { type Area, type Ctx, ctxOf, depthOf, halo, type Plate, sheet } from './area';
import type { Spot } from './model';
import { clamp, cycles, DEG, ease, fract, TAU, wobble } from './rules';

/** 每一格：(x, y) 該從哪裡拿顏色（位移）、亮度乘多少；寫進 o[i]、o[i+1]、o[i+2] */
type Field = (x: number, y: number, o: Float32Array, i: number) => void;

class Warp {
  private readonly img: ImageData;
  private readonly layer: Layer;
  private readonly grid: Float32Array;
  private readonly gw: number;
  private readonly gh: number;
  constructor(
    private readonly plate: Plate,
    readonly a: Area,
    private readonly depth: Float32Array,
    private readonly step: number,
  ) {
    this.layer = sheet(a.w, a.h);
    this.img = ctxOf(this.layer).createImageData(a.w, a.h);
    this.gw = Math.ceil(a.w / step) + 2;
    this.gh = Math.ceil(a.h / step) + 2;
    this.grid = new Float32Array(this.gw * this.gh * 3);
  }
  /** 位移先算稀疏的格點，中間用內插 */
  private spread(field: Field): void {
    const { a, step, gw, gh, grid } = this;
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) field(a.x + i * step, a.y + j * step, grid, (j * gw + i) * 3);
  }
  /** mixes：同一個位移乘上幾個不同的倍數，各佔幾成（流動的兩張疊在一起） */
  paint(out: Ctx, field: Field, mixes: readonly (readonly [number, number])[] = [[1, 1]]): void {
    this.spread(field);
    const { a, step, gw, grid, depth, img } = this;
    const { W, H, rgba: src, opaque } = this.plate;
    const to = img.data;
    const mx = W - 1.001;
    const my = H - 1.001;
    const { alpha } = a;
    const row = W * 4;
    const down = gw * 3;
    /* 每格要跑幾十萬個像素：這一圈裡不建立物件、不呼叫函式 */
    for (let j = 0; j < a.h; j++) {
      const j0 = Math.floor(j / step);
      const fy = j / step - j0;
      for (let i = 0; i < a.w; i++) {
        const k = j * a.w + i;
        const m = alpha[k]!;
        if (!m) continue;
        const o = k * 4;
        const i0 = (i / step) | 0;
        const fx = i / step - i0;
        const p = (j0 * gw + i0) * 3;
        const q = p + down;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        const f = depth[k]!;
        const dx = (grid[p]! * w00 + grid[p + 3]! * w10 + grid[q]! * w01 + grid[q + 3]! * w11) * f;
        const dy =
          (grid[p + 1]! * w00 + grid[p + 4]! * w10 + grid[q + 1]! * w01 + grid[q + 4]! * w11) * f;
        const gain =
          1 +
          (grid[p + 2]! * w00 + grid[p + 5]! * w10 + grid[q + 2]! * w01 + grid[q + 5]! * w11) * f;
        let r = 0;
        let g = 0;
        let b = 0;
        let al = 0;
        for (let c = 0; c < mixes.length; c++) {
          const by = mixes[c]![0];
          const share = mixes[c]![1];
          let sx = a.x + i + dx * by;
          let sy = a.y + j + dy * by;
          sx = sx < 0 ? 0 : sx > mx ? mx : sx;
          sy = sy < 0 ? 0 : sy > my ? my : sy;
          const x0 = sx | 0;
          const y0 = sy | 0;
          const u = sx - x0;
          const v = sy - y0;
          const s = (y0 * W + x0) * 4;
          const n = s + row;
          const a0 = (1 - u) * (1 - v) * share;
          const a1 = u * (1 - v) * share;
          const a2 = (1 - u) * v * share;
          const a3 = u * v * share;
          r += src[s]! * a0 + src[s + 4]! * a1 + src[n]! * a2 + src[n + 4]! * a3;
          g += src[s + 1]! * a0 + src[s + 5]! * a1 + src[n + 1]! * a2 + src[n + 5]! * a3;
          b += src[s + 2]! * a0 + src[s + 6]! * a1 + src[n + 2]! * a2 + src[n + 6]! * a3;
          if (!opaque)
            al += src[s + 3]! * a0 + src[s + 7]! * a1 + src[n + 3]! * a2 + src[n + 7]! * a3;
        }
        to[o] = r * gain;
        to[o + 1] = g * gain;
        to[o + 2] = b * gain;
        to[o + 3] = opaque ? m : (al * m) / 255;
      }
    }
    ctxOf(this.layer).putImageData(img, 0, 0);
    out.save();
    if (!opaque) {
      /* 透明的圖要先把原本的挖掉，不然會留下兩個影子 */
      out.globalCompositeOperation = 'destination-out';
      out.drawImage(a.mask, a.x, a.y);
      out.globalCompositeOperation = 'lighter';
    }
    out.drawImage(this.layer, a.x, a.y);
    out.restore();
  }
}
export type Paint = (out: Ctx, t: number) => void;

const least = (a: Area) => Math.min(a.w, a.h);

export function water(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const warp = new Warp(plate, a, depthOf(a, Math.min(U * 0.03, least(a) * 0.2)), 6);
  const { amount, speed, size, depth, shine } = s.n as Record<string, number>;
  const long = U * (0.02 + 0.0016 * size!);
  const far = U * 0.00016 * amount!;
  const n = cycles(0.1 + speed! * 0.012, T);
  const near = depth! / 100;
  return (out, t) => {
    const w = (t / T) * TAU;
    warp.paint(out, (x, y, o, i) => {
      const v = clamp((y - a.y) / a.h, 0, 1);
      /* 遠的（上面）波細、推得少 */
      const k = 1 - near * 0.8 * (1 - v);
      const py = (Math.log(1 + (v * near * 6) / 1) / (near * 6 || 1)) * 1.6;
      const yy = ((near > 0.02 ? py : v) * a.h * TAU) / long;
      const xx = ((x - a.x) * TAU) / (long * 3.2 * k);
      const s1 = Math.sin(yy * 2 - w * n + Math.sin(xx + w * n) * 0.9);
      const s2 = Math.sin(yy * 3.3 + xx * 1.4 + w * (n + 1));
      const s3 = Math.sin(yy * 1.1 - xx * 0.8 - w * (n * 2 + 1));
      o[i] = far * k * (s1 + s2 * 0.6 + s3 * 0.5);
      o[i + 1] = far * k * 0.5 * (s2 - s3 * 0.6);
      /* 反光是橫的、細細一條 */
      const peak =
        Math.sin(yy * 3.7 + xx * 0.55 - w * (n + 1)) + Math.sin(yy * 2.9 - xx * 0.8 + w * n);
      o[i + 2] = (shine! / 100) * k * (peak > 0.9 ? (peak - 0.9) * 0.75 : peak < -1.2 ? -0.1 : 0);
    });
  };
}

export function flow(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const warp = new Warp(plate, a, depthOf(a, Math.min(U * 0.05, least(a) * 0.3)), 16);
  const { angle, amount, speed } = s.n as Record<string, number>;
  const far = U * (0.01 + 0.0016 * amount!);
  const n = cycles(0.04 + speed! * 0.006, T);
  const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2];
  const [ax, ay] = [Math.cos(angle! * DEG) * far, Math.sin(angle! * DEG) * far];
  const half = Math.hypot(a.w, a.h) / 2;
  const field: Field = (x, y, o, i) => {
    if (s.style === 'line') {
      o[i] = -ax;
      o[i + 1] = -ay;
    } else {
      const k = ((s.style === 'out' ? -1 : 1) * far) / half;
      o[i] = (x - cx) * k;
      o[i + 1] = (y - cy) * k;
    }
    o[i + 2] = 0;
  };
  return (out, t) => {
    const p = fract((t / T) * n);
    const q = fract(p + 0.5);
    const share = 1 - Math.abs(2 * p - 1);
    warp.paint(out, field, [
      [p - 0.5, share],
      [q - 0.5, 1 - share],
    ]);
  };
}

export function sway(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const warp = new Warp(plate, a, depthOf(a, least(a) * 0.22), 6);
  const { amount, speed, wave, gust } = s.n as Record<string, number>;
  const n = cycles(0.08 + speed! * 0.009, T);
  const far = Math.min(U * 0.0006 * amount!, least(a) * 0.004 * amount!);
  const lag = (wave! / 100) * 5;
  const upright = s.style === 'top' || s.style === 'bottom' || s.style === 'none';
  return (out, t) => {
    const u = t / T;
    const w = u * TAU;
    const wind = 1 + (gust! / 100) * 0.7 * wobble(u, 1, s.seed + 5);
    const lean = (gust! / 100) * 0.5 * wobble(u, 1, s.seed + 9);
    warp.paint(out, (x, y, o, i) => {
      const [px, py] = [clamp((x - a.x) / a.w, 0, 1), clamp((y - a.y) / a.h, 0, 1)];
      const h =
        s.style === 'top'
          ? py
          : s.style === 'bottom'
            ? 1 - py
            : s.style === 'left'
              ? px
              : s.style === 'right'
                ? 1 - px
                : 1;
      const across = upright ? px : py;
      const along = s.style === 'none' ? py : h;
      const d =
        -far *
        h ** 1.3 *
        (wind * Math.sin(w * n - along * lag - across * lag * 0.35) +
          0.35 * Math.sin(w * (n * 2 + 1) - along * lag * 1.7 + across * 2) +
          lean);
      o[i] = upright ? d : d * 0.15;
      o[i + 1] = upright ? Math.abs(d) * 0.12 * (s.style === 'bottom' ? -1 : 1) : d;
      o[i + 2] = 0;
    });
  };
}

export function breathe(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const warp = new Warp(plate, a, depthOf(a, least(a) * 0.45), 10);
  const { amount, every, angle } = s.n as Record<string, number>;
  const far = Math.min(U * 0.0003, least(a) * 0.0014) * amount!;
  const n = cycles(1 / every!, T);
  const [ax, ay] = [Math.cos(angle! * DEG), Math.sin(angle! * DEG)];
  return (out, t) => {
    /* 吸得快、吐得慢 */
    const p = fract((t / T) * n);
    const lift = p < 0.42 ? ease(p / 0.42) : 1 - ease((p - 0.42) / 0.58);
    warp.paint(out, (_x, _y, o, i) => {
      o[i] = -ax * far * lift;
      o[i + 1] = -ay * far * lift;
      o[i + 2] = 0;
    });
  };
}

export function fire(plate: Plate, a: Area, s: Spot, T: number): Paint {
  const { U } = plate;
  const warp = new Warp(plate, a, depthOf(a, least(a) * 0.12), 4);
  const { amount, speed, size, flick, spill } = s.n as Record<string, number>;
  const n = cycles(0.5 + speed! * 0.022, T);
  const long = Math.max(8, a.h * (0.22 + 0.007 * size!));
  const far = Math.min(a.h * 0.0022, a.w * 0.0026) * amount!;
  const glow = spill! > 0 ? halo(a, U, 0.05 + 0.0008 * spill!, s.color) : null;
  return (out, t) => {
    const u = t / T;
    const w = u * TAU;
    const beat = wobble(u, cycles(1.4 + speed! * 0.02, T), s.seed);
    warp.paint(out, (x, y, o, i) => {
      const h = clamp((a.y + a.h - y) / a.h, 0, 1);
      const [ky, kx] = [((y - a.y) * TAU) / long, ((x - a.x) * TAU) / long];
      const s1 = Math.sin(ky + w * n + Math.sin(kx * 0.7) * 1.2 + s.seed);
      const s2 = Math.sin(ky * 1.9 + w * (n * 2 + 1) + kx * 0.9);
      const s3 = Math.sin(ky * 0.8 + w * (n + 1) - kx * 1.3);
      o[i] = far * h ** 0.7 * (s1 + 0.55 * s2);
      /* 不要拿到範圍上面的東西 */
      o[i + 1] = Math.max((a.y - y) * 0.6, far * 1.3 * h * (s3 + 0.5 * s2 + 0.35 * beat));
      o[i + 2] = (flick! / 100) * (0.22 * beat + 0.14 * s3 * h);
    });
    if (glow) glow.draw(out, (spill! / 100) * (0.42 + 0.3 * beat * (flick! / 100) * 1.6));
  };
}
