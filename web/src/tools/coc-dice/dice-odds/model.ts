import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'dice-odds';
export const MAX_SERIES = 4;
export interface OddsDoc {
  /** 固定四格：空的就不畫，顏色跟著格子走 */
  rows: { expr: string; name: string }[];
  view: 'each' | 'least' | 'most';
  target: number;
  skill: number;
  bonus: number;
  skillB: number;
  bonusB: number;
}
export const EXAMPLES: [name: string, rows: [string, string][], target: number][] = [
  [
    '優勢與劣勢',
    [
      ['1d20', '一般'],
      ['2d20kh1', '優勢'],
      ['2d20kl1', '劣勢'],
    ],
    15,
  ],
  [
    '能力值',
    [
      ['4d6kh3', '4d6 取三'],
      ['3d6', '3d6'],
      ['2d6+6', '2d6+6'],
    ],
    14,
  ],
  [
    '傷害',
    [
      ['1d8+1d4', '1d8＋1d4'],
      ['2d6', '2d6'],
      ['1d10+2', '1d10＋2'],
    ],
    10,
  ],
  [
    '骰池',
    [
      ['5d10>=7', '5 顆'],
      ['7d10>=7', '7 顆'],
      ['9d10>=7', '9 顆'],
    ],
    3,
  ],
  [
    '爆骰',
    [
      ['1d8!', '1d8 爆骰'],
      ['1d6!+1d6!', '2d6 爆骰'],
      ['1d8', '1d8'],
    ],
    8,
  ],
];
const pad = (rows: { expr: string; name: string }[]) =>
  Array.from({ length: MAX_SERIES }, (_, i) => rows[i] ?? { expr: '', name: '' });
export const fromExample = (rows: [string, string][]) =>
  pad(rows.map(([expr, name]) => ({ expr, name })));
export const initialDoc = (): OddsDoc => ({
  rows: fromExample(EXAMPLES[1]![1]),
  view: 'each',
  target: 14,
  skill: 60,
  bonus: 0,
  skillB: 45,
  bonusB: 0,
});
export function normalize(raw: unknown): OddsDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    rows: Array.isArray(d.rows)
      ? pad(
          asArray(d.rows)
            .slice(0, MAX_SERIES)
            .map((v) => ({
              expr: asText(asRecord(v).expr, '', 60),
              name: asText(asRecord(v).name, '', 16),
            })),
        )
      : f.rows,
    view: asOneOf(d.view, ['each', 'least', 'most'] as const, f.view),
    target: asInt(d.target, f.target, -9999, 99999),
    skill: asInt(d.skill, f.skill, 1, 150),
    bonus: asInt(d.bonus, 0, -2, 2),
    skillB: asInt(d.skillB, f.skillB, 1, 150),
    bonusB: asInt(d.bonusB, 0, -2, 2),
  };
}
export const tool = createDocTool<OddsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
