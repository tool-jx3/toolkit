/** 動作檔 BVH（規格 3.6）：Blender、MotionBuilder、Unity 都讀得到的文字格式。純計算 */
import { Euler, MathUtils } from 'three';
import { BONES, humanPose, parentIn, type Rest } from './humanoid';
import { type Clip, lengthOf, momentAt } from './motion';

/** 骨頭的名字第一個字母大寫：多數軟體自動對應時認這種寫法 */
const nameOf = (bone: string) => bone[0]!.toUpperCase() + bone.slice(1);
const f2 = (v: number) => (Math.round(v * 100) / 100 || 0).toString();
const f3 = (v: number) => (Math.round(v * 1000) / 1000 || 0).toString();

/** 每秒 fps 格；長度單位是公分。speed＝播放的倍率 */
export function toBvh(clip: Clip, rest: Rest, { fps = 30, speed = 1, loop = false } = {}): string {
  const bones = BONES.filter((b) => rest.has(b));
  const out: string[] = ['HIERARCHY'];
  const order: string[] = [];
  const write = (bone: string, depth: number) => {
    const pad = '  '.repeat(depth);
    const p = parentIn(rest, bone);
    const at = rest.get(bone)!;
    const from = p ? rest.get(p)! : { x: 0, y: 0, z: 0 };
    order.push(bone);
    out.push(`${pad}${p ? 'JOINT' : 'ROOT'} ${nameOf(bone)}`, `${pad}{`);
    out.push(
      `${pad}  OFFSET ${f3((at.x - from.x) * 100)} ${f3(p ? (at.y - from.y) * 100 : 0)} ${f3((at.z - from.z) * 100)}`,
    );
    out.push(
      `${pad}  CHANNELS ${p ? '3' : '6 Xposition Yposition Zposition'} Zrotation Xrotation Yrotation`,
    );
    const kids = bones.filter((b) => parentIn(rest, b) === bone);
    for (const k of kids) write(k, depth + 1);
    if (!kids.length) {
      /* 最後一節往父節點的反方向再伸一點 */
      const d = { x: at.x - from.x, y: at.y - from.y, z: at.z - from.z };
      const k = bone === 'head' ? 1.4 : 0.6;
      out.push(
        `${pad}  End Site`,
        `${pad}  {`,
        `${pad}    OFFSET ${f3(d.x * 100 * k)} ${f3(d.y * 100 * k)} ${f3(d.z * 100 * k)}`,
        `${pad}  }`,
      );
    }
    out.push(`${pad}}`);
  };
  write('hips', 0);
  const count = Math.max(1, Math.round((lengthOf(clip) / speed) * fps));
  out.push('MOTION', `Frames: ${count}`, `Frame Time: ${(1 / fps).toFixed(6)}`);
  const e = new Euler();
  for (let n = 0; n < count; n++) {
    const { turns, hips } = humanPose(momentAt(clip, (n / fps) * speed * clip.fps, loop), rest);
    const row: string[] = [];
    for (const bone of order) {
      if (bone === 'hips') {
        const at = rest.get('hips')!;
        row.push(f3((hips.x - at.x) * 100), f3(hips.y * 100), f3((hips.z - at.z) * 100));
      }
      const q = turns.get(bone);
      if (q) e.setFromQuaternion(q, 'ZXY');
      else e.set(0, 0, 0, 'ZXY');
      row.push(...[e.z, e.x, e.y].map((v) => f2(v * MathUtils.RAD2DEG)));
    }
    out.push(row.join(' '));
  }
  return `${out.join('\n')}\n`;
}
