/** 不列入復原的狀態：看哪一張圖、停在哪一頁、提示詞的語言。 */
import { createPreviewStore } from '@/core/storage';
import type { Sex } from './figure/body';
import type { Slot } from './figure/clothes';
import type { ExtraGroup } from './figure/extras';
import { type PartId, TOOL_ID } from './model';
import type { Theme } from './presets';
import type { Lang } from './prompt';
import type { RefKind } from './refs';

interface View {
  tab: string;
  view: string;
  lang: Lang;
  slot: Slot;
  group: ExtraGroup;
  /** 現成的角色看哪一類；''＝全部 */
  theme: Theme | '';
  sex: Sex | '';
  /** 點現成的角色時拿哪一部分 */
  part: PartId;
  /** 參考圖看哪一類；''＝全部 */
  kind: RefKind | '';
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
  sex: '',
  part: 'all',
  kind: '',
  from: '',
});
export const patchView = (v: Partial<View>) => useView.getState().patch(v);
