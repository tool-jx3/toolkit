import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { makeKit } from './kit';
import { type FeelDoc, valuesOf } from './model';
import { type FeelConfig, type FeelLibs, mountFeel } from './player';
import { defaults, demoOf } from './rules';
import { makeRunner } from './runner';
import { feelSound } from './sound';
import { S } from './strings';
import type { Demo } from './types';

export const libsOf = (d: Demo): FeelLibs => ({
  kit: makeKit,
  runner: makeRunner,
  init: d.init,
  make: d.make,
  chip: feelSound,
});
/** 站上的預覽：沒有說明與「調整」（左邊有） */
export const configOf = (d: Demo, values: FeelConfig['values'], sound: boolean): FeelConfig => ({
  title: d.name,
  look: '',
  lanes: d.lanes,
  h: d.h ?? 180,
  loop: d.loop,
  still: d.still,
  values,
  sound,
  keys: d.keys ?? [],
  tap: d.tap ?? '',
  labels: { ...S.player },
});
/** 站上用工作台的顏色（var），匯出用寫死的深色 */
export const feelCss = (
  s: string,
  c: Record<'ink' | 'mute' | 'panel' | 'edge' | 'good' | 'bad' | 'hot' | 'focus', string>,
) =>
  [
    `${s}{display:flex;width:100%;max-width:max(480px,calc((100vh - var(--gf-rest,300px)) * var(--gf-ratio,1.78)));margin:0 auto;min-width:0;flex-direction:column;gap:12px;color:${c.ink};font-size:15px;line-height:1.6}`,
    `${s} *{box-sizing:border-box}`,
    `${s} .gf-view{display:flex;flex-direction:column;gap:10px;border-radius:12px;outline:none}`,
    `${s} .gf-view:focus-visible{outline:3px solid ${c.focus};outline-offset:3px}`,
    `${s} .gf-lane{overflow:hidden;border:1px solid ${c.edge};border-radius:10px;background:${c.panel}}`,
    `${s} .gf-lane[data-on="1"]{border-color:${c.good}}`,
    `${s} .gf-head{display:flex;min-height:36px;align-items:center;justify-content:space-between;gap:4px 12px;padding:4px 12px;flex-wrap:wrap}`,
    `${s} .gf-name{font-weight:700}${s} .gf-lane[data-on="0"] .gf-name{color:${c.mute}}`,
    `${s} .gf-say{font-size:14px;font-variant-numeric:tabular-nums;color:${c.mute}}${s} .gf-say[data-tone=good]{color:${c.good}}${s} .gf-say[data-tone=bad]{color:${c.bad}}`,
    `${s} .gf-canvas{display:block;width:100%;height:auto}`,
    `${s} .gf-tap{cursor:pointer;touch-action:manipulation}`,
    `${s} .gf-pad,${s} .gf-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}`,
    `${s} .gf-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}`,
    `${s} .gf-pad{flex:1 1 auto;justify-content:space-between}${s} .gf-side{display:flex;gap:8px}`,
    `${s} .gf-btn,${s} .gf-key{min-height:40px;padding:4px 14px;border:1px solid ${c.edge};border-radius:8px;background:${c.panel};color:${c.ink};font:inherit;cursor:pointer}`,
    `${s} .gf-key{min-width:64px;min-height:52px;font-size:18px;font-weight:700;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}`,
    `${s} .gf-key.gf-down{border-color:${c.hot};background:${c.hot};color:#1c1406}`,
    `${s} .gf-btn:hover,${s} .gf-key:hover{border-color:${c.mute}}`,
    `${s} .gf-play{min-width:72px;font-weight:700}`,
    `${s} button:focus-visible,${s} input:focus-visible,${s} select:focus-visible,${s} summary:focus-visible{outline:3px solid ${c.focus};outline-offset:2px}`,
    `${s} .gf-check{display:inline-flex;min-height:40px;align-items:center;gap:8px;cursor:pointer}${s} input[type=checkbox]{width:18px;height:18px;accent-color:${c.good}}`,
    `${s} .gf-look{margin:0;white-space:pre-line}`,
    `${s} .gf-knobs{padding:10px 14px;border:1px solid ${c.edge};border-radius:10px;background:${c.panel}}${s} summary{font-weight:700;cursor:pointer}`,
    `${s} .gf-looks{margin-top:10px}${s} .gf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 20px;margin:12px 0}`,
    `${s} .gf-knob:not(.gf-check){display:flex;flex-direction:column;gap:4px}${s} input[type=range]{width:100%;height:28px;margin:0;accent-color:${c.good}}`,
    `${s} select{min-height:40px;padding:4px 8px;border:1px solid ${c.edge};border-radius:8px;background:${c.panel};color:${c.ink};font:inherit}`,
  ].join('\n');
const DARK = {
  ink: '#eef2fb',
  mute: '#aab3c8',
  panel: '#1b2030',
  edge: '#3a4259',
  good: '#5ee2a8',
  bad: '#ff8a94',
  hot: '#ffc65a',
  focus: '#ffd166',
};
export function buildHtml(doc: FeelDoc): InteractiveHtml {
  const d = demoOf(doc.demo);
  const config: FeelConfig = {
    ...configOf(d, valuesOf(doc), doc.sound),
    look: `${d.look}${d.tap ? `\n${d.tap}。` : ''}`,
    ...(doc.knobs
      ? {
          knobs: d.params,
          looks: d.presets?.map((p) => ({
            name: p.name,
            v: { ...defaults(d), ...(p.v as object) },
          })),
        }
      : {}),
  };
  return mountedHtml({
    name: S.name,
    prefix: 'gf',
    title: d.name,
    page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:#10131d}',
    css: (s) =>
      `${feelCss(s, DARK)}\n${s}{font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}`,
    mount: mountFeel,
    config,
    libs: libsOf(d) as unknown as Record<string, (...args: never[]) => unknown>,
  });
}
export const htmlFileName = (doc: FeelDoc): string =>
  interactiveFileName(S.name, demoOf(doc.demo).name);
