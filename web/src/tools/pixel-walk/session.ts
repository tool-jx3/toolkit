/** 不列入復原的狀態：分頁、選到誰、看哪個預覽 */
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';

interface View {
  tab: string;
  picked: string | null;
  view: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'chars',
  picked: null,
  view: 'motion',
});
export const patchView = (v: Partial<View>) => useView.getState().patch(v);
