/** 把這一刻的姿勢換成人偶（規格 3.9）：送到人物姿勢參考、角色提示詞、布料皺褶參考、立體捏角色。純計算。 */
import { wrap } from '@/core/doll/angles';
import { BODIES } from '@/core/doll/bodies';
import { type Figure, plainFigure } from '@/core/doll/doc';
import { hand } from '@/core/doll/hands';
import { poseFromPerson } from '@/core/doll/photo';
import type { Look } from '@/core/doll/stage';
import { bakeTrack, type PoseTrack } from '@/core/doll/track';
import { momentOf } from '@/core/doll/tween';
import { personOf } from './figure';
import type { Kit } from './library';
import { clipNow, type GymDoc, shotAt } from './model';
import { type Shot, shotMarks } from './stage';

/** 腳踝、手腕這些點離皮膚大約多遠（公分） */
const SKIN = 4;
export function figureFrom(
  shot: Shot,
  look: Pick<Look, 'yaw' | 'pitch'>,
): { figure: Figure; yaw: number; pitch: number } {
  const marks = shotMarks(shot);
  const body = { ...BODIES.find((b) => b.id === shot.kit.sex)!.body };
  const got = poseFromPerson(personOf(marks), { pitch: 0, body });
  const low = Math.min(...Object.values(marks).map((v) => v.y)) - SKIN;
  const fist = hand(shot.kit.take.rig.startsWith('palm') ? 'open' : 'grip');
  return {
    figure: {
      ...plainFigure('f1'),
      joints: got.joints,
      hip: got.hip,
      hands: { L: { ...fist }, R: { ...fist } },
      body,
      /* 吊在單槓上、跳起來的時候離地 */
      lift: low > 5 ? Math.round(low) : 0,
    },
    /* 人偶一律面向前面：鏡頭跟著轉 */
    yaw: Math.round(wrap(look.yaw + got.yaw)),
    pitch: Math.round(look.pitch),
  };
}

/** 整段動作換成一格一格的人偶姿勢，給立體捏角色：轉身、骨盆前後左右的移動都留著，腳才不會滑 */
export function trackFrom(d: GymDoc, kit: Kit): PoseTrack {
  const { seconds, name } = clipNow(d);
  const flat = { yaw: 0, pitch: 0 };
  const track = bakeTrack(name, seconds, (t) => {
    const shot = shotAt(d, kit, t);
    const { figure, yaw } = figureFrom(shot, flat);
    const m = shotMarks(shot);
    return {
      ...momentOf(figure),
      turn: -yaw,
      x: (m.hipL.x + m.hipR.x) / 2,
      z: (m.hipL.z + m.hipR.z) / 2,
    };
  });
  /* 整段的中間放在正中央 */
  const middle = (k: 'x' | 'z') => {
    const all = track.frames.map((f) => f[k]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  };
  const [x, z] = [middle('x'), middle('z')];
  return { ...track, frames: track.frames.map((f) => ({ ...f, x: f.x - x, z: f.z - z })) };
}
