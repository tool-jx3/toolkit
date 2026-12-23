import type { Played, ShiftDoc } from './model';

export const GRADES = ['惡劣', '普通', '良好'] as const;
export const BANDS = ['很高', '高', '普通', '低', '很低'] as const;
export const S = {
  name: '收容作業',
  usage: [
    '對收容中的怪物選一種作業，一格一格判定成功或失敗；成功的格數決定這次是良好、普通還是惡劣。',
    '失敗的格子會讓作業的人受傷，傷到上限就倒下，後面的格子全部算失敗。',
    '每次結果讓計數器增加或減少，降到 0 就暴走；四種作業的成功率、傷害、計數器都可以改。',
    '「作業」分頁選好人和作業，按「開始作業」就跑一次，過程可以重播、存成動畫，紀錄一行一行留著。',
    '「機率表」列出每種作業得到各種結果的機率，是算出來的，不是抽樣。',
    '玩家的 HTML 可以自己選作業，拿到目標的格數就過關，暴走就失敗。',
  ],
  player: {
    start: '開始值班',
    pick: '選一種作業。',
    rate: '成功率 {x}',
    counter: '計數器 {n}／{m}',
    total: '收集到 {n}／{m} 格',
    free: '收集到 {n} 格',
    grade: '結果：{x}（成功 {n} 格）',
    hurt: '{k} {n} 點',
    down: '作業的人倒下了',
    next: '下一次作業',
    breach: '暴走',
    win: '達成今天的目標。',
    again: '重新值班',
    boxes: '{m} 格裡成功 {n} 格',
  },
} as const;
export const nameOf = (d: ShiftDoc): string => d.name.trim() || d.code.trim() || S.name;
export function runLine(d: ShiftDoc, p: Played, i: number): string {
  const w = d.works[p.run.work]!;
  const who = p.run.who.trim();
  const parts = [
    `第 ${i + 1} 次　${who ? `${who}　` : ''}${w.name}：${GRADES[p.grade]}（${p.shift.got}／${p.shift.boxes.length} 格）`,
    p.shift.hurt ? `${d.hurtName} ${p.shift.hurt} 點` : '沒有受傷',
    p.shift.down >= 0 ? '倒下' : '',
    p.after > 0 ? `計數器 ${p.before} → ${p.after}` : `計數器 ${p.before} → 0，暴走`,
  ];
  return parts.filter(Boolean).join('，');
}
export const shiftLog = (d: ShiftDoc, list: readonly Played[]): string =>
  [
    `${d.code.trim()}　${d.name.trim()}`.trim(),
    ...list.map((p, i) => runLine(d, p, i)),
    list.length ? `總共 ${list.at(-1)!.total} 格。` : '還沒有作業。',
  ].join('\n');
