/** 不列入復原的狀態：分頁、選到誰、要匯出什麼、有沒有在播；還有現在播到哪裡。 */
import { createPreviewStore } from '@/core/storage';
import { TOOL_ID } from './model';

export type TabId = 'chars' | 'parts' | 'moves' | 'view' | 'output';
export type OutputKind = 'anim' | 'sheet';
interface View {
  tab: TabId;
  picked: string | null;
  output: OutputKind;
  playing: boolean;
}
const calm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'chars',
  picked: null,
  output: 'anim',
  playing: !calm,
});
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

/** 播到第幾輪的哪裡（0～1）；暫停時存 PNG 就是畫面上這一格 */
export const clock = { at: 0.05 };
