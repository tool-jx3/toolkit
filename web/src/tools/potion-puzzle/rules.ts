/** 調藥推理：配方、幾次失敗的紀錄（純計算） */
import { createRandom } from '@/core/vector/kit';

export const MIN_KINDS = 4;
export const MAX_KINDS = 8;
export const MIN_SLOTS = 3;
export const MAX_SLOTS = 5;

/** 材料與順序都對、材料對但順序不對。自給自足：會用 `toString()` 放進玩家的 HTML */
export function compare(guess: readonly number[], recipe: readonly number[]): [number, number] {
  let hit = 0;
  const a: number[] = [];
  const b: number[] = [];
  guess.forEach((g, i) => {
    if (g === recipe[i]) hit++;
    else {
      a.push(g);
      b.push(recipe[i]!);
    }
  });
  let near = 0;
  for (const g of a) {
    const at = b.indexOf(g);
    if (at >= 0) {
      near++;
      b.splice(at, 1);
    }
  }
  return [hit, near];
}
export interface Trial {
  guess: number[];
  hit: number;
  near: number;
}
export interface Potion {
  kinds: number;
  slots: number;
  recipe: number[];
  /** 這些紀錄合起來只剩一種配方 */
  trials: Trial[];
}
/** 所有的配方 */
function every(kinds: number, slots: number, repeat: boolean): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < slots; i++)
    out = out.flatMap((p) =>
      Array.from({ length: kinds }, (_, k) => k)
        .filter((k) => repeat || !p.includes(k))
        .map((k) => [...p, k]),
    );
  return out;
}
const fits = (r: readonly number[], t: Trial) => {
  const [h, n] = compare(t.guess, r);
  return h === t.hit && n === t.near;
};
/** 和紀錄都對得起來的配方 */
export const candidates = (
  kinds: number,
  slots: number,
  repeat: boolean,
  trials: readonly Trial[],
): number[][] => every(kinds, slots, repeat).filter((r) => trials.every((t) => fits(r, t)));

export function makePotion(o: {
  kinds: number;
  slots: number;
  repeat: boolean;
  seed: number;
}): Potion {
  const kinds = Math.min(MAX_KINDS, Math.max(MIN_KINDS, o.kinds));
  const slots = Math.min(
    MAX_SLOTS,
    Math.max(MIN_SLOTS, o.repeat ? o.slots : Math.min(o.slots, kinds)),
  );
  const r = createRandom(`potion-${kinds}-${slots}-${o.repeat}-${o.seed}`);
  const all = every(kinds, slots, o.repeat);
  const recipe = r.pick(all);
  let left = all;
  let trials: Trial[] = [];
  /* 每次從幾個猜法裡挑一個：有刪掉一些、又不會一次刪太多 */
  while (left.length > 1) {
    let best: { t: Trial; rest: number[][]; cost: number } | null = null;
    for (let k = 0; k < 14; k++) {
      const guess = r.pick(k % 2 ? left : all);
      const [hit, near] = compare(guess, recipe);
      if (hit === slots) continue;
      const t = { guess, hit, near };
      const rest = left.filter((x) => fits(x, t));
      if (rest.length === left.length) continue;
      const cost = Math.abs(Math.log(rest.length / left.length) + 1.5) + r.next() * 0.3;
      if (!best || cost < best.cost) best = { t, rest, cost };
    }
    if (!best) continue;
    trials.push(best.t);
    left = best.rest;
  }
  /* 拿掉多餘的 */
  for (let i = trials.length - 1; i >= 0; i--) {
    const less = trials.filter((_, k) => k !== i);
    if (all.filter((x) => less.every((t) => fits(x, t))).length === 1) trials = less;
  }
  return { kinds, slots, recipe, trials };
}
