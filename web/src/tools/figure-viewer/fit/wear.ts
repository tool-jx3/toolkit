/** 裝上骨架（規格 3.10）：沒有骨架的模型＋對好的關節 → 可以擺姿勢的人 */
import type { Object3D } from 'three';
import { ModelBody } from '../modelBody';
import { shapeOf, skinned, standUp } from './build';
import { weights } from './client';
import { bonesFrom, type Fit } from './joints';
import type { Weights } from './weigh';

/** 同一個檔案、同一組關節不用再算一次（改別的設定、復原時） */
let last: { key: string; made: Weights } | null = null;

export async function wear(raw: ModelBody, fit: Fit): Promise<ModelBody> {
  raw.toRest();
  standUp(raw.scene, fit);
  const { shape } = shapeOf(raw.scene);
  const key = JSON.stringify([raw.name, shape.position.length, shape.index.length, fit]);
  const made = last?.key === key ? last.made : await weights(shape, fit.points);
  last = { key, made };
  const group = skinned(raw.scene, bonesFrom(fit.points), made);
  const body = new ModelBody(raw.source, raw.name, group, [], null, named(group));
  body.fitted = true;
  return body;
}
/** 骨頭的名字就是標準骨架的名字，不用猜 */
function named(root: Object3D): Map<string, Object3D> {
  const out = new Map<string, Object3D>();
  root.traverse((o) => {
    if ((o as { isBone?: boolean }).isBone) out.set(o.name, o);
  });
  return out;
}
