/** 把一段動作「拍」成抓好的資料：測整理（平滑、踩地、換鏡頭）與介面用 */
import type { Figure } from '@/core/doll/doc';
import type { Look } from '@/core/doll/stage';
import { figureAt, initialDoc } from '@/tools/motion-capture/model';
import { type Clip, momentAt } from '@/tools/motion-capture/motion';
import type { FaceShot, Take, TakeFrame } from '@/tools/motion-capture/take';
import { shootPerson } from './dollPerson';

export const CAMERA: Look = { yaw: 0, pitch: 0, fov: 30, far: 520, at: [0, 90, 0] };

export function frameOf(
  f: Figure,
  look: Look = CAMERA,
  aspect = 0.75,
  face: FaceShot | null = null,
): TakeFrame {
  /* 鏡頭朝 −Z 看：人站得越前面，照片的寬代表的公尺越少 */
  const far = look.far - f.z;
  const span = (2 * Math.tan((look.fov * Math.PI) / 360) * far * aspect) / 100;
  const p = shootPerson(f, look, aspect);
  /* 和真的抓動作一樣：左右、上下用照片上的位置，只有遠近用模型的 */
  const world = p.image.map((v, i) => ({
    x: v.x * span,
    y: (v.y / aspect) * span,
    z: p.world[i]!.z,
    v: v.v,
  }));
  return { ...p, world, span, bend: f.hands, face, cut: false };
}
export function filmClip(clip: Clip, look: Look = CAMERA, aspect = 0.75): Take {
  const doc = initialDoc();
  return {
    fps: clip.fps,
    width: Math.round(480 * aspect),
    height: 480,
    frames: Array.from({ length: clip.count }, (_, n) =>
      frameOf(figureAt(doc, momentAt(clip, n, false)), look, aspect),
    ),
  };
}
