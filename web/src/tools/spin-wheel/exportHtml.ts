import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { mountWheel, type WheelConfig } from './engine';
import { allEntries, PALETTE, type WheelDoc } from './model';
import { S } from './strings';

export const playConfig = (d: WheelDoc): WheelConfig => ({
  title: d.title.trim(),
  list: allEntries(d),
  even: d.even,
  remove: d.remove,
  seconds: d.seconds,
  palette: [...PALETTE[d.theme]],
  accent: d.accent,
  labels: { ...S.player },
});
export const playCss = (s: string): string =>
  [
    playerCss(s, { max: 560 }),
    `${s} .sw-title{margin-bottom:10px;text-align:center}`,
    `${s} .sw-box{position:relative;padding-top:18px}`,
    `${s} .sw-wheel{display:block;width:100%;height:auto;filter:drop-shadow(0 8px 18px #0008)}`,
    `${s} .sw-pin{position:absolute;top:0;left:50%;border:18px solid transparent;border-top:44px solid #d2392e;border-bottom:0;transform:translateX(-50%);filter:drop-shadow(0 2px 2px #0008)}`,
    `${s} .sw-result{font-size:24px;font-weight:700}`,
    `${s} .sw-go{min-width:150px;font-size:20px}`,
    `${s} .sw-past{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0;padding:0;list-style:none;font-size:14px}${s} .sw-past li{padding:2px 12px;border-radius:20px;background:#3a3e46}`,
  ].join('\n');
export const buildHtml = (d: WheelDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'sw',
    title: d.title,
    css: playCss,
    mount: mountWheel,
    config: playConfig(d),
  });
export const htmlFileName = (d: WheelDoc): string => interactiveFileName(S.name, d.title);
