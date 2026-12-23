import type { Char, Kind, Outline, StackDoc } from './model';
import type { Decay, Effect, Fired, Trigger } from './rules';

export const SHAPE_LABEL: Record<Outline, string> = {
  circle: '圓',
  hex: '六角',
  diamond: '菱形',
  shield: '盾牌',
  square: '方',
};
export const TRIGGER_LABEL: Record<Trigger, string> = {
  end: '回合結束',
  hit: '被打中',
  act: '出手',
  none: '不會自己發作',
};
export const EFFECT_LABEL: Record<Effect, string> = {
  hurt: '扣體力',
  mind: '扣理智',
  heal: '恢復體力',
  note: '只提醒',
};
export const DECAY_LABEL: Record<Decay, string> = {
  one: '次數減 1',
  half: '次數剩一半',
  power: '強度減 1',
  clear: '整個消失',
  keep: '不會減少',
};
export const S = {
  name: '狀態層數',
  usage: [
    '一個狀態有兩個數字：強度是每次發作多痛，次數是還會發作幾次。兩個有一個變成 0，狀態就消失。',
    '「狀態」分頁決定每一種狀態什麼時候發作、發作時做什麼、發作之後怎麼減少；先放了八種，可以全部換掉。',
    '帶團時在「場上」選角色：加上狀態，按「出手」「被打中」「這個角色回合結束」，該扣的體力、理智和次數會自己算好。',
    '「全部的人回合結束」一次結算所有人，回合數加 1；每一次都寫進紀錄，按復原可以退回去。',
    '圖示可以存成透明 PNG，疊在 CCFOLIA 或地圖上；「匯出」的 ZIP 是每一種狀態一張，加上場上的總表。',
  ],
} as const;
export const kindName = (k: Kind): string => k.name.trim() || '沒有名字';
export const charName = (c: Char): string => c.name.trim() || '沒有名字';
export const ruleText = (k: Kind): string =>
  k.trigger === 'none'
    ? TRIGGER_LABEL.none
    : `${TRIGGER_LABEL[k.trigger]}時${EFFECT_LABEL[k.effect]}，${DECAY_LABEL[k.decay]}`;
export function firedText(d: StackDoc, c: Char, when: Trigger, list: readonly Fired[]): string {
  const say = list.map((f) => {
    const k = d.kinds.find((x) => x.id === f.id)!;
    const what =
      f.effect === 'hurt'
        ? `體力 −${f.amount}`
        : f.effect === 'mind'
          ? `理智 −${f.amount}`
          : f.effect === 'heal'
            ? `體力 ＋${f.amount}`
            : `強度 ${f.amount}`;
    return `${kindName(k)} ${what}（${f.left ? `剩 ${f.left.power}／${f.left.count}` : '消失'}）`;
  });
  return `${charName(c)}　${TRIGGER_LABEL[when]}：${say.join('、') || '沒有狀態發作'}；體力 ${c.hp}／${c.hpMax}、理智 ${c.mind}`;
}
/** 貼進聊天的總表 */
export const boardText = (d: StackDoc): string =>
  [
    `第 ${d.round} 回合${d.title.trim() ? `　${d.title.trim()}` : ''}`,
    ...d.chars.map((c) => {
      const s = d.kinds
        .filter((k) => c.stacks[k.id])
        .map((k) => `${kindName(k)} ${c.stacks[k.id]!.power}／${c.stacks[k.id]!.count}`);
      return `${charName(c)}　體力 ${c.hp}／${c.hpMax}　理智 ${c.mind}　${s.join('、') || '沒有狀態'}`;
    }),
  ].join('\n');
