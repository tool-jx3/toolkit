/** 一個人偶現在的位置（規格 3.2）：自動站在地上；外形的範圍給取景與深度圖用。純計算。 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Figure } from './model';
import {
  lowest,
  type Metrics,
  metricsOf,
  outlineOf,
  type Placement,
  placeJoints,
  type Sphere,
} from './skeleton';

export interface Standing {
  m: Metrics;
  /** 每個關節的位置：以自己站的地方為中心、地面是 y＝0、還沒乘身高 */
  place: Placement;
  spheres: Sphere[];
  /** 自己的座標 → 舞台 */
  matrix: Matrix4;
  inverse: Matrix4;
}
const cache = new WeakMap<Figure, Standing>();
const UP = new Vector3(0, 1, 0);

export function standing(f: Figure): Standing {
  const hit = cache.get(f);
  if (hit) return hit;
  const m = metricsOf(f.body);
  const place = placeJoints(m, f.joints, new Vector3(f.hip[0], 0, f.hip[1]));
  const spheres = outlineOf(f.body, place, f.hands);
  const up = f.lift / m.scale - lowest(spheres);
  for (const v of Object.values(place)) v.p.y += up;
  for (const s of spheres) s.p.y += up;
  const matrix = new Matrix4().compose(
    new Vector3(f.x, 0, f.z),
    new Quaternion().setFromAxisAngle(UP, (f.turn * Math.PI) / 180),
    new Vector3(m.scale, m.scale, m.scale),
  );
  const out = { m, place, spheres, matrix, inverse: matrix.clone().invert() };
  cache.set(f, out);
  return out;
}
/** 舞台座標的外形 */
export function stageSpheres(f: Figure): Sphere[] {
  const s = standing(f);
  return s.spheres.map((v) => ({
    joint: v.joint,
    p: v.p.clone().applyMatrix4(s.matrix),
    r: v.r * s.m.scale,
  }));
}
