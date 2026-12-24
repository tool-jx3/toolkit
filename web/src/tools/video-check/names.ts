/** 檔名的檢查（純計算）：照格式、編號有沒有跳號或重複、會在別的電腦出問題的字 */

export type NameProblem =
  | { kind: 'pattern'; file: string }
  | { kind: 'letters'; file: string; found: string }
  | { kind: 'space'; file: string }
  | { kind: 'leftover'; file: string; found: string }
  | { kind: 'same'; files: string[]; number: number }
  | { kind: 'missing'; numbers: number[] };

const stem = (name: string): string => name.replace(/\.[a-z0-9]{2,5}$/i, '');
const quote = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 格式：`#` 是一個數字、`*` 是任何字、其他照寫。連在一起最長的 `#` 是鏡頭（或檔案）的編號，一樣長時取前面的。
 * 例：作品名_ep##_c###_v#
 */
export function readPattern(pattern: string): { test: RegExp; group: number } | null {
  const p = pattern.trim();
  if (!p) return null;
  const parts = p.match(/#+|\*+|[^#*]+/g) ?? [];
  let group = 0;
  let longest = 0;
  let n = 0;
  const source = parts
    .map((s) => {
      if (s[0] === '#') {
        n++;
        if (s.length > longest) {
          longest = s.length;
          group = n;
        }
        return `(\\d{${s.length}})`;
      }
      return s[0] === '*' ? '.+?' : quote(s);
    })
    .join('');
  return { test: new RegExp(`^${source}$`, 'u'), group };
}

const BAD = /[\\/:*?"<>|\p{Cc}]/u;
/** 全形的英數與標點：看起來一樣，排序和搜尋會錯 */
const WIDE = /[\uff01-\uff5e]/u;
const LEFTOVER =
  /(最終|最後版|真的最後|定稿\d*版?|新版|舊版|複本|副本|拷貝|未命名|(?:^|[\s_-])(?:final|copy|untitled|new|test|tmp|output)(?=$|[\s_\-\d])|\(\d+\)|（\d+）)/iu;

export function checkNames(names: readonly string[], pattern: string): NameProblem[] {
  const out: NameProblem[] = [];
  const rule = readPattern(pattern);
  const numbers = new Map<number, string[]>();
  for (const file of names) {
    const s = stem(file);
    const hit = rule?.test.exec(s);
    if (rule && !hit) out.push({ kind: 'pattern', file });
    const bad = BAD.exec(s)?.[0] ?? WIDE.exec(s)?.[0];
    if (bad) out.push({ kind: 'letters', file, found: bad });
    if (/\s/u.test(s)) out.push({ kind: 'space', file });
    const left = LEFTOVER.exec(s);
    if (left) out.push({ kind: 'leftover', file, found: left[0].replace(/^[\s_-]/, '') });
    if (rule?.group && hit) {
      const n = Number(hit[rule.group]);
      numbers.set(n, [...(numbers.get(n) ?? []), file]);
    }
  }
  for (const [number, files] of [...numbers].sort((a, b) => a[0] - b[0]))
    if (files.length > 1) out.push({ kind: 'same', files, number });
  const all = [...numbers.keys()].sort((a, b) => a - b);
  if (all.length > 1) {
    const missing: number[] = [];
    for (let n = all[0]! + 1; n < all.at(-1)! && missing.length < 60; n++)
      if (!numbers.has(n)) missing.push(n);
    if (missing.length) out.push({ kind: 'missing', numbers: missing });
  }
  return out;
}
