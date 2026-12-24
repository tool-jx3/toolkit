import { asBool, asNumber, asOneOf, asRecord, createDocTool } from '@/core/storage';
import { DEMOS, defaults, demoOf, ENGINES, type Engine } from './rules';
import type { Demo, Param, Vals } from './types';

export const TOOL_ID = 'game-feel';
export const LAYOUTS = ['stack', 'side', 'on'] as const;
export type Layout = (typeof LAYOUTS)[number];
export interface FeelDoc {
  demo: string;
  /** 只存改過的示範 */
  values: Record<string, Vals>;
  engine: Engine;
  sound: boolean;
  /** 動圖：上下、左右、只有用了技巧的那一格 */
  layout: Layout;
  /** 動圖上面有沒有名字與結果 */
  heads: boolean;
  /** HTML 裡讓對方也能調數字 */
  knobs: boolean;
}
export const initialDoc = (): FeelDoc => ({
  demo: DEMOS[0]!.id,
  values: {},
  engine: 'any',
  sound: false,
  layout: 'stack',
  heads: true,
  knobs: true,
});
export const range = (p: Param): readonly [number, number] =>
  p.opts ? [0, p.opts.length - 1] : [p.min ?? 0, p.max ?? 1];
const isWhole = (p: Param) => !!p.opts || p.max === undefined;
export function tidyValues(d: Demo, raw: unknown): Vals {
  const r = asRecord(raw);
  return Object.fromEntries(
    Object.entries(d.params).map(([k, p]) => {
      const v = asNumber(r[k], p.v, ...range(p));
      return [k, isWhole(p) ? Math.round(v) : v];
    }),
  );
}
export function normalize(raw: unknown): FeelDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const values = asRecord(d.values);
  return {
    demo: asOneOf(
      d.demo,
      DEMOS.map((x) => x.id),
      f.demo,
    ),
    values: Object.fromEntries(
      DEMOS.filter((x) => values[x.id]).map((x) => [x.id, tidyValues(x, values[x.id])]),
    ),
    engine: asOneOf(d.engine, ENGINES, f.engine),
    sound: asBool(d.sound, f.sound),
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    heads: asBool(d.heads, f.heads),
    knobs: asBool(d.knobs, f.knobs),
  };
}
export const tool = createDocTool<FeelDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 示範現在的數字（沒改過就是預設） */
export const valuesOf = (d: FeelDoc, id = d.demo): Vals => d.values[id] ?? defaults(demoOf(id));
