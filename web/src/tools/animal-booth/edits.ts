/** 幾個一次改好幾個地方的動作 */
import type { AnimalId } from './animals';
import { type BoothDoc, MAX_KEPT, tool } from './model';
import { rollDoll } from './scripts';
import { patchView, viewNow } from './session';
import { animalOf, newAct, newDoll, nude, outfit, type SetId } from './sets';
import { type Act, type DollDoc, MAX_DOLLS, type Slot, type Wear } from './types';

const at = (d: BoothDoc): number => Math.min(viewNow().doll, d.dolls.length - 1);
export const dollNow = (d: BoothDoc): DollDoc => d.dolls[at(d)] as DollDoc;
export const editDoll = (f: (doll: DollDoc) => void) => tool.edit((d) => f(dollNow(d)));
export const actNow = (d: BoothDoc): Act => {
  const c = d.cuts[viewNow().cut] ?? d.cuts[0];
  return (c?.acts[at(d)] ?? c?.acts[0]) as Act;
};
export const editAct = (f: (a: Act) => void) => tool.edit((d) => f(actNow(d)));

/** 加一隻，站在最右邊 */
export function addDoll(doll: DollDoc, prop: Wear | null = null): void {
  if (tool.now().dolls.length >= MAX_DOLLS) return;
  tool.edit((d) => {
    const n = d.dolls.length;
    d.dolls.push(structuredClone(doll));
    for (const [i, c] of d.cuts.entries()) {
      /* 姿勢跟著前面的人，左右相反；不要大家都站好 */
      const same = c.acts[n - 1];
      c.acts[n] = newAct(same?.pose, same?.mood, {
        flip: !same?.flip,
        gaze: same?.gaze ?? 'front',
        prop: i % 2 ? null : prop,
      });
      if (n + 1 >= 3 && c.group === 'row') c.group = 'rows';
    }
  });
  patchView({ doll: tool.now().dolls.length - 1 });
}
export function removeDoll(i: number): void {
  tool.edit((d) => {
    if (d.dolls.length < 2) return;
    d.dolls.splice(i, 1);
    for (const c of d.cuts) {
      c.acts.splice(i, 1);
      c.acts.push(newAct());
      if (d.dolls.length < 3 && c.group === 'rows') c.group = 'row';
    }
  });
  patchView({ doll: Math.max(0, Math.min(i, tool.now().dolls.length - 1)) });
}
/** 往左、往右換位置 */
export function swapDoll(i: number, by: -1 | 1): void {
  const j = i + by;
  tool.edit((d) => {
    const [a, b] = [d.dolls[i], d.dolls[j]];
    if (!a || !b) return;
    d.dolls[i] = b;
    d.dolls[j] = a;
    for (const c of d.cuts) {
      const [p, q] = [c.acts[i], c.acts[j]];
      if (p && q) {
        c.acts[i] = q;
        c.acts[j] = p;
      }
    }
  });
  if (tool.now().dolls[j]) patchView({ doll: j });
}
/** 換成別種動物：衣服、名字、眼睛的樣子留著 */
export const becomeAnimal = (id: AnimalId) =>
  editDoll((d) => {
    const n = newDoll(id);
    Object.assign(d, animalOf(id));
    d.face.left = n.face.left;
    d.face.right = n.face.right;
  });
const giveProp = (d: BoothDoc, prop: Wear | null) => {
  const i = at(d);
  for (const [k, c] of d.cuts.entries()) {
    const a = c.acts[i];
    if (a) a.prop = prop && k % 2 === 0 ? structuredClone(prop) : null;
  }
};
export const wearSet = (id: SetId) =>
  tool.edit((d) => {
    const o = outfit(id);
    dollNow(d).wear = o.wear;
    giveProp(d, o.prop);
  });
export const undress = () =>
  tool.edit((d) => {
    dollNow(d).wear = nude();
    giveProp(d, null);
  });
export const setWear = (slot: Slot, w: Wear | null) =>
  editDoll((d) => {
    d.wear[slot] = w;
  });
/** 隨機一隻；all＝全部的都換 */
export function reroll(all: boolean): void {
  tool.edit((d) => {
    const list = all ? d.dolls.map((_, i) => i) : [at(d)];
    for (const i of list) {
      const r = rollDoll();
      const old = d.dolls[i];
      d.dolls[i] = { ...r.doll, name: old?.name ?? '' };
      for (const [k, c] of d.cuts.entries()) {
        const a = c.acts[i];
        if (a) a.prop = r.prop && k % 2 === 0 ? structuredClone(r.prop) : null;
      }
    }
  });
}
export function keepDoll(): boolean {
  const now = tool.now();
  if (now.kept.length >= MAX_KEPT) return false;
  const prop = now.cuts.map((c) => c.acts[at(now)]?.prop).find((p) => p) ?? null;
  tool.edit((d) => {
    d.kept.push({ doll: structuredClone(dollNow(now)), prop: structuredClone(prop) });
  });
  return true;
}
