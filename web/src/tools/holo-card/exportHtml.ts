import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { mix } from '@/core/vector/kit';
import { backPicture, CARD_H, CARD_W } from './art';
import { type CardConfig, mountCard } from './engine';
import { lightOf } from './foil';
import { foilGlaze, type GlazeLayer, type GlazeSource } from './glaze';
import type { CardDoc } from './model';
import { raster, type Sheet } from './region';
import { S } from './strings';

export const libs = { kit: playerKit, glaze: foilGlaze };
/** 點陣圖 → data URL（k：縮小） */
function toUrl(source: string | GlazeSource, k: number): string {
  if (typeof source === 'string') return source;
  const c = document.createElement('canvas');
  c.width = Math.round(source.width * k);
  c.height = Math.round(source.height * k);
  const g = c.getContext('2d');
  if (!g) return '';
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, c.width, c.height);
  const webp = c.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
}
/** 試玩的設定：圖直接給畫布，不用先壓縮 */
export function playConfig(
  d: CardDoc,
  front: Sheet,
  back: Sheet,
  layers: readonly GlazeLayer[],
): CardConfig {
  return {
    title: d.name.trim() || S.name,
    accent: mix(d.sub2, '#ffffff', 0.2),
    front,
    back,
    layers: [...layers],
    light: lightOf(d),
    tilt: Math.round(d.tilt * 0.4),
    labels: { ...S.player },
  };
}
export const backSheet = (d: CardDoc): Sheet => raster(backPicture(d));
/** 圖都壓成網址，放得進一個檔案 */
export const packed = (c: CardConfig): CardConfig => ({
  ...c,
  front: toUrl(c.front, typeof c.front === 'string' ? 1 : (CARD_W * 1.4) / c.front.width),
  back: toUrl(c.back, 0.9),
  layers: c.layers.map((l) => ({
    ...l,
    map: toUrl(l.map, typeof l.map === 'string' ? 1 : CARD_H / l.map.height),
  })),
});
export const playCss = (s: string): string =>
  [
    playerCss(s, {
      max: 720,
      bg: 'radial-gradient(circle at 50% 35%,#4a4660,#17151f)',
      fg: '#f2eef8',
    }),
    `${s} .hc-card{display:block;width:min(100%,430px,calc(78vh * .714));aspect-ratio:750/1050;margin:10px auto;padding:0;border:0;background:none;perspective:1100px;cursor:pointer;touch-action:pan-y;outline:none}`,
    `${s} .hc-inner{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;will-change:transform}`,
    `${s} .hc-face{position:absolute;inset:0;display:block;overflow:hidden;border-radius:5%/3.6%;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;box-shadow:0 18px 50px #0009}`,
    `${s} .hc-back{transform:rotateY(180deg)}`,
    `${s} .hc-card:focus-visible .hc-face{box-shadow:0 0 0 4px var(--pz-accent),0 18px 50px #0009}`,
    `${s} .hc-pic{display:block;width:100%;height:100%}`,
    `${s} .hc-foil{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}`,
    `${s} .hc-hint,${s} .hc-say{margin:6px 0;text-align:center;font-size:14px;color:#bdb6cc}${s} .hc-say:empty{display:none}`,
  ].join('\n');
export const buildHtml = (d: CardDoc, config: CardConfig): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'hc',
    title: d.name,
    css: playCss,
    mount: mountCard,
    config: packed(config),
    libs,
  });
export const htmlFileName = (d: CardDoc): string => interactiveFileName(S.name, d.name);
