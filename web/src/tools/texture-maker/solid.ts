/** 把貼圖包在球、方塊、地板上看：一個像素一條視線，直接算打到哪裡 */
import type { Made } from './make';
import type { ShapeId } from './model';

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const LIGHT = unit([-0.55, 0.75, 0.6]);

/** t 是 0～1（轉一圈，頭尾接得起來） */
export function drawSolid(
  out: Uint8ClampedArray,
  size: number,
  m: Made,
  shape: ShapeId,
  t: number,
  flip: boolean,
): void {
  const n = m.size;
  const turn = t * Math.PI * 2;
  const glow = m.glow;
  /* 方塊：四面一樣，轉四分之一圈就接得起來 */
  const yaw = shape === 'cube' ? turn / 4 + 0.5 : shape === 'floor' ? 0 : turn;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const tilt = 0.5;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i += 4) {
      const px = ((x + 0.5) / size) * 2 - 1;
      const py = 1 - ((y + 0.5) / size) * 2;
      let u = 0;
      let v = 0;
      let N: V3 | null = null;
      let T: V3 = [1, 0, 0];
      let far = 0;
      let view: V3 = [0, 0, 1];
      let edge = 1;
      if (shape === 'ball') {
        const r = 0.86;
        const rr = px * px + py * py;
        if (rr < r * r) {
          const z = Math.sqrt(r * r - rr);
          N = [px / r, py / r, z / r];
          const lon = Math.atan2(N[0], N[2]) - yaw;
          const lat = Math.asin(Math.max(-1, Math.min(1, N[1])));
          u = (lon / (Math.PI * 2)) * 4;
          v = 0.5 - (lat / Math.PI) * 2;
          T = unit([N[2], 0, -N[0]]);
          edge = Math.min(1, ((r - Math.sqrt(rr)) * size) / 2);
        }
      } else if (shape === 'cube') {
        /* 從斜上方看的方塊（平行投影） */
        const s = 1.28;
        /* 視線方向（世界座標）往 -z，先繞 x 斜 0.5，再繞 y 轉 */
        const o: V3 = [px * s, py * s, 4];
        const spin = (p: V3): V3 => {
          const b = p[1] * ct + p[2] * st;
          const c = -p[1] * st + p[2] * ct;
          return [p[0] * cy - c * sy, b, p[0] * sy + c * cy];
        };
        const O = spin(o);
        const D = spin([0, 0, -1]);
        const h = 0.72;
        let near = -99;
        let ax = -1;
        let end = 99;
        for (let a = 0; a < 3; a++) {
          const d = D[a]!;
          const p = O[a]!;
          let t0 = (-h - p) / d;
          let t1 = (h - p) / d;
          if (t0 > t1) [t0, t1] = [t1, t0];
          if (t0 > near) {
            near = t0;
            ax = a;
          }
          end = Math.min(end, t1);
        }
        if (near < end && ax >= 0) {
          const p: V3 = [O[0] + D[0] * near, O[1] + D[1] * near, O[2] + D[2] * near];
          const sign = D[ax]! > 0 ? -1 : 1;
          const q = (a: number) => (p[a]! / h + 1) / 2;
          const nn: V3 = [0, 0, 0];
          nn[ax] = sign;
          let tt: V3;
          if (ax === 1) {
            u = q(0);
            v = q(2);
            tt = [1, 0, 0];
          } else if (ax === 0) {
            u = sign > 0 ? 1 - q(2) : q(2);
            v = 1 - q(1);
            tt = [0, 0, -sign];
          } else {
            u = sign > 0 ? q(0) : 1 - q(0);
            v = 1 - q(1);
            tt = [sign, 0, 0];
          }
          const back = (a: V3): V3 => {
            const x1 = a[0] * cy + a[2] * sy;
            const z1 = -a[0] * sy + a[2] * cy;
            return [x1, a[1] * ct - z1 * st, a[1] * st + z1 * ct];
          };
          N = back(nn);
          T = back(tt);
          u *= 1;
          v *= 1;
        }
      } else {
        /* 站在地上往前看，慢慢往前走 */
        const down = 0.36 - py * 0.62;
        if (down > 0.02) {
          const k = 0.75 / down;
          far = Math.min(1, k / 9);
          u = px * k * 0.62 + 0.5;
          v = 1 - k * 1.05 - t * 2;
          N = [0, 1, 0];
          view = unit([-px * 0.62, down, 1]);
        }
      }
      if (!N) {
        const g = 1 - (y / size) * 0.5;
        out[i] = 44 * g;
        out[i + 1] = 46 * g;
        out[i + 2] = 56 * g;
        out[i + 3] = 255;
        continue;
      }
      const tx = Math.floor((u - Math.floor(u)) * n) % n;
      const ty = Math.floor((v - Math.floor(v)) * n) % n;
      const p = (ty * n + tx) * 4;
      const soft = 1 - far * 0.8;
      const nx = (m.normal[p]! / 127.5 - 1) * soft;
      const ny = (m.normal[p + 1]! / 127.5 - 1) * soft * (flip ? -1 : 1);
      const nz = m.normal[p + 2]! / 127.5 - 1;
      const B: V3 = [
        N[1] * T[2] - N[2] * T[1],
        N[2] * T[0] - N[0] * T[2],
        N[0] * T[1] - N[1] * T[0],
      ];
      /* 地板的上方在圖的上面（往前） */
      const w: V3 = unit([
        T[0] * nx + B[0] * ny + N[0] * nz,
        T[1] * nx + B[1] * ny + N[1] * nz,
        T[2] * nx + B[2] * ny + N[2] * nz,
      ]);
      const lit = Math.max(0, dot(w, LIGHT));
      const half = unit([LIGHT[0] + view[0], LIGHT[1] + view[1], LIGHT[2] + view[2]]);
      const s = 1 - m.rough[p]! / 255;
      const metal = m.metal[p]! / 255;
      const spec = Math.max(0, dot(w, half)) ** (4 + s * s * 180) * s * 1.1;
      const sky = 0.34 + 0.16 * w[1];
      const ao = m.ao[p]! / 255;
      const rim = (1 - Math.max(0, dot(w, view))) ** 3 * s * 0.5;
      for (let c = 0; c < 3; c++) {
        const b = m.base[p + c]!;
        const shine = (spec + rim) * (metal ? b * 1.3 + 50 : 235);
        let q = b * (sky * ao + lit * 0.95 * (0.4 + ao * 0.6)) + shine * ao + glow[p + c]! * 1.1;
        if (far) q += ([44, 46, 56][c]! - q) * far * far * 0.9;
        out[i + c] = q * edge + 45 * (1 - edge);
      }
      out[i + 3] = 255;
    }
}
