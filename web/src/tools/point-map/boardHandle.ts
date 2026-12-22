/** 編輯畫面給別的元件用的把手：縮放、完成多邊形、跳到跨頁的另一端 */
import type { PanZoomViewportHandle } from '@/ui/PanZoomViewport';
import { findRoute } from './actions';
import { placeIndex } from './model';
import { docNow, goPage, select } from './store';

export const boardHandle: { current: PanZoomViewportHandle | null } = { current: null };

export function fitBoard(): void {
  boardHandle.current?.zoomTo(1);
  requestAnimationFrame(() => boardHandle.current?.scrollTo(0, 0));
}

/** Enter 完成多邊形（App 的快捷鍵；Board 掛著時才有） */
export const finishPoly: { current: (() => void) | null } = { current: null };

/** 選一個地點（不在這一頁時換頁）；看不到時捲過去 */
export function goPlace(id: string): void {
  const at = placeIndex(docNow().pages).get(id);
  if (!at) return;
  goPage(at.page.id);
  select([id]);
  const { x, y, w, h } = at.place;
  requestAnimationFrame(() =>
    boardHandle.current?.scrollToWorld({ x, y, width: w, height: h }, { margin: 40 }),
  );
}

/** 跨頁的小牌：跳到另一頁、選那邊的地點 */
export function jumpAcross(routeId: string, from: string): void {
  const r = findRoute(docNow(), routeId);
  if (r) goPlace(r.a === from ? r.b : r.a);
}
