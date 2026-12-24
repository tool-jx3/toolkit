import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { beamShapes, standShapes, thingShapes, timesOf } from './art';
import { type BalanceConfig, mountBalance } from './engine';
import type { BalanceDoc } from './model';
import { S, THING_LABEL, UNIT } from './strings';

export const playConfig = (d: BalanceDoc): BalanceConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: '#e0b04a',
  art: Array.from({ length: d.count }, (_, i) =>
    pictureSvg({ width: 100, height: 100, items: thingShapes(d.thing, i + 1) }),
  ),
  stand: pictureSvg({ width: 600, height: 340, items: standShapes() }),
  beam: pictureSvg({ width: 600, height: 80, items: beamShapes() }),
  fake: d.fake,
  worst: d.mode === 'worst',
  times: timesOf(d),
  unit: UNIT[d.thing],
  thing: THING_LABEL[d.thing],
  labels: { ...S.player },
});
export const playCss = (s: string): string =>
  [
    playerCss(s, { bg: '#2b241c', fg: '#f1e7d2', max: 700 }),
    `${s} .bp-scale{--tilt:0;position:relative;aspect-ratio:600/370;max-width:600px;margin:6px auto 0}`,
    `${s} .bp-stand,${s} .bp-beam{position:absolute;left:0;top:0;width:100%;pointer-events:none}${s} .bp-stand svg,${s} .bp-beam svg{display:block;width:100%;height:auto;overflow:visible}`,
    `${s} .bp-beam{transform-origin:50% 50%;transform:rotate(calc(var(--tilt)*6deg));transition:transform .8s cubic-bezier(.3,1.5,.5,1)}`,
    `${s} .bp-pan{position:absolute;top:12%;display:flex;width:38%;height:62%;flex-wrap:wrap;align-content:flex-end;justify-content:center;gap:2px;padding:0 5% 15px;transition:transform .8s cubic-bezier(.3,1.5,.5,1)}`,
    `${s} .bp-pan::before{position:absolute;inset:4% 6% 12px;z-index:-1;background:linear-gradient(to top left,transparent calc(50% - 1.5px),#c9b27a calc(50% - 1.5px) calc(50% + 1.5px),transparent calc(50% + 1.5px)) 0 0/50% 100% no-repeat,linear-gradient(to top right,transparent calc(50% - 1.5px),#c9b27a calc(50% - 1.5px) calc(50% + 1.5px),transparent calc(50% + 1.5px)) 100% 0/50% 100% no-repeat;content:""}`,
    `${s} .bp-pan::after{position:absolute;right:0;bottom:-8px;left:0;height:24px;border:2px solid #6b4a10;border-radius:4px 4px 50% 50%/4px 4px 100% 100%;background:linear-gradient(#e3bb57,#8f6717);content:"";pointer-events:none}`,
    `${s} .bp-scale{z-index:0}${s} .bp-l{left:-6.5%;transform:translateY(calc(var(--tilt)*-24px))}${s} .bp-r{right:-6.5%;transform:translateY(calc(var(--tilt)*24px))}`,
    `${s} .bp-pan .bp-coin{width:29%}${s} .bp-pool{display:flex;min-height:82px;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px;padding:10px;border-radius:12px;background:#0004}`,
    `${s} .bp-coin{width:62px;aspect-ratio:1;padding:0;border:3px solid transparent;border-radius:50%;background:none;touch-action:manipulation}${s} .bp-coin svg{display:block;width:100%;height:100%;pointer-events:none}`,
    `${s} .bp-coin:hover{filter:brightness(1.12)}${s} .bp-coin[aria-pressed=true]{border-color:#fff;background:#fff3}`,
    `${s} .bp-acts{margin-top:10px}${s} .bp-log{margin:14px auto 0;padding:0;max-width:30em;list-style:none;text-align:center;font-size:15px;opacity:.85}`,
  ].join('\n');
export const buildHtml = (d: BalanceDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'bp',
    title: d.title,
    css: playCss,
    mount: mountBalance,
    config: playConfig(d),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: BalanceDoc): string => interactiveFileName(S.name, d.title);
