import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { blockShapes, CELL, floorShapes, LOOK } from './art';
import { mountSlide, type SlideConfig } from './engine';
import type { SlideDoc } from './model';
import type { Slide } from './rules';
import { NAMES, S } from './strings';

const RIM = 0.24;
export const playConfig = (d: SlideDoc, s: Slide): SlideConfig => {
  const side = (s.size + RIM * 2) * CELL;
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    win: d.win.trim(),
    lose: d.lose.trim(),
    opening: openingSvg(d.opening),
    accent: d.color,
    size: s.size,
    rim: RIM,
    floor: pictureSvg({
      width: side,
      height: side,
      items: [{ type: 'group', x: RIM * CELL, y: RIM * CELL, items: floorShapes(d.theme, s) }],
    }),
    blocks: s.blocks.map((b, i) => ({
      ...b,
      name: NAMES[d.theme][i ? 1 : 0],
      art: pictureSvg({
        width: (b.dir === 'h' ? b.len : 1) * CELL,
        height: (b.dir === 'v' ? b.len : 1) * CELL,
        items: blockShapes(d, b, i),
      }),
    })),
    stones: s.stones,
    limit: d.spare ? s.steps.length + d.spare : 0,
    time: d.time,
    labels: { ...S.player },
  };
};
export const playCss =
  (d: Pick<SlideDoc, 'theme' | 'size'>) =>
  (s: string): string => {
    const n = Number(d.size);
    const rim = `${(RIM / (n + RIM * 2)) * 100}%`;
    return [
      playerCss(s, { bg: LOOK[d.theme].bg, max: 620 }),
      `${s} .sl-time:empty{display:none}${s} .sl-time{padding:0 12px;border-radius:7px;background:#0009;color:var(--pz-accent);font-weight:700}`,
      `${s} .sl-board{position:relative;aspect-ratio:1;margin:12px 0 0;user-select:none}`,
      `${s} .sl-floor svg,${s} .sl-piece svg{display:block;width:100%;height:100%;pointer-events:none}`,
      `${s} .sl-floor{position:absolute;inset:0}`,
      `${s} .sl-area{position:absolute;inset:${rim}}`,
      `${s} .sl-piece{position:absolute;padding:0;border:0;border-radius:10%;background:none;touch-action:none;transition:left .12s,top .12s}`,
      `${s} .sl-h{cursor:ew-resize}${s} .sl-v{cursor:ns-resize}`,
      `${s} .sl-piece.sl-held{transition:none;filter:brightness(1.12)}${s} .sl-piece:focus-visible{z-index:1}`,
      `${s} .sl-out{transform:translateX(70%);opacity:0;transition:transform .7s ease-in,opacity .7s ease-in!important}`,
    ].join('\n');
  };
export const buildHtml = (d: SlideDoc, s: Slide): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'sl',
    title: d.title,
    css: playCss(d),
    mount: mountSlide,
    config: playConfig(d, s),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: SlideDoc): string => interactiveFileName(S.name, d.title);
