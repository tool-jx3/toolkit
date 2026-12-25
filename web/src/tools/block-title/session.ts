/** 不列入復原的狀態：分頁、選到哪一段、有沒有在播放；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import type { Built, Sources } from './build';
import { TOOL_ID } from './model';
import type { TitleStage } from './stage';

export const TABS = ['samples', 'text', 'skin', 'form', 'camera', 'output'] as const;
export type TabId = (typeof TABS)[number];
interface View {
  tab: TabId;
  /** 選到哪一段 */
  layer: string;
  play: boolean;
  /** 畫面的寬高比（匯出區算尺寸用） */
  ratio: number;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'samples',
  layer: '',
  play: false,
  ratio: 3,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export interface Studio {
  stage: TitleStage;
  redraw(): void;
}
let studio: Studio | null = null;
export const getStudio = (): Studio | null => studio;
export const setStudio = (s: Studio | null): void => {
  studio = s;
};
/** 目前畫面用的字型與圖片；busy＝還在讀 */
export const shown: { built: Built | null; sources: Sources | null; busy: boolean } = {
  built: null,
  sources: null,
  busy: true,
};
/** 匯出中：預覽先不要畫 */
export const lease = { busy: false };
