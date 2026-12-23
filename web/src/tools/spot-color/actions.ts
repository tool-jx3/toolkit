/** 對目前這份的小動作：選到的裝飾、換人、放圖 */
import { loadArt, peekArt } from '@/core/artlib/sources';
import { type AssetImageRef, loadAssetBitmaps } from '@/core/assets';
import { imageSize } from '@/core/image';
import { FIGURE_H, FIGURE_W } from './figure';
import type { Item, LayerId } from './items';
import {
  assets,
  type Box,
  fitPlace,
  MAX_ITEMS,
  type SampleId,
  type ShotId,
  type SpotDoc,
} from './model';
import { applyPreset, PRESETS, tool } from './presets';
import { inspect } from './toner';

/** 立繪在操作層的代號（其他是裝飾的 id） */
export const FIGURE = 'figure';
export const findItem = (d: SpotDoc, id: string | null): Item | undefined =>
  d.items.find((i) => i.id === id);

export const patchItem = (id: string, patch: Partial<Item>): void =>
  tool.edit((d) => {
    const i = findItem(d, id);
    if (i) Object.assign(i, patch);
  });
export function addItem(item: Item): boolean {
  if (tool.now().items.length >= MAX_ITEMS) return false;
  tool.edit((d) => {
    d.items.push(item);
  });
  return true;
}
export const removeItem = (id: string): void =>
  tool.edit((d) => {
    d.items = d.items.filter((i) => i.id !== id);
  });
/** 同一層裡從 a 移到 b（0 是最下面） */
export const reorder = (layer: LayerId, a: number, b: number): void =>
  tool.edit((d) => {
    const mine = d.items.filter((i) => i.layer === layer);
    const [moved] = mine.splice(a, 1);
    if (!moved) return;
    mine.splice(b, 0, moved);
    let n = 0;
    d.items = d.items.map((i) => (i.layer === layer ? (mine[n++] as Item) : i));
  });

const WHOLE: Box = { x: 0, y: 0, w: 1, h: 1 };
/** 目前那張圖的大小與有東西的範圍 */
async function measure(
  image: AssetImageRef | null,
  sample: SampleId,
): Promise<{ width: number; height: number; box: Box; plain: boolean }> {
  if (image) {
    const b = (await loadAssetBitmaps(assets, [image.id])).get(image.id);
    if (!b) return { ...image, box: WHOLE, plain: false };
    return { width: b.width, height: b.height, ...inspect(b, b.width, b.height) };
  }
  const art = sample.startsWith('art:') ? sample.slice(4) : '';
  if (art) await loadArt(art).catch(() => undefined);
  const img = art ? peekArt(art) : undefined;
  const size = img ? imageSize(img) : { width: FIGURE_W, height: FIGURE_H };
  return { ...size, box: WHOLE, plain: false };
}
/** 放上（或拿掉）自己的圖：量好大小再放，只算一步復原 */
export async function setImage(image: AssetImageRef | null): Promise<void> {
  const m = await measure(image, tool.now().sample);
  tool.edit((d) => {
    d.image = image;
    d.solo = false;
    if (image) d.cut = m.plain;
    fitPlace(d, m, m.box);
  });
}
export async function setSample(sample: SampleId): Promise<void> {
  const m = await measure(null, sample);
  tool.edit((d) => {
    d.sample = sample;
    d.solo = false;
    fitPlace(d, m, m.box);
  });
}
export async function frameShot(shot: ShotId): Promise<void> {
  const { image, sample } = tool.now();
  const m = await measure(image, sample);
  tool.edit((d) => fitPlace(d, m, m.box, shot));
}
/** 套範本；換了人的時候位置跟著重放 */
export async function pickPreset(id: string): Promise<void> {
  const next = PRESETS.find((p) => p.id === id)?.sample;
  const now = tool.now();
  const m = !now.image && next && next !== now.sample ? await measure(null, next) : null;
  tool.edit((d) => {
    applyPreset(d, id);
    if (m) fitPlace(d, m, m.box);
  });
}
