import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { pixelsCanvas } from '@/core/vector/secret';
import type { Shares } from './cipher';
import { mountOverlay, type OverlayConfig } from './engine';
import { nameOf, type OverlayDoc } from './model';
import { S } from './strings';

/** 一個小點一個像素的 PNG（瀏覽器放大時不模糊），檔案才會小 */
function tiny(dots: Uint8Array, w: number, h: number, ink: string, paper: string | null): string {
  const px = new Uint8ClampedArray(w * h * 4);
  const rgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [rgb(ink), paper ? rgb(paper) : null];
  for (let i = 0; i < dots.length; i++) {
    const c = dots[i] ? a : b;
    if (c) px.set([c[0]!, c[1]!, c[2]!, 255], i * 4);
  }
  return pixelsCanvas(px, w, h).toDataURL('image/png');
}
export const playConfig = (d: OverlayDoc, s: Shares): OverlayConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  done: d.done.trim(),
  paper: d.paper,
  width: s.width,
  height: s.height,
  sheets: s.sheets.map((dots, i) => ({
    name: nameOf(d, i),
    src: tiny(dots, s.width, s.height, d.ink, null),
  })),
  labels: { ...S.player },
});
/** 紙的底用 CSS 給：疊在上面的紙也要透得過去，所以用「色彩增值」 */
export const playCss =
  (paper: string) =>
  (s: string): string =>
    [
      playerCss(s, { max: 900 }),
      `${s} .ov-center{margin:0 auto 8px;text-align:center}`,
      `${s} .ov-table{position:relative;overflow:hidden;margin:10px 0 0;border-radius:12px;background:${paper};isolation:isolate}`,
      `${s} .ov-sheet{position:absolute;display:block;padding:0;border:0;outline-offset:-3px;background:transparent;box-shadow:0 0 0 1px #0006;cursor:grab;touch-action:none}`,
      `${s} .ov-sheet:active{cursor:grabbing}`,
      `${s} .ov-sheet img{display:block;width:100%;image-rendering:pixelated;pointer-events:none;user-select:none}`,
    ].join('\n');
export const buildHtml = (d: OverlayDoc, s: Shares): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'ov',
    title: d.title,
    css: playCss(d.paper),
    mount: mountOverlay,
    config: playConfig(d, s),
  });
export const htmlFileName = (d: OverlayDoc): string => interactiveFileName(S.name, d.title);
