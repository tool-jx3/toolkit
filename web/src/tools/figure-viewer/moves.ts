/** 動作從哪裡來（規格 3.5）：附的、姿勢庫、角色檔裡的、DAZ 的姿勢檔、別的動作檔 */
import { Vector3 } from 'three';
import { castEntry, POSES, poseOf } from '@/core/doll/library';
import { JOINTS, toQuat } from '@/core/doll/skeleton';
import { humanPose } from '@/tools/motion-capture/humanoid';
import { lengthOf, type Moment, momentAt } from '@/tools/motion-capture/motion';
import { sampleClip } from '@/tools/motion-capture/samples';
import type { Body } from './body';
import type { DazPose } from './daz/pack';
import type { FigureDoc } from './model';
import type { ModelBody } from './modelBody';
import { makeRig, type Pose, placeHips, type Rig, readPose, worldPose } from './rig';

export interface Move {
  /** 這個動作的識別：換了就重新開始 */
  key: string;
  /** 播一輪幾秒 */
  seconds: number;
  fps: number;
  /** 算出這一刻的姿勢 */
  pose?: (rig: Rig, t: number) => Pose;
  /** 直接擺在角色身上（DAZ 的姿勢檔、角色自己附的動作） */
  own?: (body: Body, rig: Rig | null, t: number) => void;
}
/** 一個人、不用椅子道具的姿勢 */
export const SOLO = POSES.filter((p) => p.actors.length === 1 && !p.things?.length);

const stay = (p: Pose, on: boolean): Pose => {
  if (on) p.hips.setX(0).setZ(0);
  return p;
};
const still = (d: FigureDoc): number => d.seconds;

const moments = new Map<string, Moment>();
function momentOf(id: string): Moment | null {
  const hit = moments.get(id);
  if (hit) return hit;
  const e = poseOf(id);
  const f = e && castEntry(e)[0];
  if (!f) return null;
  const m: Moment = {
    turns: JOINTS.map((j) => toQuat(j, f.joints[j])),
    root: [0, 0, f.lift],
    hands: f.hands,
    face: null,
  };
  moments.set(id, m);
  return m;
}

export const standing = (d: FigureDoc): Move => ({
  key: 'stand',
  seconds: still(d),
  fps: 30,
  own: (body) => body.toRest(),
});
export function sampleMove(d: FigureDoc, id: Parameters<typeof sampleClip>[0]): Move {
  const clip = sampleClip(id);
  const k = d.speed / 100;
  return {
    key: `sample:${id}`,
    seconds: lengthOf(clip) / k,
    fps: clip.fps,
    pose: (rig, t) =>
      stay(
        worldPose(humanPose(momentAt(clip, t * k * clip.fps, true), rig.rest), rig.rest),
        d.stay,
      ),
  };
}
export function libraryMove(d: FigureDoc, id: string): Move | null {
  const m = momentOf(id);
  return (
    m && {
      key: `pose:${id}`,
      seconds: still(d),
      fps: 30,
      pose: (rig) => worldPose(humanPose(m, rig.rest), rig.rest),
    }
  );
}
export const dazMove = (d: FigureDoc, path: string, pose: DazPose): Move => ({
  key: `daz:${path}`,
  seconds: still(d),
  fps: 30,
  own: (body) => {
    if (body.applyDazPose) body.applyDazPose(pose);
    else body.toRest();
  },
});
export function ownMove(d: FigureDoc, body: ModelBody, name: string): Move | null {
  const clip = body.clips.find((c) => c.name === name) ?? body.clips[0];
  if (!clip) return null;
  const k = d.speed / 100;
  const hips = new Vector3();
  return {
    key: `own:${clip.name}`,
    seconds: clip.duration / k,
    fps: 30,
    own: (_, rig, t) => {
      body.playAt(clip, (t * k) % clip.duration);
      if (!rig || !d.stay) return;
      body.human.get('hips')!.getWorldPosition(hips);
      placeHips(rig, hips.setX(0).setZ(0));
    },
  };
}
/** 別的檔案的動作：讓那個骨架照播，再把每一格的樣子搬過來 */
export function fileMove(d: FigureDoc, id: string, src: ModelBody, name: string): Move | null {
  const clip = src.clips.find((c) => c.name === name) ?? src.clips[0];
  src.toRest();
  const from = makeRig(src);
  if (!clip || !from) return null;
  const k = d.speed / 100;
  const tall = from.rest.get('hips')!.y;
  return {
    key: `file:${id}:${clip.name}`,
    seconds: clip.duration / k,
    fps: 30,
    pose: (rig, t) => {
      src.playAt(clip, (t * k) % clip.duration);
      const p = readPose(from);
      p.hips.multiplyScalar(rig.rest.get('hips')!.y / tall);
      return stay(p, d.stay);
    },
  };
}
