import { fitted, type Loop, type LoopDoc, type Result, type Style, stagesOf } from './model';

export const STYLE_LABEL: Record<Style, string> = { night: '夜空', paper: '筆記', clean: '素面' };
export const RESULT_LABEL: Record<Result, string> = {
  reset: '重來',
  dead: '全滅',
  bad: '壞結局',
  good: '好結局',
  now: '進行中',
};
export const loopName = (l: Loop, i: number): string => l.name.trim() || `第 ${i + 1} 輪`;
export const HIDDEN = '？？？';
export const S = {
  name: '輪迴時間線',
  usage: [
    '在「階段」一行寫一個時間點，例如「轉學那天」「暴風之夜」。',
    '在「輪迴」選一輪，填走到哪裡、怎麼結束、誰記得；「從哪裡岔開」會在圖上標出和上一輪不一樣的地方。',
    '玩家又重來一次時，按「照上一輪再來」，事件會照抄過去，再改不一樣的部分。',
    '事件打開「秘密」後，「給玩家的版本」會寫成？？？。兩個版本可以一起匯出。',
    '「懷錶」把每一輪畫成一圈，適合當結局的圖。',
  ],
} as const;
/** 文字版 */
export function loopText(d: LoopDoc): string {
  const stages = stagesOf(d);
  return [
    `【${d.title.trim() || S.name}】`,
    ...d.loops.flatMap((raw, i) => {
      const l = fitted(raw, stages.length);
      return [
        '',
        `■ ${loopName(l, i)}（${stages[l.from]} → ${stages[l.to]}，${RESULT_LABEL[l.result]}）`,
        ...l.events
          .filter((e) => e.text.trim())
          .map(
            (e) =>
              `・${stages[e.at]}${e.at === l.fork ? '（從這裡岔開）' : ''}：${d.player && e.secret ? HIDDEN : e.text.trim()}`,
          ),
        ...(l.ending.trim() ? [`結束：${l.ending.trim()}`] : []),
        ...(l.keeps.trim() ? [`記得的人：${l.keeps.trim()}`] : []),
      ];
    }),
  ].join('\n');
}
