import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { emblemShapes } from '@/core/vector/emblems';
import { mix } from '@/core/vector/kit';
import { openingSvg } from '@/core/vector/openings';
import { BODY } from './art';
import { mountPager, type PagerConfig } from './engine';
import type { PagerDoc } from './model';
import { GLYPHS, scramble } from './rules';
import { S } from './strings';

/** 紋樣變成 SVG 裡面的內容 */
const emblemSvg = (d: PagerDoc): string =>
  pictureSvg({ width: 110, height: 110, items: emblemShapes(d.emblem, { fill: 'currentColor' }) })
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
export const playConfig = (d: PagerDoc): PagerConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  orders: d.orders
    .filter((o) => o.text.trim())
    .map((o) => ({ text: o.text.trim(), limit: o.limit })),
  turn: d.turn,
  mark: d.mark.trim(),
  glyphs: GLYPHS[d.glyphs],
  reveal: d.reveal,
  done: d.done.trim() || '完成',
  fail: d.fail.trim() || '違背',
  doneText: d.doneText.trim(),
  failText: d.failText.trim(),
  endText: d.endText.trim(),
  tally: d.tally,
  sound: d.sound,
  emblem: emblemSvg(d),
  opening: openingSvg(d.opening),
  accent: d.color,
  labels: { ...S.player },
});
export const playCss =
  (d: Pick<PagerDoc, 'body' | 'color'>) =>
  (s: string): string => {
    const [hi, mid, low, ink] = BODY[d.body];
    const lit = mix(d.color, '#ffffff', 0.25);
    return [
      playerCss(s, { max: 640, bg: '#1b1d22' }),
      `${s} .pp-body{display:grid;grid-template-columns:1fr 64px;gap:12px 14px;padding:22px 20px 16px;border:2px solid ${low};border-radius:36px;background:linear-gradient(${hi},${mid} 14%,${mid} 80%,${low});box-shadow:inset 0 0 0 4px ${hi}44,0 14px 30px #000a}`,
      `${s} .pp-lcd{position:relative;display:flex;min-height:210px;align-items:center;justify-content:center;overflow:hidden;padding:16px;border:10px solid ${low};border-radius:16px;background:${mix('#05070a', d.color, 0.04)};color:${lit}}`,
      `${s} .pp-lcd::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 3px,#0002 3px 5px),linear-gradient(120deg,#fff2,#fff0 45%);pointer-events:none}`,
      `${s}[data-state="read"] .pp-lcd,${s}[data-state="order"] .pp-lcd,${s}[data-state="done"] .pp-lcd,${s}[data-state="fail"] .pp-lcd,${s}[data-state="end"] .pp-lcd{background:radial-gradient(${mix('#05070a', d.color, 0.3)},${mix('#05070a', d.color, 0.1)})}`,
      `${s}[data-state="fail"] .pp-lcd{color:#ff8f85}`,
      `${s} .pp-words{margin:0;font-size:1.4em;font-weight:700;line-height:1.5;text-align:center;overflow-wrap:anywhere;text-shadow:0 0 12px currentColor}`,
      `${s} .pp-side{display:flex;flex-direction:column;align-items:center;gap:18px;padding-top:8px}`,
      `${s} .pp-lamp{width:22px;height:22px;border:4px solid ${low};border-radius:50%;background:${mix(low, d.color, 0.25)}}`,
      `${s}[data-state="ring"] .pp-lamp{background:${d.color};box-shadow:0 0 18px ${d.color};animation:pp-blink .7s steps(1) infinite}`,
      `${s}[data-state="ring"] .pp-body{animation:pp-shake .18s linear 6}`,
      `${s} .pp-badge{width:52px;color:${ink}}${s} .pp-badge svg{display:block;width:100%}`,
      `${s} .pp-mark{grid-column:1/-1;min-height:1.6em;padding:0 6px;color:${ink};font-weight:700;letter-spacing:.12em;overflow-wrap:anywhere}`,
      `${s} .pp-status{min-height:3.3em}`,
      `${s} .pp-clock{min-height:1.65em;margin:0 0 8px;text-align:center;color:#ffc46b}`,
      `${s} .pp-no{border-color:#d2645a;background:#7a2c27}`,
      `${s} .pp-tally{margin:14px 0 0;text-align:center;font-variant-numeric:tabular-nums}`,
      `${s} .pp-sound{display:flex;align-items:center;gap:6px;width:max-content;margin:10px auto 0;font-size:14px;cursor:pointer}`,
      `@keyframes pp-blink{50%{background:${low};box-shadow:none}}`,
      `@keyframes pp-shake{25%{transform:translateX(-2px) rotate(-.4deg)}75%{transform:translateX(2px) rotate(.4deg)}}`,
      `@media (max-width:440px){${s} .pp-body{grid-template-columns:1fr;padding:16px 14px}${s} .pp-side{flex-direction:row;justify-content:space-between;padding:0 6px}${s} .pp-badge{width:34px}}`,
    ].join('\n');
  };
export const buildHtml = (d: PagerDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'pp',
    title: d.title,
    css: playCss(d),
    mount: mountPager,
    config: playConfig(d),
    libs: { kit: playerKit, scramble },
  });
export const htmlFileName = (d: PagerDoc): string => interactiveFileName(S.name, d.title);
