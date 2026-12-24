/** 把人偶「拍」成照片上的 33 個關節點與手的 21 點：不用模型就能測從照片、影片還原動作 */
import { Vector3 } from 'three';
import type { Figure } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import { skeletonOf } from '@/core/doll/openpose';
import { cameraAxes, type Person, type Spot } from '@/core/doll/photo';
import type { Joint, Side } from '@/core/doll/skeleton';
import { eyeOf, type Look } from '@/core/doll/stage';

/** 人偶 → 照片：33 個關節點與手的 21 點 */
export function shootPerson(f: Figure, look: Look, aspect: number): Person {
  const [r, u, b] = cameraAxes(look.yaw, look.pitch);
  const eye = eyeOf(look);
  const t = Math.tan((look.fov * Math.PI) / 360);
  const { place, matrix } = standing(f);
  const at = (j: Joint, v: [number, number, number] = [0, 0, 0]) =>
    new Vector3(...v).applyQuaternion(place[j].q).add(place[j].p).applyMatrix4(matrix);
  const s = skeletonOf(f, eye, true);
  const k = (i: number) => s.body[i]!;
  const both = (fn: (s: Side) => Vector3) => [fn('L'), fn('R')];
  const face = [k(0), k(15), k(15), k(15), k(14), k(14), k(14), k(17), k(16), k(0), k(0)];
  const points = [
    ...face,
    ...both((v) => at(`arm${v}`)),
    ...both((v) => at(`fore${v}`)),
    ...both((v) => at(`hand${v}`)),
    ...both((v) => s.hands[v][17]!),
    ...both((v) => s.hands[v][5]!),
    ...both((v) => s.hands[v][2]!),
    ...both((v) => at(`thigh${v}`)),
    ...both((v) => at(`shin${v}`)),
    ...both((v) => at(`foot${v}`)),
    ...both((v) => at(`foot${v}`, [0, -5.6, -5])),
    ...both((v) => at(`foot${v}`, [0, -5.6, 15])),
  ];
  const middle = at('hips');
  const world = (p: Vector3): Spot => {
    const d = p.clone().sub(middle).divideScalar(100);
    return { x: d.dot(r), y: -d.dot(u), z: -d.dot(b), v: 1 };
  };
  const image = (p: Vector3): Spot => {
    const d = p.clone().sub(eye);
    const far = -d.dot(b) * t;
    return { x: 0.5 + d.dot(r) / far / aspect / 2, y: 0.5 - d.dot(u) / far / 2, z: 0, v: 1 };
  };
  return {
    image: points.map(image),
    world: points.map(world),
    hands: { L: s.hands.L.map(world), R: s.hands.R.map(world) },
  };
}
