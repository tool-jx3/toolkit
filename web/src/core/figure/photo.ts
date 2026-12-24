/**
 * 範例用的「照片」：幾個內建的人站在一個場景前面（`openings` 的 21 個場景或素色）。
 * 給「用這個範例試試」的按鈕：畫好後做成檔案，交給工具平常讀圖的那段程式。要用時才載畫圖的程式。
 */
import { canvasToBlob } from '@/core/image';
import type { OpeningId } from '@/core/vector/openingIds';
import { loadSample, type SampleSpec } from './sample';

export interface PhotoPerson extends Omit<SampleSpec, 'height' | 'back' | 'ratio'> {
  /** 人的高，占畫面高的比例（預設 0.92） */
  size?: number;
  /** 人的中線，占畫面寬的比例（預設 0.5） */
  x?: number;
  /** 腳底，占畫面高的比例；大於 1 就是被下緣切掉（預設 1） */
  foot?: number;
}
export interface PhotoSpec {
  width: number;
  height: number;
  /** 場景；填滿整張圖 */
  scene?: OpeningId;
  /** 場景取哪一段：0 是左邊、1 是右邊（預設 0.5） */
  sceneX?: number;
  /** 沒有場景時的底色；都不給就是透明 */
  back?: string;
  people?: readonly PhotoPerson[];
}

export async function samplePhoto(s: PhotoSpec): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = s.width;
  c.height = s.height;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas');
  if (s.back) {
    g.fillStyle = s.back;
    g.fillRect(0, 0, s.width, s.height);
  }
  if (s.scene) {
    const [{ openingPicture }, { drawPicture }] = await Promise.all([
      import('@/core/vector/openings'),
      import('@/core/vector'),
    ]);
    const pic = openingPicture(s.scene);
    const k = Math.max(s.width / pic.width, s.height / pic.height);
    const x = (s.width / k - pic.width) * (s.sceneX ?? 0.5);
    drawPicture(g, { ...pic, items: [{ type: 'group', x, y: 0, items: pic.items }] }, k);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  for (const { size = 0.92, x = 0.5, foot = 1, ...who } of s.people ?? []) {
    const p = await loadSample({ ...who, height: Math.round(s.height * size) });
    if (p) g.drawImage(p, s.width * x - p.width / 2, s.height * foot - p.height);
  }
  return c;
}
/** 做成圖檔；有場景或底色時是 JPEG，透明的是 PNG */
export async function samplePhotoFile(s: PhotoSpec, name: string): Promise<File> {
  const c = await samplePhoto(s);
  const solid = !!(s.scene || s.back);
  const blob = await canvasToBlob(c, solid ? 'image/jpeg' : 'image/png', 0.92);
  return new File([blob], `${name}.${solid ? 'jpg' : 'png'}`, { type: blob.type });
}
