import { isSystem, type Outcome, type Roll } from '@/core/bcdice';
import {
  asArray,
  asBool,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';

export const TOOL_ID = 'any-dice';
export const OUTCOMES = ['critical', 'success', 'failure', 'fumble', 'plain'] as const;
export const TABLE_DICE = [
  '1D4',
  '1D6',
  '1D8',
  '1D10',
  '1D12',
  '1D20',
  '1D100',
  '2D6',
  '3D6',
  'D66',
] as const;
export type TableDice = (typeof TABLE_DICE)[number];
export interface Entry extends Roll {
  id: string;
  /** 幾點擲的（毫秒） */
  at: number;
  /** 系統 id；空字串＝自己的表 */
  system: string;
  command: string;
}
export interface Macro {
  id: string;
  name: string;
  command: string;
  /** 用哪個系統；空字串＝目前的系統 */
  system: string;
}
export interface OwnTable {
  id: string;
  name: string;
  dice: TableDice;
  /** 一行一個結果；沒寫數字就照順序 */
  rows: string;
}
export interface DiceDoc {
  system: string;
  pins: string[];
  command: string;
  /** 祕密擲骰：先蓋住 */
  secret: boolean;
  chinese: boolean;
  macros: Macro[];
  tables: OwnTable[];
  /** 新的在前面 */
  log: Entry[];
}
export const MAX_LOG = 100;
export const MAX_MACROS = 40;
export const MAX_TABLES = 30;
export const MAX_PINS = 12;
export const MAX_COMMAND = 200;
let count = 0;
export const freshId = (p: string): string =>
  `${p}${Date.now().toString(36)}${(count++).toString(36)}`;
export const newTable = (): OwnTable => ({
  id: freshId('t'),
  name: '',
  dice: '1D6',
  rows: '',
});
export const initialDoc = (): DiceDoc => ({
  system: 'Cthulhu7th:ChineseTraditional',
  pins: [
    'Cthulhu7th:ChineseTraditional',
    'Cthulhu:ChineseTraditional',
    'DungeonsAndDragons5',
    'SwordWorld2.5',
    'ShinobiGami',
    'Insane',
    'DiceBot',
  ],
  command: 'CC<=50',
  secret: false,
  chinese: true,
  macros: [
    { id: 'm1', name: '偵查', command: 'CC<=60', system: 'Cthulhu7th:ChineseTraditional' },
    { id: 'm2', name: '小刀傷害', command: '1D4+1D4', system: '' },
  ],
  tables: [
    {
      id: 't1',
      name: '走廊上聽見的聲音',
      dice: '1D6',
      rows: '水龍頭沒關緊的滴答聲\n有人在哼一首走音的歌\n樓上拖動椅子的聲音\n自己的腳步聲，慢了半拍\n電話響了一聲就停\n什麼都沒有，連冷氣都停了',
    },
  ],
  log: [],
});
const line = (v: unknown, max: number) => asText(v, '', max).replace(/[\r\n]+/g, ' ');
export function normalize(raw: unknown): DiceDoc {
  const d = asRecord(raw);
  const base = initialDoc();
  const list = <T>(
    v: unknown,
    max: number,
    make: (r: Record<string, unknown>) => T,
    old: T[],
  ): T[] =>
    Array.isArray(v)
      ? asArray(v)
          .slice(0, max)
          .map((x) => make(asRecord(x)))
      : old;
  return {
    system: isSystem(d.system) ? d.system : base.system,
    pins: Array.isArray(d.pins)
      ? [...new Set(asArray(d.pins).filter(isSystem))].slice(0, MAX_PINS)
      : base.pins,
    command: line(d.command ?? base.command, MAX_COMMAND),
    secret: asBool(d.secret, false),
    chinese: asBool(d.chinese, true),
    macros: list(
      d.macros,
      MAX_MACROS,
      (m) => ({
        id: asText(m.id, freshId('m'), 40),
        name: line(m.name, 30),
        command: line(m.command, MAX_COMMAND),
        system: isSystem(m.system) ? m.system : '',
      }),
      base.macros,
    ),
    tables: list(
      d.tables,
      MAX_TABLES,
      (t) => ({
        id: asText(t.id, freshId('t'), 40),
        name: line(t.name, 40),
        dice: asOneOf(t.dice, TABLE_DICE, '1D6'),
        rows: asText(t.rows, '', 6000),
      }),
      base.tables,
    ),
    log: list(
      d.log,
      MAX_LOG,
      (e) => ({
        id: asText(e.id, freshId('l'), 40),
        at: asInt(e.at, 0, 0, 1e14),
        system: isSystem(e.system) ? e.system : '',
        command: line(e.command, MAX_COMMAND),
        text: asText(e.text, '', 3000),
        outcome: asOneOf(e.outcome, OUTCOMES, 'plain') as Outcome,
        secret: asBool(e.secret, false),
        dice: asArray(e.dice)
          .slice(0, 60)
          .map((v) => {
            const x = asRecord(v);
            return {
              sides: asInt(x.sides, 6, 1, 100000),
              value: asInt(x.value, 1, 0, 100000),
              ...(x.tens === true ? { tens: true } : {}),
            };
          }),
      }),
      [],
    ),
  };
}
export const tool: DocTool<DiceDoc> = createDocTool<DiceDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});

/** 這種骰子擲得出來的數字，由小到大 */
export function faces(dice: TableDice): number[] {
  if (dice === 'D66')
    return [1, 2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3, 4, 5, 6].map((b) => a * 10 + b));
  const [n, s] = dice.split('D').map(Number) as [number, number];
  return Array.from({ length: n * s - n + 1 }, (_, i) => n + i);
}
export interface TableText {
  /** BCDice、CCFOLIA 用的寫法；沒有內容時 null */
  text: string | null;
  /** 還缺的數字 */
  missing: number[];
  /** 多出來、擲不到的行 */
  extra: number;
}
/** 一行一個結果 → 「1:結果」。自己寫了數字（3：… 或 3-5：…）的照寫的 */
export function tableText(t: OwnTable): TableText {
  const all = faces(t.dice);
  const rows = t.rows
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  const at = new Map<number, string>();
  const loose: string[] = [];
  for (const r of rows) {
    /* 「3.5 公尺」是小數，不是第 3 項 */
    const m = /^(\d+)(?:\s*[-~～]\s*(\d+))?\s*(?:[:：、]|\.(?!\d))\s*(.+)$/.exec(r);
    if (!m) {
      loose.push(r);
      continue;
    }
    const [a, b] = [Number(m[1]), Number(m[2] ?? m[1])];
    for (const n of all) if (n >= Math.min(a, b) && n <= Math.max(a, b)) at.set(n, m[3]!);
  }
  let i = 0;
  for (const n of all) if (!at.has(n) && i < loose.length) at.set(n, loose[i++]!);
  const missing = all.filter((n) => !at.has(n));
  if (!at.size) return { text: null, missing, extra: 0 };
  const name = t.name.trim() || '自己的表';
  return {
    text: [name, t.dice, ...all.filter((n) => at.has(n)).map((n) => `${n}:${at.get(n)}`)].join(
      '\n',
    ),
    missing,
    extra: loose.length - i,
  };
}
