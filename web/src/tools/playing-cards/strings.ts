import type { Layout } from './model';
import { bestHand, blackjack, type Card, cardText, compare, type Deal, HANDS } from './rules';

export const LAYOUT_LABEL: Record<Layout, string> = {
  fan: '扇形',
  row: '一排',
  loose: '散在桌上',
};
export const S = {
  name: '撲克牌',
  usage: [
    '「手牌」照你寫的排出來：花色可以寫 ♠♥♦♣、S H D C 或黑桃紅心方塊梅花，後面接 A、2～10、J、Q、K；鬼牌寫「鬼牌」，蓋著的寫「?」。',
    '「發牌」從一副牌裡隨機發，不會重複；按「重新發牌」換一次。同一個號碼永遠發出一樣的牌，可以事先準備好。',
    '一個人手上加桌上共五到七張時，會告訴你是什麼牌型、誰最大；也會算二十一點的點數。',
    '匯出分頁可以把整副牌存成一張一張的圖，放進 CCFOLIA 當牌組，或印成 A4 自己剪（6.3 × 8.8 公分）。',
  ],
} as const;
export const nameOf = (names: string, i: number): string =>
  names.split('\n')[i]?.trim() || `玩家 ${i + 1}`;
export function handNote(cards: readonly Card[], table: readonly Card[] = []): string {
  const s = bestHand([...cards, ...table]);
  const b = table.length ? null : blackjack(cards);
  return [s ? HANDS[s.kind] : '', b !== null && cards.length <= 7 ? `二十一點算 ${b} 點` : '']
    .filter(Boolean)
    .join('，');
}
/** 誰最大；平手時列出全部；算不出來是空的 */
export function winners(d: Deal): number[] {
  const list = d.hands.map((h) => bestHand([...h, ...d.table]));
  if (list.some((s) => !s)) return [];
  const best = list.reduce((a, b) => (compare(b!, a!) > 0 ? b : a))!;
  return list.flatMap((s, i) => (compare(s!, best) === 0 ? [i] : []));
}
export const dealText = (d: Deal, names: string): string =>
  [
    ...d.hands.map((h, i) => {
      const s = bestHand([...h, ...d.table]);
      return `${nameOf(names, i)}：${h.map(cardText).join(' ')}${s ? `（${HANDS[s.kind]}）` : ''}`;
    }),
    ...(d.table.length ? [`桌上：${d.table.map(cardText).join(' ')}`] : []),
  ].join('\n');
