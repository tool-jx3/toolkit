/**
 * 狀態：
 * - usePack：內容（自動儲存 `trpg-toolkit:stream-pack`、復原 100 步、專案檔）。按鈕、選單、開關各算一步；
 *   文字欄從聚焦到離開、滑桿從拖曳到放開、整次拖曳排序算一步。
 * - useView：不列入復原的畫面狀態：分頁、看哪個場景、倒數停在哪裡、匯出格式。
 */
import { referencedAssetIds } from '@/core/assets';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import {
  DATA_VERSION,
  HISTORY_LIMIT,
  normalizePack,
  type Pack,
  packImageIds,
  TOOL_ID,
} from './model';
import type { Hold } from './SceneView';
import { firstPack } from './samples';
import { pick, SCENE_IDS, type SceneId } from './scene/spec';

export const usePack = createToolStore<Pack>(TOOL_ID, firstPack(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizePack(persisted, firstPack()),
  historyLimit: HISTORY_LIMIT,
  coalesceMs: 0,
});

/* 自動儲存可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），不算一步復原 */
{
  const cur = usePack.getState().data;
  const fixed = normalizePack(cur, firstPack());
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) usePack.getState().replace(fixed);
  usePack.temporal.getState().clear();
}

export const gesture = historyGesture(usePack);
export const packNow = (): Pack => usePack.getState().data;

/** 一次變更＝一步復原（手勢中除外） */
export function edit(recipe: (d: Pack) => void): void {
  usePack.getState().update((d) => {
    recipe(d as Pack);
  });
}

/** 目前的內容與復原紀錄用到的圖（開頁的整理不刪它們） */
export const referencedImages = (): Set<string> => referencedAssetIds(usePack, packImageIds);

export const TAB_IDS = ['content', 'scenes', 'look', 'hookup'] as const;
export type TabId = (typeof TAB_IDS)[number];
export const FORMAT_IDS = ['collection', 'offline', 'png', 'pngs'] as const;
export type FormatId = (typeof FORMAT_IDS)[number];
const HOLDS = ['run', 'start', 'mid', 'end'] as const satisfies readonly Hold[];

export interface ViewState {
  tab: TabId;
  scene: SceneId;
  hold: Hold;
  format: FormatId;
}

export const useView = createPreviewStore<ViewState>(TOOL_ID, {
  tab: 'content',
  scene: 'opening',
  hold: 'run',
  format: 'collection',
});
{
  const v = useView.getState().data as Partial<ViewState>;
  useView.getState().replace({
    tab: pick(TAB_IDS, v.tab, 'content'),
    scene: pick(SCENE_IDS, v.scene, 'opening'),
    hold: pick(HOLDS, v.hold, 'run'),
    format: pick(FORMAT_IDS, v.format, 'collection'),
  });
}
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);
