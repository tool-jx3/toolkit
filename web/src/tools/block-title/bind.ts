/** 欄位接到「選到的那一段」。 */
import { createDocFields } from '@/ui/docFields';
import { pickedIndex } from '@/ui/PickList';
import { type LayerDoc, layerFrom, type NumberKey, RANGE, type TitleDoc, tool } from './model';
import { useView, viewNow } from './session';

export const F = createDocFields(tool);
export const keysOf = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];

export function usePicked(): LayerDoc | undefined {
  const id = useView((s) => s.data.layer);
  const layers = tool.use((d) => d.layers);
  return layers[pickedIndex(layers, id)];
}
export const pickedNow = (d: TitleDoc): LayerDoc | undefined =>
  d.layers[pickedIndex(d.layers, viewNow().layer)];
/** 改選到的那一段 */
export const change = (fn: (l: LayerDoc, d: TitleDoc) => void) =>
  tool.edit((d) => {
    const l = pickedNow(d);
    if (l) fn(l, d);
  });
/** 清單是空的時候給一個不會用到的 */
const SPARE = layerFrom({ id: 'none' });
export const of = <V>(get: (l: LayerDoc) => V, set: (l: LayerDoc, v: V) => void) => ({
  get: (d: TitleDoc) => get(pickedNow(d) ?? SPARE),
  set: (d: TitleDoc, v: V) => {
    const l = pickedNow(d);
    if (l) set(l, v);
  },
});
export const on = <K extends keyof LayerDoc>(k: K) =>
  of(
    (l) => l[k],
    (l, v: LayerDoc[K]) => {
      l[k] = v;
    },
  );
/** 數字欄位：範圍和讀檔用同一份 */
export const num = <K extends NumberKey>(k: K) => ({
  min: RANGE[k][0] as number,
  max: RANGE[k][1] as number,
  ...of(
    (l) => l[k] as number,
    (l, v: number) => {
      (l as Record<NumberKey, number>)[k] = v;
    },
  ),
});
