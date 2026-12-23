import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { drawPicture, type Picture } from '@/core/vector';
import { markBox, marksPicture, scenePicture, TINT } from './art';
import { type LightConfig, mountLight } from './engine';
import { H, type LightDoc, W } from './model';
import { S } from './strings';

function dataUrl(p: Picture, type: 'image/jpeg' | 'image/png'): string {
  const canvas = document.createElement('canvas');
  canvas.width = p.width;
  canvas.height = p.height;
  const ctx = canvas.getContext('2d');
  if (ctx) drawPicture(ctx, p);
  return canvas.toDataURL(type, 0.86);
}
export const playConfig = (d: LightDoc, images: ReadonlyMap<string, ImageBitmap>): LightConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  done: d.done.trim(),
  width: W,
  height: H,
  scene: dataUrl(scenePicture(d, images), 'image/jpeg'),
  marks: dataUrl(marksPicture(d), 'image/png'),
  tint: TINT[d.light],
  radius: d.radius,
  dim: d.dim,
  count: d.count,
  flicker: d.light === 'candle',
  spots: d.marks.map((m) => {
    const [w, h] = markBox(m);
    return { x: m.x, y: m.y, r: Math.min(w, h) / 2, note: m.note.trim() };
  }),
  labels: { ...S.player },
});
export const playCss = (s: string): string =>
  [
    playerCss(s, { bg: '#0c0c10', max: 1100 }),
    `${s} .lr-board{position:relative;overflow:hidden;width:100%;border-radius:10px;background:#000;cursor:none;touch-action:none;user-select:none}`,
    `${s} .lr-board img,${s} .lr-lit,${s} .lr-tint{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}`,
    `${s} .lr-list{display:flex;flex-direction:column;gap:6px;max-width:44em;margin:8px auto 0;padding:0;list-style:none}`,
    `${s} .lr-list li{padding:6px 14px;border-left:3px solid var(--pz-accent);background:#1b1b22;overflow-wrap:anywhere}`,
  ].join('\n');
export const buildHtml = (d: LightDoc, images: ReadonlyMap<string, ImageBitmap>): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'lr',
    title: d.title,
    page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:#050507}',
    css: playCss,
    mount: mountLight,
    config: playConfig(d, images),
  });
export const htmlFileName = (d: LightDoc): string => interactiveFileName(S.name, d.title);
