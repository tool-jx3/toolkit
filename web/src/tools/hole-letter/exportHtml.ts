import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { letterPicture, maskPicture } from './art';
import { type HoleConfig, mountHoles } from './engine';
import type { HoleDoc } from './model';
import { makePlan, type Plan } from './rules';
import { S } from './strings';

export const planOf = (d: HoleDoc): Plan => makePlan(d);
export function playConfig(d: HoleDoc, p: Plan): HoleConfig {
  const letter = letterPicture(d, p);
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    win: d.win.trim(),
    accent: '#e0a93a',
    letter: pictureSvg(letter),
    mask: pictureSvg(maskPicture(d, p)),
    ratio: letter.width / letter.height,
    turned: d.turned,
    labels: { ...S.player },
  };
}
export const playCss = (s: string): string =>
  [
    playerCss(s, { bg: '#2e2821', max: 860 }),
    `${s}{overflow:hidden}`,
    `${s} .hl-table{position:relative;width:min(100%,680px);margin:8px auto}`,
    `${s} .hl-letter{position:absolute;inset:0;filter:drop-shadow(0 6px 12px #0008)}`,
    `${s} .hl-table svg{display:block;width:100%;height:100%;pointer-events:none}`,
    `${s} .hl-mask{position:absolute;width:100%;height:100%;padding:0;border:0;background:none;cursor:grab;touch-action:none;filter:drop-shadow(0 8px 10px #000a)}`,
    `${s} .hl-mask:active{cursor:grabbing}`,
    `${s} .pz-bar{position:relative;z-index:1}${s} .pz-status{position:relative;z-index:1;padding:4px 10px;border-radius:8px;background:#2e2821d9}`,
    `${s}[data-done] .pz-status{color:var(--pz-accent);font-weight:700}`,
  ].join('\n');
export const buildHtml = (d: HoleDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'hl',
    title: d.title,
    css: playCss,
    mount: mountHoles,
    config: playConfig(d, planOf(d)),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: HoleDoc): string => interactiveFileName(S.name, d.title);
