import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { createRandom, lightness } from '@/core/vector/kit';

export const TOOL_ID = 'flag-maker';
export const DIVISIONS = [
  'plain',
  'pale2',
  'pale3',
  'fess2',
  'fess3',
  'stripes',
  'quarter',
  'bend',
  'bendUp',
  'corners',
  'cross',
  'nordic',
  'saltire',
  'band',
  'hoist',
  'canton',
  'border',
  'rays',
  'lozenge',
] as const;
export const LAYOUTS = ['none', 'center', 'corner', 'hoist', 'row', 'triangle', 'ring'] as const;
export const SHAPES = ['rect', 'swallow', 'pennon', 'banner'] as const;
export interface FlagDoc {
  name: string;
  division: (typeof DIVISIONS)[number];
  /** 底色、第二色、第三色、圖案的顏色 */
  colors: [string, string, string, string];
  layout: (typeof LAYOUTS)[number];
  emblem: EmblemId;
  /** 圖案的大小（%） */
  size: number;
  shape: (typeof SHAPES)[number];
  ratio: '3:2' | '2:1' | '1:1';
  /** 飄得多大 */
  wind: number;
  sheet: number;
}
export const initialDoc = (): FlagDoc => ({
  name: '北谷王國',
  division: 'nordic',
  colors: ['#1d3a5f', '#f2efe4', '#b3261e', '#d9a62e'],
  layout: 'corner',
  emblem: 'star8',
  size: 100,
  shape: 'rect',
  ratio: '3:2',
  wind: 50,
  sheet: 1,
});
export function normalize(raw: unknown): FlagDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const c = Array.isArray(d.colors) ? d.colors : [];
  return {
    name: asText(d.name, f.name, 24),
    division: asOneOf(d.division, DIVISIONS, f.division),
    colors: f.colors.map((v, i) => asHex(c[i], v)) as FlagDoc['colors'],
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    size: asInt(d.size, f.size, 40, 180),
    shape: asOneOf(d.shape, SHAPES, f.shape),
    ratio: asOneOf(d.ratio, ['3:2', '2:1', '1:1'] as const, f.ratio),
    wind: asInt(d.wind, f.wind, 0, 100),
    sheet: asInt(d.sheet, 1, 1, 99999),
  };
}
export const tool = createDocTool<FlagDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 用得到幾種顏色（不含圖案） */
export const colorCount = (v: FlagDoc['division']): number =>
  v === 'plain'
    ? 1
    : ['pale3', 'fess3', 'cross', 'nordic', 'saltire', 'hoist', 'canton'].includes(v)
      ? 3
      : 2;

const LIGHT = ['#f4f1e6', '#e3b23c', '#f2d16b', '#d8dde2', '#f0d9b5'];
const DEEP = [
  '#1d3a5f',
  '#8f1d1d',
  '#1f5a3c',
  '#25232a',
  '#4b2a63',
  '#2b6cb0',
  '#b3261e',
  '#7a4a1e',
  '#0f6b6b',
  '#5b1a33',
];
/** 隨機一面：深淺相間，圖案和它底下的顏色一定看得清楚 */
export function randomFlag(
  seed: string,
): Pick<FlagDoc, 'division' | 'colors' | 'layout' | 'emblem' | 'size'> {
  const r = createRandom(`flag-${seed}`);
  const division = r.pick(DIVISIONS);
  const flip = r.next() < 0.35;
  const deep = r.pick(DEEP);
  const deep2 = r.pick(DEEP.filter((c) => c !== deep));
  const light = r.pick(LIGHT);
  const [a, b, c] = flip ? [light, deep, r.next() < 0.5 ? light : deep2] : [deep, light, deep2];
  const plainish = ['plain', 'border', 'lozenge', 'band'].includes(division);
  const busy = ['stripes', 'quarter', 'corners', 'cross', 'nordic', 'saltire', 'band'].includes(
    division,
  );
  const layout = busy
    ? r.pick(['none', 'corner', 'corner', 'center'] as const)
    : division === 'canton'
      ? 'corner'
      : division === 'hoist'
        ? r.pick(['hoist', 'none'] as const)
        : plainish
          ? r.pick(['center', 'center', 'ring', 'triangle', 'row'] as const)
          : division === 'bend' || division === 'bendUp'
            ? r.pick(['center', 'none', 'none'] as const)
            : r.pick(['center', 'none', 'corner'] as const);
  const colors: FlagDoc['colors'] = [a!, b!, c!, light];
  const under = groundOf(division, layout, colors);
  colors[3] = lightness(under) > 0.55 ? r.pick(DEEP) : r.pick(LIGHT.slice(0, 3));
  /* 壓在深淺兩色的交界上：換成兩邊都看得清楚的紅或藍 */
  if (
    layout === 'center' &&
    ['pale2', 'fess2', 'quarter', 'bend', 'bendUp', 'corners', 'stripes', 'rays'].includes(division)
  )
    colors[3] = /^#(8f1d1d|b3261e|5b1a33|7a4a1e)$/.test(deep) ? '#1d3a5f' : '#c22b20';
  return { division, colors, layout, emblem: r.pick(EMBLEM_IDS), size: 100 };
}
/** 圖案（中央那一個）底下是什麼顏色 */
export function groundOf(
  v: FlagDoc['division'],
  layout: FlagDoc['layout'],
  c: FlagDoc['colors'],
): string {
  if (layout === 'corner') return v === 'canton' ? c[2] : v === 'border' ? c[0] : c[0];
  if (layout === 'hoist') return v === 'hoist' ? c[2] : c[0];
  switch (v) {
    case 'pale3':
    case 'fess3':
    case 'lozenge':
      return c[1];
    case 'cross':
    case 'nordic':
    case 'saltire':
      return c[2];
    case 'band':
      return c[1];
    default:
      return c[0];
  }
}
