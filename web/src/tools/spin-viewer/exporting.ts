/** 匯出（規格 1.6）：一個檔案就能轉的 HTML */
import { canvasToBlob } from '@/core/image';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { lookOf, type SpinArt } from './art';
import type { SpinDoc } from './model';
import type { Canvas } from './pictures';
import { mountSpin, type SpinConfig, spinCss } from './player';
import { paintSpin, spinRules } from './spin';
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
const dataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(new Error('圖片存不進網頁。'));
    r.readAsDataURL(blob);
  });
async function urlOf(c: Canvas | null): Promise<string> {
  if (!c) return '';
  const webp = await canvasToBlob(c, 'image/webp', 0.86).catch(() => null);
  return dataUrl(webp?.type === 'image/webp' ? webp : await canvasToBlob(c, 'image/png'));
}
export const htmlFileName = (d: SpinDoc): string => interactiveFileName(S.name, d.title);
export async function buildHtml(d: SpinDoc, art: SpinArt): Promise<InteractiveHtml> {
  const pics: string[] = [];
  for (const c of art.frames) pics.push(await urlOf(c));
  const faces = await Promise.all(art.faces.map(urlOf));
  return mountedHtml({
    name: S.name,
    prefix: 'sv',
    title: d.title,
    /* 底色由播放程式決定：OBS 裡要透明 */
    page: 'html,body{margin:0;background:transparent}body{box-sizing:border-box;min-height:100vh;padding:12px}',
    css: spinCss,
    mount: mountSpin,
    config: spinConfig(d, art, pics, faces),
    libs: { rules: spinRules, paint: paintSpin },
  });
}
