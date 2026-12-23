import type { Board, ChainDoc, Row } from './model';
import { RESONATE } from './rules';

export const S = {
  name: '技能鏈',
  usage: [
    '每個隊員有三招，各有幾張放進自己的牌堆；每回合手上有兩招，選一招出，下一回合補一張。一堆抽完就重新洗。',
    '照隊伍的順序把出的招排成一串：同一種屬性有 3 個以上就是共鳴，排在一起不中斷的叫連續共鳴。',
    '在「這回合」直接點圖上的技能，或用左邊的按鈕選；「防守」會用掉下面那一招，不算進共鳴。',
    '「排出最長的共鳴」會試過全部的選法，挑連續最長的。拖曳隊員可以改順序。',
    '按「下一回合」，出過的招會變成同一種屬性的資源；資源夠了就能放大招。',
    '七種屬性的名稱、顏色、紋樣都可以改；共鳴有什麼好處照你們的規則。',
  ],
  guard: '防守',
} as const;
export const memberName = (r: Row): string => r.member.name.trim() || '沒有名字';
/** 共鳴：「憤怒 共鳴 4（連續 3）」 */
export function resonanceList(d: ChainDoc, b: Board): string[] {
  return b.res.counts.flatMap((n, i) =>
    n >= RESONATE
      ? [
          `${d.sins[i]!.name} 共鳴 ${n}${b.res.runs[i]! >= RESONATE ? `（連續 ${b.res.runs[i]}）` : ''}`,
        ]
      : [],
  );
}
export function turnText(d: ChainDoc, b: Board): string {
  const list = resonanceList(d, b);
  return [
    `第 ${d.past.length + 1} 回合${d.title.trim() ? `　${d.title.trim()}` : ''}`,
    ...b.rows.map(
      (r, i) =>
        `${i + 1}. ${memberName(r)}：${r.used ? `${r.used.name.trim() || '沒有名字的招'}（${d.sins[r.used.sin]!.name}${r.used.power.trim() ? `，${r.used.power.trim()}` : ''}）` : S.guard}`,
    ),
    list.length ? list.join('、') : '沒有共鳴',
    `資源：${d.sins.map((s, i) => `${s.name} ${d.pool[i]}`).join('、')}`,
  ].join('\n');
}
