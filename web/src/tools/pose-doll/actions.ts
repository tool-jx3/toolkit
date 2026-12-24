/** 改人偶、換姿勢、取景：介面上的按鈕與預覽都用這幾個。 */
import { follow, type Handle } from '@/core/doll/edit';
import { castEntry, type Entry, thingsOf } from '@/core/doll/library';
import { limbOf } from '@/core/doll/skeleton';
import type { Crop, Look } from '@/core/doll/stage';
import { filmCrowd } from './film';
import { aspectOf, type DollDoc, type Figure, MAX_THINGS, newId, type Thing, tool } from './model';
import { getStage, patchView, type Saved, viewNow } from './session';

export const DEFAULT_ANGLE = { yaw: 25, pitch: 6 };

/** 目前選的人（不見了就是第一個） */
export const figureIndex = (d: Pick<DollDoc, 'figures'>, id: string): number =>
  Math.max(
    0,
    d.figures.findIndex((f) => f.id === id),
  );
export const currentFigure = (d: DollDoc = tool.now()): Figure =>
  d.figures[figureIndex(d, viewNow().figure)]!;

/** 換掉一個人（拿著同一把的另一隻手會跟上） */
export function changeFigure(id: string, fn: (f: Figure) => Figure, bonded = true): void {
  const f = tool.now().figures.find((v) => v.id === id);
  if (!f) return;
  const next = fn(f);
  const out = bonded ? follow(next) : next;
  tool.edit((d) => {
    const i = d.figures.findIndex((v) => v.id === id);
    if (i >= 0) d.figures[i] = out;
  });
}

/* ---------- 鏡頭 ---------- */

export function look(l: Look): void {
  getStage()?.setLook(l);
  patchView({ look: l });
}
/** 照範圍重新取景；沒給角度就是現在的角度 */
export function frame(
  v: { yaw?: number; pitch?: number; crop?: Crop; fov?: number } = {},
  d: DollDoc = tool.now(),
): void {
  const stage = getStage();
  if (!stage) return;
  const now = viewNow();
  const base = now.look ? stage.getLook() : { ...DEFAULT_ANGLE, fov: 28 };
  const crop = v.crop ?? now.crop;
  /* 特寫只看選到的人 */
  const who = crop === 'full' || crop === 'knee' ? d.figures : crowd(d, crop);
  const l = stage.fit(
    who,
    { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
    aspectOf(d.aspect),
    crop,
  );
  stage.setLook(l);
  patchView({ look: l, crop });
}
/** 整段動作都看得到 */
export function frameFilm(): void {
  if (!viewNow().follow) return;
  const d = tool.now();
  frame({}, { ...d, figures: filmCrowd(d) });
}
const crowd = (d: DollDoc, crop: Crop): readonly Figure[] =>
  crop === 'face' ? [currentFigure(d)] : d.figures;

/* ---------- 換姿勢 ---------- */

/** 姿勢附的家具用這個開頭，換姿勢時只換掉它們；自己放的留著 */
export const FROM_POSE = 't';
export const OWN = 'u';

/** 一個人的姿勢套到選到的人；雙人、多人的換掉全部的人（身材與顏色留著） */
export function posed(d: DollDoc, e: Entry, id: string): Pick<DollDoc, 'figures' | 'things'> {
  const own = d.things.filter((t) => !t.id.startsWith(FROM_POSE));
  const i = figureIndex(d, id);
  const alone = e.actors.length > 1 || d.figures.length === 1;
  const things = alone ? thingsOf(e) : besides(thingsOf(e), d.figures[i]!);
  const rest = alone ? own : d.things;
  const all = [...rest, ...things].slice(0, MAX_THINGS);
  if (alone) return { figures: castEntry(e, d.figures), things: all };
  const old = d.figures[i]!;
  const f = { ...castEntry(e, [old])[0]!, x: old.x, z: old.z, turn: old.turn };
  return { figures: d.figures.map((v, k) => (k === i ? f : v)), things: all };
}
/** 家具跟著這個人站的地方 */
function besides(list: Thing[], f: Figure): Thing[] {
  const a = (f.turn * Math.PI) / 180;
  const r = (v: number) => Math.round(v * 10) / 10;
  return list.map((t) => ({
    ...t,
    x: r(f.x + t.x * Math.cos(a) + t.z * Math.sin(a)),
    z: r(f.z - t.x * Math.sin(a) + t.z * Math.cos(a)),
    turn: t.turn + f.turn,
  }));
}
export function applyEntry(e: Entry): void {
  const next = posed(tool.now(), e, viewNow().figure);
  tool.edit((d) => {
    d.figures = next.figures;
    d.things = next.things;
  });
  const v = viewNow();
  if (v.follow)
    frame({
      yaw: e.yaw ?? DEFAULT_ANGLE.yaw,
      pitch: e.pitch ?? DEFAULT_ANGLE.pitch,
      crop: e.crop ?? 'full',
    });
}
export function applySaved(s: Saved): void {
  tool.edit((d) => {
    d.figures = s.figures;
    d.things = s.things;
  });
  if (viewNow().follow) frame();
}

/* ---------- 選取 ---------- */

/** 拖到某個把手時，「調整」那一頁跟著換 */
export function pickHandle(h: Handle, joint: import('@/core/doll/skeleton').Joint): void {
  const side = h.endsWith('L') ? 'L' : h.endsWith('R') ? 'R' : null;
  patchView({ joint, ...(side && limbOf(joint) !== 'hips' ? { hand: side } : {}) });
}
export const ownId = (): string => newId(OWN);
