import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { THEME_COLOR } from './strings';

export const TOOL_ID = 'area-marker';
export const AREA_KINDS = ['circle', 'cone', 'line', 'square', 'ring'] as const;
export type AreaKind = (typeof AREA_KINDS)[number];
export const THEMES = ['plain', 'fire', 'ice', 'poison', 'bolt', 'holy', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export const LOOKS = ['badge', 'tag', 'ring'] as const;
export type Look = (typeof LOOKS)[number];
export const MAX_MARKS = 40;
export interface Mark {
  id: string;
  name: string;
  emblem: EmblemId;
  color: string;
}
export interface AreaDoc {
  kind: AreaKind;
  /** 半徑、長度、邊長（格） */
  size: number;
  /** 直線的寬、環形裡面空的半徑（格） */
  width: number;
  /** 扇形的角度 */
  angle: number;
  /** 朝哪裡（度；0 朝右，順時針） */
  turn: number;
  /** 起點在格子的角或格子的中間 */
  origin: 'corner' | 'cell';
  /** 一格幾 px、代表多少 */
  cell: number;
  unit: string;
  per: number;
  theme: Theme;
  color: string;
  /** 填色的濃淡，% */
  alpha: number;
  cells: boolean;
  grid: boolean;
  label: string;
  showSize: boolean;
  look: Look;
  marks: Mark[];
  /** 印出來的直徑（公釐）、每種幾個 */
  mm: number;
  copies: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
const MARKS: readonly [string, EmblemId, string][] = [
  ['中毒', 'skull', '#5d8f2c'],
  ['燃燒', 'flame', '#e0561f'],
  ['流血', 'drop', '#b3202a'],
  ['麻痺', 'lightning', '#c79a12'],
  ['冰凍', 'comet', '#3b9ccc'],
  ['目盲', 'eye', '#4a5361'],
  ['耳聾', 'bell', '#7a6a4f'],
  ['魅惑', 'heart', '#d1497f'],
  ['恐懼', 'raven', '#4b3a75'],
  ['石化', 'mountain', '#7b7f86'],
  ['束縛', 'spider', '#6a4a35'],
  ['倒地', 'horseshoe', '#8a5a2b'],
  ['昏迷', 'hourglass', '#37507d'],
  ['隱形', 'crescent', '#5b7fa6'],
  ['加速', 'feather', '#2b9a86'],
  ['祝福', 'sun', '#d9a21b'],
  ['詛咒', 'moth', '#6c2f6b'],
  ['專注', 'candle', '#c2741f'],
  ['狂暴', 'axe', '#a32a1c'],
  ['護盾', 'tower', '#2f6db0'],
];
export const initialDoc = (): AreaDoc => ({
  kind: 'circle',
  size: 4,
  width: 1,
  angle: 53,
  turn: 0,
  origin: 'corner',
  cell: 72,
  unit: '呎',
  per: 5,
  theme: 'fire',
  color: THEME_COLOR.fire,
  alpha: 42,
  cells: true,
  grid: false,
  label: '火球',
  showSize: true,
  look: 'badge',
  marks: MARKS.map(([name, emblem, color], i) => ({ id: `m${i + 1}`, name, emblem, color })),
  mm: 25,
  copies: 1,
});
export function normalize(raw: unknown): AreaDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const theme = asOneOf(d.theme, THEMES, f.theme);
  const kind = asOneOf(d.kind, AREA_KINDS, f.kind);
  const size = asInt(d.size, f.size, 1, 24);
  const ids = new Set<string>();
  return {
    kind,
    size,
    width: asInt(d.width, f.width, 1, 12),
    angle: asInt(d.angle, f.angle, 15, 180),
    turn: asInt(d.turn, 0, 0, 345),
    origin: asOneOf(d.origin, ['corner', 'cell'] as const, f.origin),
    cell: asInt(d.cell, f.cell, 20, 150),
    unit: asText(d.unit, f.unit, 6),
    per: asInt(d.per, f.per, 1, 100),
    theme,
    color: asHex(d.color, THEME_COLOR[theme]),
    alpha: asInt(d.alpha, f.alpha, 0, 100),
    cells: asBool(d.cells, f.cells),
    grid: asBool(d.grid, f.grid),
    label: asText(d.label, f.label, 20),
    showSize: asBool(d.showSize, f.showSize),
    look: asOneOf(d.look, LOOKS, f.look),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks)
          .slice(0, MAX_MARKS)
          .map((v, i): Mark => {
            const m = asRecord(v);
            let id = asText(m.id, '', 40);
            for (let n = i + 1; !id || ids.has(id); n++) id = `m${n}`;
            ids.add(id);
            return {
              id,
              name: asText(m.name, '', 8),
              emblem: asOneOf(m.emblem, EMBLEM_IDS, 'roundel'),
              color: asHex(m.color, '#4a5361'),
            };
          })
      : f.marks,
    mm: asInt(d.mm, f.mm, 12, 60),
    copies: asInt(d.copies, f.copies, 1, 12),
  };
}
export const tool = createDocTool<AreaDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
