/** 打開著的檔案：形狀（畫面與背景各一份）與怎麼上色（只有畫面有）。 */
import type { Look } from './looks';
import type { Raw } from './raw';

const raws = new Map<string, Raw>();
const looks = new Map<string, Record<string, Look>>();
export const rawOf = (id: string): Raw | null => raws.get(id) ?? null;
export const looksOf = (id: string): Record<string, Look> | null => looks.get(id) ?? null;
/** 背景也會叫這一個；null＝拿掉 */
export function setRaw(id: string, raw: Raw | null): void {
  if (raw) raws.set(id, raw);
  else raws.delete(id);
}
export function setLooks(id: string, list: Record<string, Look> | null): void {
  if (list) looks.set(id, list);
  else looks.delete(id);
}
