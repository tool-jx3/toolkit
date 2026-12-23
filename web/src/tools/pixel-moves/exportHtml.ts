import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { coreConfig, glyphsOf, groundColor } from './clip';
import { pixelCore } from './core';
import { type MovesDoc, now } from './model';
import { MAKERS } from './moves';
import { mountPlayer, type PlayerConfig } from './player';
import { allText, FORMS } from './rules';
import { chipSound } from './sound';
import { S } from './strings';

/** 試玩與匯出共用的設定；字都轉成點陣一起帶著，玩家的電腦不必有像素字型 */
export function playConfig(d: MovesDoc): PlayerConfig & { move: MovesDoc['move'] } {
  const data = now(d);
  return {
    move: d.move,
    title: titleOf(d),
    core: { ...coreConfig(d), glyphs: glyphsOf(`${allText(data)}…0123456789-+%. `) },
    data,
    sound: d.sound,
    labels: { ...S.player },
  };
}
export const titleOf = (d: MovesDoc): string => now(d).name.trim() || FORMS[d.move].label;
export const playCss =
  (d: Pick<MovesDoc, 'theme' | 'ground' | 'color' | 'bar'>) =>
  (s: string): string => {
    const dark = d.theme === 'dark';
    return [
      playerCss(s, {
        max: 960,
        bg: groundColor(d) || (dark ? '#0d0c14' : '#ffffff'),
        fg: dark ? '#f4f0ff' : '#241339',
      }),
      `${s} .pm-stage{position:relative}`,
      `${s} .pm-canvas{display:block;width:100%;height:auto;image-rendering:pixelated}`,
      `${s} .pm-layer{position:absolute;inset:0}`,
      `${s} .pm-hot{position:absolute;margin:0;padding:0;border:0;border-radius:4px;background:transparent;color:transparent;touch-action:manipulation;-webkit-user-select:none;user-select:none}`,
      `${s} .pm-text{caret-color:transparent;font-size:16px;-webkit-user-select:auto;user-select:auto}${s} .pm-text::selection{background:transparent}`,
      `${s} .pm-range{appearance:none;-webkit-appearance:none;cursor:grab;touch-action:pan-y}${s} .pm-range::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:44px}${s} .pm-range::-moz-range-thumb{width:24px;height:44px;border:0;background:transparent}`,
      `${s} .pm-hot:focus-visible{outline:3px solid ${dark ? '#ffd166' : '#8a3fb0'};outline-offset:2px}`,
      `${s} .pm-said{min-height:1.65em;margin:10px 0 0;text-align:center;overflow-wrap:anywhere}`,
      `${s} .pm-hidden{position:absolute;width:1px;height:1px;min-height:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      `${s} .pm-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 18px;margin-top:12px}`,
      `${s} .pm-btn{min-height:44px;padding:6px 18px;border:2px solid ${dark ? '#a79fce' : '#241339'};border-radius:8px;background:${dark ? '#1a1828' : '#ffffff'}}`,
      `${s} .pm-sound{display:flex;min-height:44px;align-items:center;gap:6px;cursor:pointer}`,
    ].join('\n');
  };
export function buildHtml(d: MovesDoc): InteractiveHtml {
  const { move, ...config } = playConfig(d);
  return mountedHtml({
    name: S.name,
    prefix: 'pm',
    title: config.title,
    page: `html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:${groundColor(d) || 'transparent'}}`,
    css: playCss(d),
    mount: mountPlayer,
    config: {
      ...config,
      core: {
        ...config.core,
        font: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
      },
    },
    libs: { core: pixelCore, move: MAKERS[move], chip: chipSound },
  });
}
export const htmlFileName = (d: MovesDoc): string => interactiveFileName(S.name, titleOf(d));
/** 試玩：把畫布、招式與聲音接上去 */
export const mountHere = (root: HTMLElement, config: PlayerConfig & { move: MovesDoc['move'] }) =>
  mountPlayer(root, config, { core: pixelCore, move: MAKERS[config.move], chip: chipSound });
