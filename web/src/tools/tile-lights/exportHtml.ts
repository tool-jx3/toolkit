import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { CELL, LOOK, tileShapes } from './art';
import { type LightsConfig, mountLights } from './engine';
import type { LightsDoc } from './model';
import { type Lights, makeLights } from './rules';
import { LINK_RULE, S } from './strings';

export const lightsOf = (d: LightsDoc): Lights => makeLights(d);
export const playConfig = (d: LightsDoc, s: Lights): LightsConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: d.glow,
  cols: s.cols,
  art: s.start.map((_, i) => {
    if (s.holes.includes(i)) return null;
    const art = (on: boolean) =>
      pictureSvg({ width: CELL, height: CELL, items: tileShapes(d.theme, d.glow, i, on) });
    return { on: art(true), off: art(false) };
  }),
  touch: s.touch,
  start: s.start,
  lit: d.lit,
  limit: d.spare ? s.press.length + d.spare : 0,
  time: d.time,
  rule: d.rule ? LINK_RULE[d.link] : '',
  labels: { ...S.player },
});
export const playCss =
  (d: Pick<LightsDoc, 'theme' | 'cols'>) =>
  (s: string): string =>
    [
      playerCss(s, { bg: LOOK[d.theme].bg, max: Math.max(420, d.cols * 100 + 60) }),
      `${s} .tl-time:empty{display:none}${s} .tl-time{font-weight:700;color:var(--pz-accent)}`,
      `${s} .tl-board{display:grid;gap:7px;margin:12px auto 0;padding:14px;border-radius:14px;background:${LOOK[d.theme].floor};user-select:none}`,
      `${s} .tl-cell{position:relative;aspect-ratio:1;min-width:0;padding:0;border:0;border-radius:10%;background:none;touch-action:manipulation}`,
      `${s} .tl-cell:hover{filter:brightness(1.12)}${s} .tl-cell:active{transform:scale(.96)}`,
      `${s} .tl-cell span{position:absolute;inset:0}${s} .tl-cell svg{display:block;width:100%;height:100%;pointer-events:none}`,
      `${s} .tl-on{opacity:0;transition:opacity .22s}${s} .tl-lit .tl-on{opacity:1}`,
    ].join('\n');
export const buildHtml = (d: LightsDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'tl',
    title: d.title,
    css: playCss(d),
    mount: mountLights,
    config: playConfig(d, lightsOf(d)),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: LightsDoc): string => interactiveFileName(S.name, d.title);
