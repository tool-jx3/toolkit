/** 換姿勢、換場景、取景：介面上的按鈕與預覽都用這幾個。 */
import { castEntry, type Entry, poseOf, thingsOf } from '@/core/doll/library';
import type { Crop, Look } from '@/core/doll/stage';
import { aspectOf, type ClothDoc, figureOfDoc, tool } from './model';
import { type Outfit, wearOutfit } from './outfits';
import { release } from './runner';
import { sceneOf } from './scenes';
import { getStage, patchView, viewNow } from './session';

export const DEFAULT_ANGLE = { yaw: 25, pitch: 6 };
export function look(l: Look): void {
  getStage()?.setLook(l);
  patchView({ look: l });
}
/** 布還在動的時候先大概取景，靜下來再剛好裝進去；中間自己轉過鏡頭就不動 */
let later = !viewNow().look;
export const keepLook = (): void => {
  later = false;
};
export function whenStill(): void {
  if (!later) return;
  later = false;
  frame();
}
export function frame(
  v: { yaw?: number; pitch?: number; crop?: Crop; fov?: number } = {},
  d: ClothDoc = tool.now(),
): void {
  const stage = getStage();
  if (!stage) return;
  const now = viewNow();
  const base = now.look ? stage.getLook() : { ...DEFAULT_ANGLE, fov: 28 };
  const crop = v.crop ?? now.crop;
  look(
    stage.fitLive(
      d,
      { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
      aspectOf(d.aspect),
      crop,
    ),
  );
  if (crop !== now.crop) patchView({ crop });
}
/** 這個姿勢要改的東西（體型與顏色留著） */
function pose(d: ClothDoc, e: Entry): void {
  const old = figureOfDoc(d);
  d.mode = 'figure';
  d.figures = castEntry(e, [JSON.parse(JSON.stringify(old))]);
  d.things = thingsOf(e);
}
const turnTo = (e: Entry) => {
  later = viewNow().follow;
  if (viewNow().follow)
    requestAnimationFrame(() =>
      frame({
        yaw: e.yaw ?? DEFAULT_ANGLE.yaw,
        pitch: e.pitch ?? DEFAULT_ANGLE.pitch,
        crop: 'full',
      }),
    );
};
export function applyPose(e: Entry): void {
  release();
  tool.edit((d) => pose(d, e));
  turnTo(e);
}
export function applyOutfit(o: Outfit): void {
  const e = poseOf(o.pose)!;
  tool.edit((d) => {
    wearOutfit(d, o);
    pose(d, e);
  });
  turnTo(e);
}
export function applyScene(id: string): void {
  const s = sceneOf(id)!;
  tool.edit((d) => {
    d.mode = 'scene';
    d.motion = 'none';
    d.scene.id = id;
    d.scene.fabric = s.fabric;
    d.wind.power = s.wind ?? 0;
    d.wind.from = s.wind ? -90 : 0;
    d.wind.up = 0;
  });
  later = true;
  requestAnimationFrame(() => frame({ yaw: s.yaw, pitch: s.pitch, crop: 'full' }));
}
export function setMode(mode: ClothDoc['mode']): void {
  if (tool.now().mode === mode) return;
  tool.edit((d) => {
    d.mode = mode;
  });
  const s = sceneOf(tool.now().scene.id)!;
  later = true;
  requestAnimationFrame(() =>
    frame(mode === 'scene' ? { yaw: s.yaw, pitch: s.pitch, crop: 'full' } : DEFAULT_ANGLE),
  );
}
