/** 檢查整本書：接不到的段落、死路、可能卡住的地方；每一個結局最少幾步。純資料 */
import { type BookDoc, type Choice, type Ending, type Part, partName } from './model';

export type Problem =
  | { kind: 'empty'; part: string }
  | { kind: 'loose'; part: string; choice: number; fail: boolean }
  | { kind: 'dead'; part: string }
  | { kind: 'orphan'; part: string }
  | { kind: 'stuck'; part: string }
  | { kind: 'trapped'; part: string }
  | { kind: 'item'; part: string; item: string }
  | { kind: 'noEnding' };
/** 沒接好、死路要改；其他的只是提醒 */
export const isSerious = (p: Problem): boolean =>
  p.kind === 'loose' || p.kind === 'dead' || p.kind === 'noEnding';

/** 從這一段可以前往的段落（含失敗的那一邊） */
export const exitsOf = (p: Part): string[] => [
  ...new Set(
    p.choices.flatMap((c) => (c.roll === 'none' ? [c.to] : [c.to, c.fail])).filter(Boolean),
  ),
];
const always = (c: Choice) => c.need === 'none';

export interface Report {
  problems: Problem[];
  /** 從開頭走得到的段落 → 最少走幾步 */
  depth: Map<string, number>;
  endings: { id: string; kind: Exclude<Ending, ''>; steps: number | null }[];
  /** 全部幾個字 */
  words: number;
}
export function checkBook(d: BookDoc): Report {
  const by = new Map(d.parts.map((p) => [p.id, p]));
  const depth = new Map<string, number>();
  const queue = [d.parts[0]!.id];
  depth.set(queue[0]!, 0);
  /* 數值變成 0 會前往的段落：扣得到那個數值的地方都算走得到 */
  const falls = (p: Part) =>
    d.stats.flatMap((s) => (s.zero && (p.change[s.id] ?? 0) < 0 ? [s.zero] : []));
  for (let i = 0; i < queue.length; i++) {
    const p = by.get(queue[i]!)!;
    for (const to of [...exitsOf(p), ...falls(p)])
      if (by.has(to) && !depth.has(to)) {
        depth.set(to, depth.get(p.id)! + 1);
        queue.push(to);
      }
  }
  /* 走得到結局的段落（倒著找） */
  const ends = new Set(d.parts.filter((p) => p.ending).map((p) => p.id));
  for (let grew = true; grew; ) {
    grew = false;
    for (const p of d.parts)
      if (!ends.has(p.id) && [...exitsOf(p), ...falls(p)].some((x) => ends.has(x))) {
        ends.add(p.id);
        grew = true;
      }
  }
  const given = new Set<string>();
  const add = (t: string) => {
    for (const x of t.split(/[、,，;；\n]/)) if (x.trim()) given.add(x.trim());
  };
  add(d.bag);
  for (const p of d.parts) add(p.gain);
  const problems: Problem[] = [];
  for (const p of d.parts) {
    if (!p.text.trim()) problems.push({ kind: 'empty', part: p.id });
    if (!depth.has(p.id)) problems.push({ kind: 'orphan', part: p.id });
    if (p.ending) continue;
    p.choices.forEach((c, i) => {
      if (!c.to) problems.push({ kind: 'loose', part: p.id, choice: i, fail: false });
      if (c.roll !== 'none' && !c.fail)
        problems.push({ kind: 'loose', part: p.id, choice: i, fail: true });
      if (c.need === 'has' && c.item.trim() && !given.has(c.item.trim()))
        problems.push({ kind: 'item', part: p.id, item: c.item.trim() });
    });
    if (!p.choices.length) problems.push({ kind: 'dead', part: p.id });
    else {
      /* 有「有某樣東西」和「沒有某樣東西」成對時一定有一個能選 */
      const pair = p.choices.some(
        (a) =>
          a.need === 'has' &&
          p.choices.some((b) => b.need === 'lacks' && b.item.trim() === a.item.trim()),
      );
      if (!p.choices.some(always) && !pair) problems.push({ kind: 'stuck', part: p.id });
      if (!ends.has(p.id) && depth.has(p.id)) problems.push({ kind: 'trapped', part: p.id });
    }
  }
  const endings = d.parts
    .filter((p) => p.ending)
    .map((p) => ({
      id: p.id,
      kind: p.ending as Exclude<Ending, ''>,
      steps: depth.get(p.id) ?? null,
    }));
  if (!endings.length) problems.push({ kind: 'noEnding' });
  return {
    problems,
    depth,
    endings,
    words: [d.intro, ...d.parts.flatMap((p) => [p.text, ...p.choices.map((c) => c.text)])]
      .join('')
      .replace(/\s/g, '').length,
  };
}
/** 問題寫成一句話 */
export function problemText(d: BookDoc, p: Problem): string {
  if (p.kind === 'noEnding') return '還沒有任何一段是結局。';
  const i = d.parts.findIndex((x) => x.id === p.part);
  const name = `「${partName(d.parts[i]!, i)}」`;
  switch (p.kind) {
    case 'empty':
      return `${name}還沒有寫內文。`;
    case 'loose':
      return `${name}的第 ${p.choice + 1} 個選項${p.fail ? '擲骰失敗之後' : ''}還沒決定前往哪裡。`;
    case 'dead':
      return `${name}沒有選項，也沒有設成結局。`;
    case 'orphan':
      return `沒有任何選項會走到${name}。`;
    case 'stuck':
      return `${name}的選項都有條件，條件都不合時會卡住。`;
    case 'trapped':
      return `從${name}走不到任何結局。`;
    case 'item':
      return `${name}要用到「${p.item}」，但是整本書都沒有地方拿得到。`;
  }
}
