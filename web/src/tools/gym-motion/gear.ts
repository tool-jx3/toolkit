/** 器材的形狀（規格 3.4）：模型檔、圓柱方塊球、兩端之間拉長的繩子。長度公分。 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  type Object3D,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Gear, Stick } from './codec';

const STEEL: ReadonlySet<number> = new Set([0xd4dcde, 0xbac1c2]);
/** 鋼管亮一點，橡膠和墊子不反光 */
export const roughOf = (color: number): number => (STEEL.has(color) ? 0.38 : 0.7);
export const hexOf = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

/** 一種顏色一塊，只留用到的點；法線在這裡算 */
export function gearGeometries(v: Gear): { geometry: BufferGeometry; color: number }[] {
  return v.pieces.map(({ color, index }) => {
    const seat = new Map<number, number>();
    const own = index.map((i) => {
      let at = seat.get(i);
      if (at === undefined) {
        at = seat.size;
        seat.set(i, at);
      }
      return at;
    });
    const position = new Float32Array(seat.size * 3);
    for (const [from, to] of seat)
      position.set(v.position.subarray(from * 3, from * 3 + 3), to * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setIndex(new BufferAttribute(own, 1));
    geometry.computeVertexNormals();
    return { geometry, color };
  });
}
export function stickGeometry([shape, width, depth]: Stick): BufferGeometry {
  const g =
    shape === 0
      ? new CylinderGeometry(0.5, 0.5, 1, 24)
      : shape === 1
        ? new BoxGeometry()
        : new SphereGeometry(0.5, 24, 16);
  g.scale(width, 1, depth);
  return g;
}
const head = new Vector3();
const tail = new Vector3();
const UP = new Vector3(0, 1, 0);
/** 沿著兩端之間拉長；兩端重疊就是這時候沒有（回傳 false） */
export function stretch(v: Object3D, ends: ArrayLike<number>, at: number): boolean {
  tail.set(ends[at]!, ends[at + 1]!, ends[at + 2]!);
  head.set(ends[at + 3]!, ends[at + 4]!, ends[at + 5]!);
  const long = tail.distanceTo(head);
  if (long < 0.05) return false;
  v.position.lerpVectors(tail, head, 0.5);
  v.scale.set(1, long, 1);
  v.quaternion.setFromUnitVectors(UP, head.sub(tail).divideScalar(long));
  return true;
}
