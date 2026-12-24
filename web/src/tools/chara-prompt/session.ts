/** 不列入復原的狀態：看哪一張圖、停在哪一頁、提示詞的語言。 */
import { createPreviewStore } from '@/core/storage';
import type { Slot } from './figure/clothes';
import type { ExtraGroup } from './figure/extras';
import { TOOL_ID } from './model';
import type { Theme } from './presets';
import type { Lang } from './prompt';

interface View {
  tab: string;
  view: string;
  lang: Lang;
  slot: Slot;
  group: ExtraGroup;
  theme: Theme;
  /** 隨機時從哪一類挑；''＝全部 */
  from: Theme | '';
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'start',
  view: 'sheet',
  lang: 'zh',
  slot: 'top',
  group: 'head',
  theme: '1920 年代',
  from: '',
});
export const patchView = (v: Partial<View>) => useView.getState().patch(v);
