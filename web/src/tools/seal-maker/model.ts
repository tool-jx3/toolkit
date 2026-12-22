import type { FontValue } from '@/core/fonts';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'seal-maker';
export const KINDS = ['round', 'square', 'rect', 'date', 'post', 'wax'] as const;
export type SealKind = (typeof KINDS)[number];
export const BORDERS = ['single', 'double', 'thickThin', 'none'] as const;

export interface SealDoc {
  kind: SealKind;
  /** 圓形的上弧、下弧；火漆不用 */
  top: string;
  bottom: string;
  /** 中間的字 */
  main: string;
  date: string;
  emblem: EmblemId | null;
  font: FontValue;
  /** 字的大小（%） */
  textSize: number;
  /** 弧形字的間距（%） */
  spacing: number;
  border: (typeof BORDERS)[number];
  borderWidth: number;
  /** 白字（白文）：底是滿的、字是空的 */
  white: boolean;
  /** 方印有幾行；0＝自動 */
  columns: number;
  /** 長條章直的寫 */
  vertical: boolean;
  /** 郵戳右邊的線 */
  lines: 'wave' | 'straight' | 'none';
  color: string;
  angle: number;
  /** 0～100 */
  lack: number;
  spread: number;
  rough: number;
  press: number;
  density: number;
  /** 火漆 */
  waxEdge: number;
  waxSunk: boolean;
  waxGloss: number;
  waxShadow: boolean;
  seed: number;
}

export const LIMITS = {
  textSize: [50, 150],
  spacing: [50, 200],
  borderWidth: [2, 30],
  columns: [0, 5],
  angle: [-90, 90],
  lack: [0, 100],
  spread: [0, 100],
  rough: [0, 100],
  press: [0, 100],
  density: [20, 100],
  waxEdge: [0, 100],
  waxGloss: [0, 100],
} as const;

const serif: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 900 };
const RED = '#c5262c';

const base: Omit<SealDoc, 'kind'> = {
  top: '北谷縣立精神療養院',
  bottom: '病歷專用章',
  main: '',
  date: '',
  emblem: 'star5',
  font: serif,
  textSize: 100,
  spacing: 100,
  border: 'thickThin',
  borderWidth: 12,
  white: false,
  columns: 0,
  vertical: false,
  lines: 'wave',
  color: RED,
  angle: -8,
  lack: 30,
  spread: 15,
  rough: 20,
  press: 35,
  density: 92,
  waxEdge: 45,
  waxSunk: false,
  waxGloss: 60,
  waxShadow: true,
  seed: 1,
};

/** 每一種章一開始的樣子（換種類時套用；顏色、字型、痕跡沿用現在的） */
export const PRESETS: Record<SealKind, Partial<SealDoc>> = {
  round: {
    top: base.top,
    bottom: base.bottom,
    main: '',
    emblem: 'star5',
    border: 'thickThin',
    borderWidth: 12,
  },
  square: { main: '北谷縣政府印', border: 'single', borderWidth: 22, columns: 0, white: false },
  rect: { main: '極機密', border: 'double', borderWidth: 10, vertical: false },
  date: {
    top: '北谷觀測站',
    bottom: '收發室',
    date: '1928. 11. 03',
    border: 'single',
    borderWidth: 9,
  },
  post: {
    top: 'ARKHAM, MASS.',
    bottom: 'U.S.A.',
    date: 'NOV 3\n6 PM\n1928',
    border: 'single',
    borderWidth: 7,
    lines: 'wave',
  },
  wax: { main: '', emblem: 'octopus' },
};

export const initialDoc = (): SealDoc => ({ ...base, kind: 'round' });

export function normalize(raw: unknown): SealDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'round');
  const f: SealDoc = { ...base, ...PRESETS[kind], kind };
  const font = asRecord(d.font);
  const int = (k: keyof typeof LIMITS) => asInt(d[k], f[k], LIMITS[k][0], LIMITS[k][1]);
  return {
    kind,
    top: asText(d.top, f.top, 40),
    bottom: asText(d.bottom, f.bottom, 40),
    main: asText(d.main, f.main, 60),
    date: asText(d.date, f.date, 60),
    emblem:
      d.emblem === null
        ? null
        : EMBLEM_IDS.includes(d.emblem as EmblemId)
          ? (d.emblem as EmblemId)
          : f.emblem,
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, serif.source),
      family: asText(font.family, serif.family, 200) || serif.family,
      weight: asInt(font.weight, serif.weight, 100, 900),
    },
    textSize: int('textSize'),
    spacing: int('spacing'),
    border: asOneOf(d.border, BORDERS, f.border),
    borderWidth: int('borderWidth'),
    white: asBool(d.white, f.white),
    columns: int('columns'),
    vertical: asBool(d.vertical, f.vertical),
    lines: asOneOf(d.lines, ['wave', 'straight', 'none'] as const, f.lines),
    color: asHex(d.color, INK[kind]),
    angle: int('angle'),
    lack: int('lack'),
    spread: int('spread'),
    rough: int('rough'),
    press: int('press'),
    density: int('density'),
    waxEdge: int('waxEdge'),
    waxSunk: asBool(d.waxSunk, f.waxSunk),
    waxGloss: int('waxGloss'),
    waxShadow: asBool(d.waxShadow, f.waxShadow),
    seed: asInt(d.seed, 1, 1, 9999),
  };
}

const INK: Record<SealKind, string> = {
  round: RED,
  square: RED,
  rect: RED,
  date: RED,
  post: '#23283a',
  wax: '#8e1b22',
};

/** 換種類：沒改過的（是某一種的預設）或空白的欄位換成新種類的預設，自己打的字、選的顏色留著 */
export function switchKind(d: SealDoc, kind: SealKind): void {
  const known = (key: keyof SealDoc) => [
    base[key as keyof typeof base],
    ...KINDS.map((k) => PRESETS[k][key]),
  ];
  const next = PRESETS[kind];
  for (const key of Object.keys(next) as (keyof SealDoc)[])
    if (d[key] === '' || known(key).includes(d[key]))
      (d as unknown as Record<string, unknown>)[key] = next[key];
  if (Object.values(INK).includes(d.color)) d.color = INK[kind];
  d.kind = kind;
}

export const tool = createDocTool<SealDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
