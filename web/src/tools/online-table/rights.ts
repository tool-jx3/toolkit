/** 畫面上先擋掉不能做的事（真正的檢查在開房的瀏覽器，ops.ts） */
import type { Member, Tables } from './model';
import type { ItemRef } from './ui';

export function mayMove(t: Tables, who: Member, it: ItemRef): boolean {
  if (who.role === 'watch') return false;
  if (it.table === 'cards') return true;
  const row = t[it.table][it.id];
  if (!row) return false;
  if (it.table === 'pieces' && t.pieces[it.id]!.locked) return false;
  return mayEdit(t, who, it);
}
export function mayEdit(t: Tables, who: Member, it: ItemRef): boolean {
  if (who.role === 'gm') return true;
  if (who.role === 'watch' || it.table === 'covers') return false;
  if (it.table === 'cards') return true;
  const row = t[it.table][it.id];
  if (!row) return false;
  if (row.owner === who.id) return true;
  if (it.table === 'pieces') return t.meta.room.freePieces && !t.pieces[it.id]!.locked;
  return it.table === 'notes' && row.owner === '' && t.meta.room.freePieces;
}
export const mayAdd = (t: Tables, who: Member): boolean =>
  who.role === 'gm' || (who.role === 'player' && t.meta.room.freeAdd);
