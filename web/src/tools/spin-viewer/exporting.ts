/** 匯出（規格 1.6）：一個檔案就能轉的 HTML */
import { type InteractiveHtml, interactiveFileName } from '@/core/interactive';
import { pictureUrl, spinHtml } from '@/core/spin/page';
import type { SpinConfig } from '@/core/spin/player';
import type { SpinSkin } from '@/core/spin/stage';
import { type Shown, type SpinArt, shownOf } from './art';
import type { SpinDoc } from './model';
import type { Canvas } from './pictures';
import type { Skin } from './skin';
import { S } from './strings';

/** 播放程式的設定；圖的網址匯出時才有 */
export function spinConfig(
  d: Pick<SpinDoc, 'title' | 'auto' | 'seconds' | 'fade' | 'page' | 'faces'>,
  v: Shown,
  urls?: { pics: string[]; faces: string[]; skin: SpinSkin<string> },
): SpinConfig {
  const { count, lo, hi, loop, width, height, box, look, shot } = v;
  return {
    count,
    lo,
    hi,
    loop,
    width,
    height,
    box,
    title: d.title.trim(),
    look,
    auto: d.auto,
    seconds: d.seconds,
    fade: d.fade,
    page: d.page,
    pics: urls?.pics ?? [],
    /* 沒有圖的表情不列出來 */
    faces: d.faces.flatMap((f, i) =>
      v.faces[i] ? [{ name: f.name.trim(), pic: urls?.faces[i] ?? '' }] : [],
    ),
    shot,
    ...(v.stage ? { stage: v.stage, skin: urls?.skin } : {}),
  };
}
const urlOf = (c: Canvas | null): Promise<string> | string => (c ? pictureUrl(c) : '');
export const htmlFileName = (d: SpinDoc): string => interactiveFileName(S.name, d.title);
export async function buildHtml(d: SpinDoc, art: SpinArt, skin: Skin): Promise<InteractiveHtml> {
  const pics: string[] = [];
  for (const c of art.frames) pics.push(await urlOf(c));
  const faces = await Promise.all(art.faces.map(urlOf));
  const [top, side, card, scene] = await Promise.all(
    [skin.top, skin.side, skin.card, skin.scene].map(urlOf),
  );
  const urls = {
    pics,
    faces,
    skin: { top: top || null, side: side || null, card: card || null, scene: scene || null },
  };
  return spinHtml(S.name, spinConfig(d, shownOf(d, art, skin), urls));
}
