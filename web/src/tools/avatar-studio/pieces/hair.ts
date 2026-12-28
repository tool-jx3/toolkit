/** 別人的頭髮戴到現在的頭上：對準眼睛或頭的大小，穿進頭皮的往外推；下半段跟著身體、風吹得動。 */
import type { HeadModel } from '../head';
import type { Geo } from '../mesh';
import type { Skin, Weights } from '../rig';
import type { HeadSpot, Raw, V3 } from './raw';

export interface HairOrder {
  parts: readonly string[];
  /** 大小（%） */
  size: number;
  /** 往上、往前（公分） */
  up: number;
  forward: number;
  /** 往左右轉（度）：檔案的臉不是朝前面時用 */
  turn: number;
  /** 蓋到眼睛的瀏海往上收（%） */
  bangs: number;
}
export interface Seat {
  at: V3;
  k: number;
}
export interface FittedHair {
  part: string;
  geo: Geo;
  skin: Skin;
  sway: Float32Array;
}
/** 頭的座標（公分，還沒乘大小）：來源 → 這個頭 */
function mapping(spot: HeadSpot | null, head: HeadModel, eyeY: number) {
  const c = head.center;
  if (spot?.by === 'eyes') {
    const dy = eyeY - c[1];
    const wide = head.reach(1, dy / 12, 0) + head.reach(-1, dy / 12, 0);
    const front = c[2] + head.reach(0, dy / 12, 1);
    return {
      from: [spot.x, spot.y, spot.front] as V3,
      to: [0, eyeY, front] as V3,
      k: wide / spot.wide,
    };
  }
  const r =
    (head.reach(1, 0.15, 0) +
      head.reach(-1, 0.15, 0) +
      head.reach(0, 1, 0) +
      head.reach(0, 0.15, -1)) /
    4;
  return {
    from: spot?.center ?? ([0, 0, 0] as V3),
    to: [...c] as V3,
    /* 頭髮和頭皮中間本來就有一點空隙 */
    k: (r * 1.02) / (spot?.radius || 10),
  };
}
export function fitHair(
  raw: Raw,
  order: HairOrder,
  head: HeadModel,
  seat: Seat,
  eyeY: number,
  hang: (y: number) => Weights,
): FittedHair[] {
  const { from, to, k } = mapping(raw.head, head, eyeY);
  const s = (k * order.size) / 100;
  const a = (order.turn * Math.PI) / 180;
  const [cs, sn] = [Math.cos(a), Math.sin(a)];
  const c = head.center;
  const brow = eyeY + 2.2 - c[1];
  const step = (v: number, lo: number, hi: number) => {
    const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  };
  /** 臉的正前方才收，兩側的鬢角不動 */
  const lift = (x: number, y: number, z: number) =>
    y >= brow
      ? y
      : y +
        (brow - y) *
          (order.bangs / 100) *
          step(z, 3, 7) *
          (1 - step(Math.abs(x), 4.5, 7.5)) *
          step(y, -13, -9);
  const ear = (c[1] - 1) * seat.k + seat.at[1];
  return raw.parts
    .filter((p) => order.parts.includes(p.id))
    .map((p) => {
      const n = p.position.length / 3;
      const position = new Float32Array(n * 3);
      const normal = new Float32Array(n * 3);
      const skin: Skin = { bones: new Uint8Array(n * 4), weights: new Float32Array(n * 4) };
      const sway = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        /* 繞著頭的中心轉、放大 */
        let x = ((p.position[i * 3] as number) - from[0]) * s + to[0] - c[0];
        let y = ((p.position[i * 3 + 1] as number) - from[1]) * s + to[1] - c[1] + order.up;
        let z = ((p.position[i * 3 + 2] as number) - from[2]) * s + to[2] - c[2];
        [x, z] = [x * cs + z * sn, -x * sn + z * cs + order.forward];
        y = lift(x, y, z);
        const r = Math.hypot(x, y, z);
        if (r > 1e-3 && y > -7) {
          const lim = head.reach(x, y, z) + 0.12;
          if (r < lim) {
            /* 在頭裡面的貼到頭皮上；越裡面的越貼近，裡外的順序不變 */
            const t = (lim + (r / lim - 1) * 0.1) / r;
            x *= t;
            y *= t;
            z *= t;
          }
        }
        position[i * 3] = (x + c[0]) * seat.k + seat.at[0];
        position[i * 3 + 1] = (y + c[1]) * seat.k + seat.at[1];
        position[i * 3 + 2] = (z + c[2]) * seat.k + seat.at[2];
        const [u, v, w] = [p.normal[i * 3], p.normal[i * 3 + 1], p.normal[i * 3 + 2]] as V3;
        normal[i * 3] = u * cs + w * sn;
        normal[i * 3 + 1] = v;
        normal[i * 3 + 2] = -u * sn + w * cs;
        const h = position[i * 3 + 1] as number;
        hang(h).forEach(([b, v2], j) => {
          skin.bones[i * 4 + j] = b;
          skin.weights[i * 4 + j] = v2;
        });
        const t = Math.min(1, Math.max(0, (ear - h) / 48));
        sway[i] = t ** 0.8 * 0.9;
      }
      return { part: p.id, geo: { position, normal, uv: p.uv, index: p.index }, skin, sway };
    });
}
