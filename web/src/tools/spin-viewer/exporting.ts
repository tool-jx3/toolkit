/** 匯出（規格 1.6）：一個檔案就能轉的 HTML */
import { type InteractiveHtml, interactiveFileName } from '@/core/interactive';
import { pictureUrl, spinHtml } from '@/core/spin/page';
import type { SpinConfig } from '@/core/spin/player';
import { lookOf, type SpinArt } from './art';
import type { SpinDoc } from './model';
import type { Canvas } from './pictures';
import { S } from './strings';

/** 播放程式的設定；圖的網址匯出時才有 */
export function spinConfig(
  d: Pick<
    SpinDoc,
    'title' | 'auto' | 'seconds' | 'fade' | 'page' | 'faces' | 'shadow' | 'backOn' | 'back'
  >,
  art: SpinArt,
  pics: string[] = [],
  faces: string[] = [],
): SpinConfig {
  const { count, lo, hi, loop, width, height, box } = art;
  return {
    count,
    lo,
    hi,
    loop,
    width,
    height,
    box,
    title: d.title.trim(),
    look: lookOf(d as SpinDoc, art),
    auto: d.auto,
    seconds: d.seconds,
    fade: d.fade,
    page: d.page,
    pics,
    /* 沒有圖的表情不列出來 */
    faces: d.faces.flatMap((f, i) =>
      art.faces[i] ? [{ name: f.name.trim(), pic: faces[i] ?? '' }] : [],
    ),
  };
}
const urlOf = (c: Canvas | null): Promise<string> | string => (c ? pictureUrl(c) : '');
export const htmlFileName = (d: SpinDoc): string => interactiveFileName(S.name, d.title);
export async function buildHtml(d: SpinDoc, art: SpinArt): Promise<InteractiveHtml> {
  const pics: string[] = [];
  for (const c of art.frames) pics.push(await urlOf(c));
  const faces = await Promise.all(art.faces.map(urlOf));
  return spinHtml(S.name, spinConfig(d, art, pics, faces));
}
