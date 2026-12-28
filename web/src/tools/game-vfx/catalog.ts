/** 特效的目錄：名稱、分類、可以調的數值（effects.json 由 scripts/game-vfx-catalog.mjs 產生） */
import raw from './effects.json';
import type { Options, Value } from './fx';
import type { EffectId } from './loaders';
import type { Element, Kind } from './rules';
import { STAGING, type Staging } from './staging';

export type Param = { key: string } & (
  | { type: 'number'; min: number; max: number; value: number }
  | { type: 'whole'; min: number; max: number; value: number }
  | { type: 'color'; value: string }
  | { type: 'switch'; value: boolean }
  | { type: 'pick'; options: string[]; value: string }
);
export interface Effect {
  id: EffectId;
  name: string;
  note: string;
  kind: Kind;
  schools: Element[];
  load: 'low' | 'medium' | 'high';
  params: Param[];
}
/** 大小和「鏡頭：放大」一樣，只有會飛、會連線的特效調了才有差別 */
const sized = (id: EffectId) => ['fly', 'beam', 'swing'].includes(STAGING[id].act);
export const EFFECTS: readonly Effect[] = (raw as unknown as Effect[]).map((e) => ({
  ...e,
  params: e.params.filter((p) => p.key !== 'size' || sized(e.id)),
}));
const BY_ID = new Map(EFFECTS.map((e) => [e.id, e]));
export const isEffect = (id: unknown): id is EffectId => BY_ID.has(id as EffectId);
export const effectOf = (id: EffectId): Effect => BY_ID.get(id)!;
export const stagingOf = (id: EffectId): Staging => STAGING[id];

/** 只留這種特效有的、而且改過的；看不懂的丟掉 */
export function readOptions(id: EffectId, raw: Readonly<Record<string, unknown>>): Options {
  const out: Record<string, Value> = {};
  for (const p of effectOf(id).params) {
    const v = raw[p.key];
    if (v === undefined || v === p.value) continue;
    if (p.type === 'number' || p.type === 'whole') {
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      const n = Math.min(p.max, Math.max(p.min, v));
      out[p.key] = p.type === 'whole' ? Math.round(n) : n;
    } else if (p.type === 'color') {
      if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) out[p.key] = v.toLowerCase();
    } else if (p.type === 'switch') {
      if (typeof v === 'boolean') out[p.key] = v;
    } else if (p.type === 'pick' && p.options.includes(v as string)) out[p.key] = v as string;
  }
  return out;
}
/** 「維持幾秒」之類的設定比原本多了幾秒 */
export function longerOf(id: EffectId, options: Options): number {
  const { params } = effectOf(id);
  let more = 0;
  for (const key of STAGING[id].longer ?? []) {
    const plain = params.find((p) => p.key === key)?.value;
    more += Number(options[key] ?? plain) - Number(plain);
  }
  /* 電漿尖矢飛一段固定的距離：調快就早一點打中 */
  if (id === 'plasma-dart' && options.travelSpeed)
    more += 10.056 / Number(options.travelSpeed) - 0.419;
  return more;
}
