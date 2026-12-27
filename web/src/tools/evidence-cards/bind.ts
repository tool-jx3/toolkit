/** 設定欄位接到某一張卡、某一張卡的外觀 */
import { createDocFields } from '@/ui/docFields';
import type { Design } from './look';
import { type Card, type CardsDoc, tool } from './model';

export const F = createDocFields(tool);
const find = (d: CardsDoc, id: string): Card => d.cards.find((c) => c.id === id) ?? d.cards[0]!;
export const editCard = (id: string, fn: (c: Card) => void): void =>
  tool.edit((d) => fn(find(d, id)));
export const onCard = <K extends keyof Card>(id: string, key: K) => ({
  get: (d: CardsDoc): Card[K] => find(d, id)[key],
  set: (d: CardsDoc, v: Card[K]): void => {
    find(d, id)[key] = v;
  },
});
export const onDesign = <K extends keyof Design>(id: string, key: K) => ({
  get: (d: CardsDoc): Design[K] => find(d, id).design[key],
  set: (d: CardsDoc, v: Design[K]): void => {
    find(d, id).design[key] = v;
  },
});
/** 改了卡片的長寬，盤面上的那幾張跟著變（保持原本的寬） */
export function fitItems(d: CardsDoc, card: Card, size: readonly [number, number]): void {
  for (const i of d.board.items)
    if (i.kind === 'card' && i.card === card.id) i.h = Math.round((i.w * size[1]) / size[0]);
}
