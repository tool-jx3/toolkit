/** 「我的隨機表」：直接讀各工具自動存檔裡的表，不用另外存一份。只讀，不改。 */
import { parseWeighted } from '@/core/weighted';
import { fromLines, type RollTable } from './index';

export interface MyTable extends RollTable {
  id: string;
  /** 哪個工具的 */
  from: string;
}
type Raw = Record<string, unknown>;
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): Raw[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [];

const READ: Record<string, (d: Raw) => RollTable[]> = {
  'any-dice': (d) => list(d.tables).map((t) => fromLines(text(t.name), text(t.dice), text(t.rows))),
  'table-buttons': (d) =>
    list(d.tables).map((t) => ({
      name: text(t.name),
      dice: text(t.dice),
      lines: list(t.rows).map((r) => ({ range: text(r.range), text: text(r.text), weight: 1 })),
    })),
  'explore-turns': (d) =>
    list(d.tables).map((t) => ({
      name: text(t.name),
      dice: text(t.dice),
      lines: list(t.rows).map((r) => ({
        range: text(r.roll),
        text: `${text(r.name)}${text(r.count) && text(r.count) !== '1' ? ` ×${text(r.count)}` : ''}${text(r.note) ? `：${text(r.note)}` : ''}`,
        weight: 1,
      })),
    })),
  'solo-oracle': (d) =>
    list(d.tables).map((t) => ({
      name: text(t.name),
      dice: '',
      lines: parseWeighted(text(t.list)).map((w) => ({ range: '', ...w })),
    })),
  'spin-wheel': (d) => [
    {
      name: text(d.title),
      dice: '',
      lines: parseWeighted(text(d.list)).map((w) => ({ range: '', ...w })),
    },
  ],
  /* 每一項都是一般的字的表才列；會再抽別的表的離開那裡就沒有意義 */
  'fantasy-gen': (d) =>
    list(d.customs).flatMap((c) => {
      const out: RollTable[] = [];
      for (const row of text(c.text).split('\n')) {
        if (!row.trim() || row.startsWith('#')) continue;
        if (!/^\s/.test(row)) out.push({ name: row.trim(), dice: '', lines: [] });
        else {
          const m = /^(.*\S)\s*\^\s*(\d+)$/.exec(row.trim());
          out[out.length - 1]?.lines.push({
            range: '',
            text: m ? m[1]! : row.trim(),
            weight: m ? Number(m[2]) : 1,
          });
        }
      }
      return out.filter((t) => t.lines.every((l) => !/[{[]/.test(l.text)));
    }),
};
export const TABLE_TOOLS = Object.keys(READ);

/** 除了 `except`（自己）以外的工具裡，有內容的表 */
export function readTables(except = ''): MyTable[] {
  return TABLE_TOOLS.filter((id) => id !== except).flatMap((from) => {
    let data: unknown;
    try {
      data = JSON.parse(localStorage.getItem(`trpg-toolkit:${from}`) ?? 'null')?.state?.data;
    } catch {
      return [];
    }
    if (!data || typeof data !== 'object') return [];
    return READ[from]!(data as Raw).flatMap((t, i) => {
      const lines = t.lines.filter((l) => l.text.trim());
      return lines.length ? [{ ...t, lines, name: t.name.trim(), id: `${from}:${i}`, from }] : [];
    });
  });
}
