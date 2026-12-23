/** 規則的寫法 → 一條一條的資料；換行時每個字帶著自己的樣子。純計算 */
import { han } from '@/core/civilDate';
import { estimateTextWidth } from '@/core/vector';
import type { Numbering } from './model';

export type Style = 'plain' | 'black' | 'red';
export interface Run {
  text: string;
  style: Style;
}
export interface Rule {
  /** 編號；後來加的是 0 */
  no: number;
  struck: boolean;
  /** 別人用筆加的 */
  added: boolean;
  runs: Run[];
}
export function parseRuns(t: string): Run[] {
  const out: Run[] = [];
  for (const p of t.split(/(\[\[.*?\]\]|\(\(.*?\)\))/)) {
    if (!p) continue;
    const m = /^(?:\[\[(.*)\]\]|\(\((.*)\)\))$/.exec(p);
    if (!m) out.push({ text: p, style: 'plain' });
    else if (m[1] !== undefined) out.push({ text: m[1], style: 'black' });
    else if (m[2]) out.push({ text: m[2], style: 'red' });
  }
  return out.filter((r) => r.text);
}
export function parseRules(t: string, max: number): Rule[] {
  const out: Rule[] = [];
  let no = 0;
  for (const raw of t.trimEnd().split('\n')) {
    if (out.length >= max) break;
    const l = raw.trim();
    if (!l) {
      no++;
      continue;
    }
    const added = /^[+＋]/.test(l);
    const struck = /^[-－]/.test(l);
    const runs = parseRuns(added || struck ? l.slice(1).trim() : l);
    if (!runs.length) continue;
    out.push({ no: added ? 0 : ++no, added, struck, runs });
  }
  return out;
}
export const numberText = (n: number, kind: Numbering): string =>
  kind === 'dot'
    ? `${n}.`
    : kind === 'han'
      ? `${han(n)}、`
      : kind === 'article'
        ? `第${han(n)}條`
        : '●';

/** 換行：中文每個字能斷、英數一組；行首不放標點。回傳每一行的片段與位置 */
export function wrapRuns(
  runs: readonly Run[],
  size: number,
  max: number,
): { x: number; w: number; run: Run }[][] {
  const lines: { x: number; w: number; run: Run }[][] = [[]];
  let x = 0;
  const put = (text: string, w: number, style: Style) => {
    const row = lines.at(-1)!;
    const last = row.at(-1);
    if (last && last.run.style === style) {
      last.run = { text: last.run.text + text, style };
      last.w += w;
    } else row.push({ x, w, run: { text, style } });
    x += w;
  };
  for (const r of runs)
    for (const p of r.text.match(/[\u2e80-\u{10ffff}]|[^\s\u2e80-\u{10ffff}]+|\s+/gu) ?? []) {
      const w = estimateTextWidth(p, size);
      const tail = /^[，。、；：！？」』）…]/.test(p);
      if (x + w > max && x > 0 && !tail) {
        lines.push([]);
        x = 0;
        if (!p.trim()) continue;
      }
      put(p, w, r.style);
    }
  return lines.filter((l) => l.length);
}
export const plainRule = (r: Rule, kind: Numbering): string =>
  `${r.added ? '（手寫）' : `${numberText(r.no, kind)}${kind === 'dot' || kind === 'none' ? ' ' : kind === 'article' ? '　' : ''}`}${r.runs
    .map((v) => (v.style === 'black' ? '█'.repeat([...v.text].length) : v.text))
    .join('')}${r.struck ? '（劃掉）' : ''}`;
