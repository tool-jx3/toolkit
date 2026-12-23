import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { type Bitmap, mix } from '@/core/vector/kit';
import { backPicture, CARD_H, CARD_W, frontPicture } from './art';
import { type CardConfig, mountCard } from './engine';
import { HUE_STOPS, maskLayers, raster } from './foil';
import type { CardDoc } from './model';
import { S } from './strings';

export const libs = { kit: playerKit };
/** 點陣圖 → data URL（k：縮小） */
function toUrl(source: CanvasImageSource, k: number, png = false): string {
  const c = document.createElement('canvas');
  c.width = Math.round(CARD_W * k);
  c.height = Math.round(CARD_H * k);
  const g = c.getContext('2d');
  if (!g) return '';
  g.drawImage(source, 0, 0, c.width, c.height);
  const webp = png ? '' : c.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
}
export function playConfig(d: CardDoc, img: Bitmap | null): CardConfig {
  return {
    title: d.name.trim() || S.name,
    accent: mix(d.sub2, '#ffffff', 0.2),
    front: toUrl(raster(frontPicture(d, img)), 1),
    back: toUrl(raster(backPicture(d)), 0.8),
    masks: d.foil === 'none' ? [] : maskLayers(d).map((m) => toUrl(m, 0.8)),
    stops: [...HUE_STOPS[d.hue]],
    power: d.power / 100,
    tilt: Math.round(d.tilt * 0.4),
    labels: { ...S.player },
  };
}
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
    `${s} .hc-face img{display:block;width:100%;height:100%}`,
    `${s} .hc-foil,${s} .hc-glare{position:absolute;inset:0;pointer-events:none}`,
    `${s} .hc-foil{background-size:260% 260%;mix-blend-mode:color-dodge;mask-size:100% 100%;-webkit-mask-size:100% 100%}`,
    `${s} .hc-glare{mix-blend-mode:soft-light}`,
    `${s} .hc-hint,${s} .hc-say{margin:6px 0;text-align:center;font-size:14px;color:#bdb6cc}${s} .hc-say:empty{display:none}`,
  ].join('\n');
export const buildHtml = (d: CardDoc, img: Bitmap | null): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'hc',
    title: d.name,
    css: playCss,
    mount: mountCard,
    config: playConfig(d, img),
    libs,
  });
export const htmlFileName = (d: CardDoc): string => interactiveFileName(S.name, d.name);
