/** 不列入復原的狀態：分頁、正在看哪一個用語、搜尋、進行中的測驗；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';
import type { Kind, Question } from './quiz';
import type { TermStage } from './stage';
import { type CatId, TERMS, termOf } from './terms';

export type TabId = 'terms' | 'plan' | 'quiz' | 'rules' | 'output';
export type Filter = CatId | 'all' | 'star' | 'new';
interface View {
  tab: TabId;
  term: string;
  query: string;
  filter: Filter;
  wire: boolean | null;
  kinds: Kind[];
  scope: Filter;
  round: Question[];
  at: number;
}
const fromHash = (): string | null => {
  const id = typeof location === 'undefined' ? '' : decodeURIComponent(location.hash.slice(1));
  return termOf(id) ? id : null;
};
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'terms',
  term: TERMS[0].id,
  query: '',
  filter: 'basics',
  wire: null,
  kinds: ['name', 'want'],
  scope: 'all',
  round: [],
  at: 0,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 正在作答的題目（不在測驗那一頁時沒有） */
export const questionOf = (v: View): Question | null =>
  v.tab === 'quiz' ? (v.round[v.at] ?? null) : null;

/** 清單跟著換到這個用語的分類（正在看某一類時） */
const follow = (id: string): Partial<View> => {
  const { filter } = viewNow();
  const cat = termOf(id)?.cat;
  return cat && filter !== 'all' && filter !== 'star' && filter !== 'new' ? { filter: cat } : {};
};

/** 看另一個用語；網址跟著變，可以收藏或傳給別人 */
export function openTerm(id: string): void {
  if (!termOf(id)) return;
  const v = viewNow();
  patchView({ term: id, wire: null, tab: questionOf(v) ? 'terms' : v.tab, ...follow(id) });
  history.replaceState(null, '', `#${id}`);
}
/** 網址有指定用語時打開它 */
export function followHash(): void {
  const id = fromHash();
  if (id && id !== viewNow().term)
    patchView({ term: id, wire: null, tab: 'terms', round: [], ...follow(id) });
}

let stage: TermStage | null = null;
export const getStage = (): TermStage | null => stage;
export const setStage = (s: TermStage | null): void => {
  stage = s;
};
/** 現在畫面停在幾秒（存圖片用） */
export const clockNow = { time: 0 };
