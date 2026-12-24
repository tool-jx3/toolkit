/** 一個棋子：設定 → 一堆形狀 → 一整塊的網格。純計算，在 Worker 裡做。 */
import type { Side } from '@/core/doll/skeleton';
import { type Meshed, meshSolids, type P3 } from '@/core/sdf';
import { type BaseSpec, floorOf, type Plate, putBase } from './base';
import { type Form, putBody } from './body';
import { type Emblem, type Item, PALM_ITEMS, putArrow, putItem, SHIELDS } from './gear';
import { type Beard, type Hair, putBeard, putHair, putHead, putHorns } from './head';
import { Kit } from './kit';
import { poseOf } from './poses';
import { type Build, bodyOf, type Race, raceOf } from './races';
import { type Rig, rigOf } from './rig';
import {
  type Back,
  type Belt,
  type Bottom,
  type Gloves,
  type Hat,
  putBack,
  putBelt,
  putBottom,
  putGloves,
  putHat,
  putShoes,
  putShoulders,
  putTail,
  putTop,
  type Shoes,
  type Shoulders,
  type Top,
} from './wear';

export interface Hero {
  race: Race;
  form: Form;
  build: Build;
  pose: string;
  hair: Hair;
  beard: Beard;
  hat: Hat;
  top: Top;
  bottom: Bottom;
  shoes: Shoes;
  gloves: Gloves;
  shoulders: Shoulders;
  belt: Belt;
  back: Back;
  right: Item;
  left: Item;
  emblem: Emblem;
}
export interface MiniSpec {
  hero: Hero;
  base: BaseSpec;
  /** 身高 172 公分的人站直有幾 mm */
  human: number;
}

/** 這個姿勢的這隻手能不能拿東西 */
export const canHold = (pose: string, side: Side): boolean => {
  const p = poseOf(pose);
  return !(p.busy ?? []).includes(side) && !(p.two && side === 'L');
};
const FULL_HELM: readonly Hat[] = ['great', 'hood'];

export function solidsOf(
  { hero: h, base, human }: MiniSpec,
  plate: Plate | null = null,
): { kit: Kit; rig: Rig } {
  const race = raceOf(h.race);
  const pose = poseOf(h.pose);
  const item: Record<Side, Item> = {
    R: canHold(h.pose, 'R') ? h.right : 'none',
    L: canHold(h.pose, 'L') ? h.left : 'none',
  };
  const hand = (s: Side) =>
    pose.two
      ? 'grip'
      : item[s] === 'none'
        ? (pose.free?.[s] ?? 'loose')
        : PALM_ITEMS.includes(item[s])
          ? 'cup'
          : 'grip';
  const body = bodyOf(h.race, h.form, h.build);
  const rig = rigOf(body, h.pose, { L: hand('L'), R: hand('R') }, human, floorOf(base));
  const kit = new Kit(human / 172);
  const seed = base.seed;
  const top = h.top === 'bare' && h.form === 'f' ? 'tunic' : h.top;
  putBody(kit, rig, h.form, h.race === 'bones' ? 'light' : 'skin');
  const covered = h.hat === 'great';
  if (!covered) {
    putHead(
      kit,
      rig,
      race.face,
      h.form,
      h.hat === 'hood' && race.ears !== 'side' ? 'none' : race.ears,
    );
    putHorns(
      kit,
      rig,
      h.hat === 'none' || h.hat === 'circlet' || h.hat === 'crown' || h.hat === 'bandana'
        ? race.horns
        : 'none',
    );
  }
  const under = FULL_HELM.includes(h.hat)
    ? 'helm'
    : ['cap', 'horned', 'winged', 'wizard', 'brim', 'tricorn', 'bandana'].includes(h.hat)
      ? 'hat'
      : 'none';
  if (race.hairy) {
    putHair(kit, rig, h.hair, seed, under);
    if (h.form === 'm' && !covered) putBeard(kit, rig, h.beard, seed);
  }
  /* 先褲子再上衣：下襬的顏色要蓋過頂到布的腿，又不能蓋到後面才放的腰帶 */
  putBottom(kit, rig, h.bottom, top);
  putTop(kit, rig, top, h.form, h.bottom);
  putShoes(kit, rig, h.shoes);
  putGloves(kit, rig, h.gloves);
  putShoulders(kit, rig, h.shoulders);
  putBelt(kit, rig, h.belt);
  putHat(kit, rig, h.hat);
  putBack(kit, rig, h.back, seed, top === 'plate' || top === 'coat');
  putTail(kit, rig, race.tail);
  for (const s of ['R', 'L'] as const) {
    if (h.pose === 'bow' && s === 'L' && item.L !== 'none' && !SHIELDS.includes(item.L)) {
      putItem(kit, rig, 'L', item.L, h.emblem);
      if (item.L === 'bow') putArrow(kit, rig);
    } else putItem(kit, rig, s, item[s], h.emblem);
  }
  const feet: P3[] = [];
  for (const s of ['L', 'R'] as const)
    for (const z of [-3, 5, 11]) feet.push(rig.at(`foot${s}`, [0, -6, z]));
  /* 穿到底座裡的東西不要從底下跑出來 */
  putBase(kit, base, feet, plate);
  kit.solids.push({
    f: (_x, y) => y,
    at: [0, 0, 0],
    r: 1e4,
    tone: 0,
    group: 1e6,
    k: 0,
    mode: 'bore',
  });
  return { kit, rig };
}
export function meshOf(spec: MiniSpec, cell: number, plate: Plate | null = null): Meshed {
  return meshSolids(solidsOf(spec, plate).kit.solids, { cell });
}
