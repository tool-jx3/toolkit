/** 節的地圖：借用遊戲書的排法與畫法（同一種「段落與去向」） */
import type { BookDoc } from '@/tools/gamebook/model';
import type { Node } from './scan';

export const nodeLabel = (id: string): string => id || '開頭';
export function mapBook(nodes: readonly Node[]): BookDoc {
  const list = nodes.filter((n) => !n.isFunction);
  const at = new Map(list.map((n) => [n.id, `n:${n.id}`]));
  const parts = (list.length ? list : [{ id: '', to: [], ends: true } as unknown as Node]).map(
    (n) => ({
      id: `n:${n.id}`,
      name: nodeLabel(n.id),
      text: nodeLabel(n.id),
      image: null,
      puzzle: null,
      gain: '',
      lose: '',
      change: {},
      once: false,
      ending: n.ends && !n.to.length ? ('normal' as const) : ('' as const),
      choices: n.to
        .filter((t) => at.has(t))
        .map((t, i) => ({
          id: `c${i}`,
          text: '',
          to: at.get(t)!,
          need: 'none' as const,
          item: '',
          stat: '',
          least: 1,
          roll: 'none' as const,
          dice: 1,
          sides: 6,
          bonus: '',
          target: 1,
          fail: '',
          early: false,
        })),
    }),
  );
  return {
    title: '',
    author: '',
    intro: '',
    opening: 'none',
    look: 'paper',
    stats: [],
    bag: '',
    parts,
    showLocked: false,
    back: false,
    seed: 1,
    shuffle: false,
  };
}
