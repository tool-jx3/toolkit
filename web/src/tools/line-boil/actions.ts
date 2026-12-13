/**
 * 使用者的動作：放圖、範例圖、預設集、換一組亂數、回到預設、固定筆刷、專案檔、全部重來。
 * 每個動作算一步復原（滑桿另外用 gesture：拖曳到放開一步）。
 */
import { addImageFile, importAssetFiles } from '@/core/assets';
import { pageImageSaves, resetToolStore } from '@/core/storage';
import {
  applyPreset,
  type FixStroke,
  newSeed,
  normalizeSettings,
  type Preset,
  restoreDefaults,
  type Settings,
  STORE_MAX_SIDE,
  STROKES_MAX,
} from './model';
import { rememberMask } from './runtime';
import { samplePng } from './sample';
import { assets, collectGarbage, edit, settingsNow, usePrefs, useSettings } from './store';
import { S } from './strings';

/** 檔名去掉副檔名 */
export const baseNameOf = (name: string): string => name.replace(/\.[^./\\]+$/, '').trim();

export interface AddImageResult {
  ok: boolean;
  /** 存不進瀏覽器（這次可以用） */
  notSaved: boolean;
  message: string;
}

/**
 * 放一張圖（換掉目前的；固定筆刷清掉；一步復原）。登記在這一頁的 pageImageSaves：專案選單、匯出會等它。
 */
export function addImage(file: Blob, name: string): Promise<AddImageResult> {
  return pageImageSaves().track(addImageNow(file, name));
}

async function addImageNow(file: Blob, name: string): Promise<AddImageResult> {
  const base = baseNameOf(name);
  try {
    const r = await addImageFile(assets, file, { name: base, maxSide: STORE_MAX_SIDE });
    edit((d) => {
      d.image = { id: r.ref.id, name: base, width: r.ref.width, height: r.ref.height };
      d.strokes = [];
    });
    return {
      ok: true,
      notSaved: !r.persisted,
      message: r.persisted ? S.image.loaded(base || S.image.sampleName) : S.image.notSaved,
    };
  } catch {
    return { ok: false, notSaved: false, message: S.image.failed(name || '圖片') };
  }
}

/** 用範例圖 */
export async function loadSampleImage(): Promise<AddImageResult> {
  const blob = await samplePng();
  return addImage(blob, S.image.sampleName);
}

export function choosePreset(p: Preset): void {
  edit((d) => applyPreset(d, p));
}

/** 換一組亂數（和目前的不同） */
export function rerollSeed(random: () => number = Math.random): void {
  const cur = settingsNow().seed;
  let next = newSeed(random);
  for (let k = 0; k < 5 && next === cur; k++) next = newSeed(random);
  edit((d) => {
    d.seed = next;
  });
}

export function resetParams(): void {
  edit((d) => restoreDefaults(d));
}

/* ---------- 固定筆刷 ---------- */

/** 畫完一筆：加進筆畫（一步復原）；mask 是畫到一半時已經算好的遮罩（同一組筆畫不必重畫） */
export function commitStroke(stroke: FixStroke, mask: Uint8Array): void {
  edit((d) => {
    d.strokes.push(stroke);
    if (d.strokes.length > STROKES_MAX) d.strokes.splice(0, d.strokes.length - STROKES_MAX);
  });
  if (settingsNow().strokes.length <= STROKES_MAX) rememberMask(settingsNow().strokes, mask);
}

export function clearStrokes(): void {
  if (!settingsNow().strokes.length) return;
  edit((d) => {
    d.strokes = [];
  });
}

/** 筆刷粗細 [ ]：每次 ×1.25（至少 1 px） */
export function nudgeBrush(step: 1 | -1, min: number, max: number): void {
  const v = usePrefs.getState().data.brushSize;
  const next = Math.round(step > 0 ? Math.max(v + 1, v * 1.25) : Math.min(v - 1, v / 1.25));
  usePrefs.getState().patch({ brushSize: Math.min(max, Math.max(min, next)) });
}

/* ---------- 專案檔 ---------- */

export class ProjectDataError extends Error {}

export const projectData = (): Settings => settingsNow();

export const projectFiles = () => {
  const img = settingsNow().image;
  return assets.exportFiles(img ? [img.id] : []);
};

export interface OpenedProject {
  notSaved: boolean;
}

/** 開專案檔：圖要在檔案裡（或這個瀏覽器已經有）而且讀得了，才換掉目前的內容 */
export async function openProject(
  data: unknown,
  files: Map<string, Uint8Array>,
): Promise<OpenedProject> {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new ProjectDataError(S.project.bad);
  const next = normalizeSettings(data);
  const imported = await importAssetFiles(assets, files.entries());
  if (next.image) {
    const bmp = await assets.bitmap(next.image.id).catch(() => undefined);
    if (!bmp) throw new ProjectDataError(S.project.missingImage);
  }
  useSettings.getState().replace(next);
  useSettings.temporal.getState().clear();
  void collectGarbage();
  return { notSaved: imported.notPersisted > 0 };
}

export function resetAll(): void {
  resetToolStore(useSettings);
  void collectGarbage();
}
