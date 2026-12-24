/** 不列入復原的狀態：分頁、鏡頭、選到的東西；還有這次開頁的 3D 畫面。 */
import { createPreviewStore } from '@/core/storage';
import { makeForm } from './kitchen';
import { assets, type ParfaitDoc, type Recipe, TOOL_ID, type Top, tool } from './model';
import type { Form } from './mold';
import { cook, type Order } from './recipes';
import { HOME, type Look, type ParfaitStage } from './stage';

export type TabId = 'menu' | 'layers' | 'tops' | 'light' | 'card' | 'shelf' | 'output';
export type OutputKind = 'view' | 'card' | 'shelf' | 'model';
interface View {
  tab: TabId;
  output: OutputKind;
  look: Look;
  spin: boolean;
  /** 目前打開的配料分類 */
  group: string;
  layer: string | null;
  top: string | null;
  /** 角色的名字與顏色（還沒調之前） */
  who: string;
  whoColor: string;
  whoColor2: string;
  mood: string;
  wish: string;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'menu',
  output: 'view',
  look: HOME,
  spin: false,
  group: 'ice',
  layer: null,
  top: null,
  who: '',
  whoColor: '#c2456b',
  whoColor2: '#f0c36a',
  mood: 'elegant',
  wish: '',
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let stage: ParfaitStage | null = null;
export const getStage = (): ParfaitStage | null => stage;
export const setStage = (s: ParfaitStage | null): void => {
  stage = s;
};
/** 正在拍圖（展示架、圖卡、匯出）時，畫面先不要更新 */
export const lease = { busy: false };

/* ---------- 圖片 ---------- */

const pictures = new Map<string, ImageBitmap>();
export const pictureOf = (id: string): ImageBitmap | null => pictures.get(id) ?? null;
/** 用到的圖先讀好；有新讀到的回傳 true */
export async function loadPictures(ids: readonly string[]): Promise<boolean> {
  let fresh = false;
  for (const id of new Set(ids)) {
    if (pictures.has(id)) continue;
    const blob = await assets.get(id).catch(() => null);
    if (!blob) continue;
    const bitmap = await createImageBitmap(blob).catch(() => null);
    if (bitmap) {
      pictures.set(id, bitmap);
      fresh = true;
    }
  }
  return fresh;
}

/* ---------- 擺盤 ---------- */

const loose = new Map<string, Form>();
/** 沒有 3D 畫面時也能擺盤 */
const formOf = (t: Top): Form => {
  if (stage) return stage.formOf(t);
  const key = JSON.stringify([t.kind, t.emblem, t.text]);
  let f = loose.get(key);
  if (!f) {
    f = makeForm(t, pictureOf);
    loose.set(key, f);
  }
  return f;
};
export const plate = (o: Order): Recipe => cook(o, formOf);
/** 換成這張點單；場景一起換 */
export function serve(o: Order): void {
  const recipe = plate(o);
  tool.edit((d: ParfaitDoc) => {
    d.recipe = recipe;
    Object.assign(d, o.scene);
  });
  patchView({ layer: null, top: null });
}
