/**
 * 內建的頭髮模型：用立體捏角色的髮型、鬍子現做（都是本站自己的形狀），不用下載。
 * 附的半身是同一個角色的頭、耳朵、脖子和肩膀，頭髮會垂在上面。單位公尺，臉朝 +z。
 */
import { meshSolids, type Shape } from '@/core/sdf';
import { neckShape, trunkShape, yokeShape } from '@/tools/avatar-studio/body';
import { avatarWith } from '@/tools/avatar-studio/characters';
import { hairMeshes } from '@/tools/avatar-studio/hair';
import { earGeo, headModel } from '@/tools/avatar-studio/head';
import { locksOf, seatOf } from '@/tools/avatar-studio/look';
import { fromSolid, type Geo, keep, mergeGeos } from '@/tools/avatar-studio/mesh';
import { rigOf } from '@/tools/avatar-studio/rig';
import { capGeo } from '@/tools/avatar-studio/strands';
import type { Sample } from './samples';
import type { RawMesh } from './solve/surface';

export interface Model {
  hair: RawMesh;
  head: RawMesh | null;
}
/** 立體捏角色的單位是公分 */
const CM = 0.01;
const raw = (g: Geo): RawMesh => ({ pos: g.position, idx: g.index });
const hex = (h: string): number[] =>
  [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255);

export function makeSample(s: Sample): Model {
  const a = avatarWith({
    hair: s.hair,
    hue: { hair: s.color[0], tip: s.color[1], beard: s.color[0] },
    ...(s.man
      ? { head: { jaw: 30, chin: 25, cheek: -20 }, body: { bust: 0, frame: 60, shoulder: 98 } }
      : {}),
  });
  const rig = rigOf(a.body);
  const head = headModel(a.head);
  const { at, k } = seatOf(rig);
  const seat = (g: Geo): Geo => ({
    ...g,
    position: g.position.map((v, i) => (v * k + at[i % 3]!) * CM),
  });
  /* 頭髮：鬍子範例只要鬍子 */
  const locks = locksOf(a, rig).filter((l) => l.id.startsWith('beard') === (s.kind === 'beard'));
  const geos = hairMeshes(locks, head)
    .filter((m) => m.color !== 'band')
    .map((m) => m.geo);
  if (s.kind === 'hair') geos.push(capGeo(head, a.hair));
  const hair = raw(seat(mergeGeos(geos)));
  /* 顏色照高低從根色漸變到尾色 */
  const [c0, c1] = s.color.map(hex) as [number[], number[]];
  let low = Infinity;
  let high = -Infinity;
  for (let i = 1; i < hair.pos.length; i += 3) {
    low = Math.min(low, hair.pos[i]!);
    high = Math.max(high, hair.pos[i]!);
  }
  hair.color = Float32Array.from(hair.pos, (_, i) => {
    const y = hair.pos[i - (i % 3) + 1]!;
    const t = Math.min(1, Math.max(0, ((high - y) / (high - low || 1) - 0.25) / 0.7));
    return c0[i % 3]! + (c1[i % 3]! - c0[i % 3]!) * t;
  });
  /* 半身：胸口以下不要，下緣往肩膀彎上去 */
  const shoulder = rig.place.armL.p;
  const cut = rig.m.rest.chest.y - 7;
  const shapes: Shape[] = [trunkShape(rig, a.body), yokeShape(rig, a.body), neckShape(rig, a.body)];
  const bust = keep(
    fromSolid(
      meshSolids(
        shapes.map((v) => ({ ...v, group: 0, k: 3, tone: 0 })),
        { cell: 1, crumb: 1 },
      ).mesh,
    ),
    (x, y) => cut + (shoulder.y - 5 - cut) * Math.min(1, Math.abs(x) / shoulder.x) ** 4 - y,
  );
  const ear = earGeo(head, 'human');
  return {
    hair,
    head: raw(
      mergeGeos([
        ...[head.geo, ...(ear ? [ear.skin] : [])].map(seat),
        { ...bust, position: bust.position.map((v) => v * CM) },
      ]),
    ),
  };
}
