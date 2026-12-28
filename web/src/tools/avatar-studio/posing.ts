/** 姿勢：姿勢庫的關節 → 骨頭的位置；高跟鞋踮腳、呼吸也在這裡加。 */
import type { Matrix4 } from 'three';
import type { Figure as Stance } from '@/core/doll/doc';
import { follow } from '@/core/doll/edit';
import { type Standing, standing } from '@/core/doll/figures';
import type { Joints } from '@/core/doll/skeleton';
import type { Figure } from './body';
import { boneMatrices, dollBody, rigOf } from './rig';
import { heelOf, type Shoe, standOf } from './wear';

const tiptoe = (j: Joints, deg: number): Joints =>
  deg
    ? {
        ...j,
        footL: [j.footL[0] + deg, j.footL[1], j.footL[2]],
        footR: [j.footR[0] + deg, j.footR[1], j.footR[2]],
        toeL: [j.toeL[0] - deg, j.toeL[1], j.toeL[2]],
        toeR: [j.toeR[0] - deg, j.toeR[1], j.toeR[2]],
      }
    : j;
/** 呼吸：胸口與頭慢慢地動；breath 是 −1～1 */
function breathe(s: Stance, breath: number): Stance {
  if (!breath) return s;
  const j = s.joints;
  const add = (
    v: readonly [number, number, number],
    x: number,
    z = 0,
  ): [number, number, number] => [v[0] + x, v[1], v[2] + z];
  return follow({
    ...s,
    joints: {
      ...j,
      waist: add(j.waist, breath * 0.25),
      chest: add(j.chest, -breath * 0.9),
      neck: add(j.neck, breath * 0.5),
      head: add(j.head, breath * 0.5, breath * 0.35),
      clavL: add(j.clavL, 0, breath * 0.8),
      clavR: add(j.clavR, 0, breath * 0.8),
      armL: add(j.armL, 0, breath * 0.7),
      armR: add(j.armR, 0, breath * 0.7),
    },
  });
}
/** 這個角色站好的樣子：身高、鞋跟都算進去 */
export function standFor(
  s: Stance,
  body: Figure,
  shoe: Shoe,
  breath = 0,
  /** 播動作的時候才留著走到哪裡、轉到哪一邊 */
  free = false,
  /** 載入的鞋子鞋底多厚 */
  sole = 0,
): Standing {
  const b = breathe(s, breath);
  return standing({
    ...b,
    ...(free ? {} : { x: 0, z: 0, turn: 0 }),
    body: dollBody(body),
    joints: tiptoe(b.joints, heelOf(shoe)),
    lift: b.lift + (standOf(shoe) + sole) * rigOf(body).m.scale,
  });
}
export const matricesOf = (st: Standing, s: Stance, body: Figure): Matrix4[] =>
  boneMatrices(st.place, s.hands, body.hand / 100, body.mold?.digits).map((m) =>
    m.premultiply(st.matrix),
  );
