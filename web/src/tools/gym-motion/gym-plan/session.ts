/** 不列入復原的狀態：分頁、看哪一張圖、正在記哪個動作。 */
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';

export type TabId = 'plan' | 'weight' | 'log' | 'output';
interface View {
  tab: TabId;
  view: 'week' | 'progress';
  /** 紀錄看哪個動作；空的＝訓練表的第一個 */
  clip: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, { tab: 'plan', view: 'week', clip: '' });
export const patchView = (v: Partial<View>): void => useView.getState().patch(v);
