import type { PageDoc } from './model';
import {
  type Duel,
  isAttack,
  type Kind,
  type PageOdds,
  percent,
  type Side,
  type Step,
} from './rules';

export const KIND_LABEL: Record<Kind, string> = {
  slash: '斬擊',
  pierce: '突刺',
  blunt: '打擊',
  block: '防禦',
  evade: '迴避',
};
export const SIDE_LABEL: Record<Side, string> = { a: '左邊', b: '右邊' };
export const S = {
  name: '戰鬥書頁',
  usage: [
    '一張書頁上有最多 5 顆骰子，每顆有種類（斬擊、突刺、打擊、防禦、迴避）和點數範圍；做成卡片圖，兩張可以對打。',
    '對打時照順序一顆對一顆：攻擊對攻擊，大的打中；攻擊對防禦，傷害是差值，防禦贏了就把差值變成對方的震退。',
    '迴避贏了就躲開，而且這顆迴避骰留著對下一顆；平手兩顆都用掉。一邊的骰子用完，另一邊剩下的攻擊骰直接打中。',
    '「誰打得多」是全部算過一遍的機率，不是抽樣；勝負表也列出每一顆對每一顆的勝率。',
    '骰子後面的效果只寫在卡上，不會算進機率。',
    '「動畫」照號碼打一次：按「再打一次」換一次，或指定要哪邊贏。',
  ],
} as const;
export const whoOf = (d: PageDoc, s: Side): string => d[s].who.trim() || SIDE_LABEL[s];
/** 這一步發生什麼事 */
export function stepText(d: PageDoc, v: Step): string {
  const { hit } = v;
  if (hit.winner === null) return '兩邊都沒有攻擊';
  if (hit.winner === 'tie') return '平手';
  const win = hit.winner;
  const lose: Side = win === 'a' ? 'b' : 'a';
  if (hit.keep) return `${whoOf(d, win)}躲開了，迴避骰留著`;
  if (hit.push[lose]) return `${whoOf(d, win)}擋下，${whoOf(d, lose)}震退 ${hit.push[lose]}`;
  return `${whoOf(d, lose)}受到 ${hit.hurt[lose]} 點傷害`;
}
export function duelLog(d: PageDoc, r: Duel): string {
  const face = (s: Side, i: number, v: number) => {
    const x = d[s].dice[i];
    return x ? `${whoOf(d, s)} ${KIND_LABEL[x.kind]} ${v}` : `${whoOf(d, s)} 沒有骰子`;
  };
  return [
    `${whoOf(d, 'a')}「${d.a.name.trim()}」對 ${whoOf(d, 'b')}「${d.b.name.trim()}」`,
    ...r.steps.map(
      (v, i) =>
        `${i + 1}. ${face('a', v.i, v.x)}　對　${face('b', v.j, v.y)}　→　${stepText(d, v)}`,
    ),
    `${whoOf(d, 'a')}受到 ${r.hurt.a} 點傷害、震退 ${r.push.a}；${whoOf(d, 'b')}受到 ${r.hurt.b} 點傷害、震退 ${r.push.b}。`,
  ].join('\n');
}
export function oddsLine(d: PageDoc, o: PageOdds): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  return `打出的傷害比較多：${whoOf(d, 'a')} ${percent(o.a)}、${whoOf(d, 'b')} ${percent(o.b)}、一樣 ${percent(o.even)}。平均打出：${whoOf(d, 'a')} ${r(o.hurt.b)} 點、${whoOf(d, 'b')} ${r(o.hurt.a)} 點。`;
}
export const rangeText = (x: { min: number; max: number }): string =>
  x.min === x.max ? String(x.min) : `${Math.min(x.min, x.max)}～${Math.max(x.min, x.max)}`;
export const pageText = (d: PageDoc, s: Side): string => {
  const p = d[s];
  return [
    `【${p.name.trim()}】費用 ${p.cost}${p.rank.trim() ? `　${p.rank.trim()}` : ''}`,
    p.text.trim(),
    ...p.dice.map(
      (x) =>
        `${isAttack(x.kind) ? '◆' : '◇'} ${KIND_LABEL[x.kind]} ${rangeText(x)}${x.note.trim() ? `　${x.note.trim()}` : ''}`,
    ),
  ]
    .filter(Boolean)
    .join('\n');
};
