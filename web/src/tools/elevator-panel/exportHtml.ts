import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openSealed, sealText } from '@/core/interactive/seal';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { buttonShapes, LOOK } from './art';
import { type ElevatorConfig, mountElevator } from './engine';
import type { ElevatorDoc } from './model';
import { orderCode, parseFloors, parseOrder } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, open: openSealed };
/** 不能匯出的原因；可以時是 null */
export function problemOf(d: ElevatorDoc): string | null {
  const floors = parseFloors(d.floors);
  if (floors.length < 2) return S.noFloors;
  const { order, unknown } = parseOrder(d.order, floors);
  if (unknown.length) return S.unknown(unknown);
  return order.length < 2 ? S.shortOrder : null;
}
export function playConfig(d: ElevatorDoc): ElevatorConfig {
  const floors = parseFloors(d.floors);
  if (!floors.length) floors.push({ label: '1', name: '', scene: '' });
  const { order } = parseOrder(d.order, floors);
  const art = (label: string, on: boolean) =>
    pictureSvg({ width: 100, height: 100, items: buttonShapes(label, d, on) });
  const start = floors.findIndex((f) => f.label === d.start.trim());
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    opening: openingSvg(d.opening),
    accent: '#e0a93a',
    columns: Math.min(d.columns, floors.length),
    floors: floors.map((f) => ({
      label: f.label,
      scene: f.scene,
      on: art(f.label, true),
      off: art(f.label, false),
    })),
    blank: d.blank ? art('', false) : '',
    start: start < 0 ? floors.length - 1 : start,
    length: Math.max(2, order.length),
    sealed: null,
    plain: {
      code: orderCode(order),
      text: JSON.stringify([d.secret.trim() || '?', d.win.trim()]),
    },
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<ElevatorDoc, 'look' | 'glow'>) =>
  (s: string): string => {
    const c = LOOK[d.look];
    return [
      playerCss(s, { bg: c.bg, max: 860 }),
      `${s} .ev-car{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:stretch}`,
      `${s} .ev-view{position:relative;display:flex;min-height:380px;align-items:center;justify-content:center;overflow:hidden;border:10px solid ${c.b};border-radius:6px;background:radial-gradient(circle at 50% 40%,#4b4436,#14120f 75%)}`,
      `${s} .ev-scene{margin:0;padding:24px;max-width:22em;color:#f4ead2;font-size:18px;line-height:1.9;text-align:center;white-space:pre-line;overflow-wrap:anywhere}`,
      `${s} .ev-door{position:absolute;top:0;bottom:0;width:50%;background:linear-gradient(90deg,${c.b},${c.a} 45%,${c.b});transition:transform .7s ease-in-out}`,
      `${s} .ev-left{left:0;border-right:2px solid ${c.edge}}${s} .ev-right{right:0;border-left:2px solid ${c.edge}}`,
      `${s} .ev-open .ev-left{transform:translateX(-94%)}${s} .ev-open .ev-right{transform:translateX(94%)}`,
      `${s} .ev-panel{display:flex;min-width:0;flex-direction:column;align-items:center;gap:14px;padding:16px;border-radius:10px;background:linear-gradient(135deg,${c.a},${c.b})}`,
      `${s} .ev-screen{display:flex;width:100%;min-width:130px;height:66px;align-items:center;justify-content:center;gap:12px;border-radius:7px;background:#0c0d0f;color:${d.glow};font:700 36px Consolas,Menlo,monospace}`,
      `${s} .ev-arrow:empty{display:none}${s} .ev-arrow{font-size:24px}${s} .ev-odd{animation:ev-odd .3s 5 steps(2)}@keyframes ev-odd{50%{opacity:.15}}`,
      `${s} .ev-grid{display:grid;justify-content:center;gap:4px}`,
      `${s} .ev-btn{display:block;width:100%;aspect-ratio:1;min-width:44px;padding:0;border:0;border-radius:50%;background:none}`,
      `${s} .ev-btn svg{display:block;width:100%;height:100%;pointer-events:none}${s} .ev-btn:hover{filter:brightness(1.1)}${s} .ev-busy .ev-btn{cursor:default;filter:none}`,
      `@media (max-width:560px){${s} .ev-car{grid-template-columns:1fr}${s} .ev-view{min-height:230px}}`,
    ].join('\n');
  };
export async function buildHtml(d: ElevatorDoc): Promise<InteractiveHtml> {
  const { plain, ...config } = playConfig(d);
  return mountedHtml({
    name: S.name,
    prefix: 'ev',
    title: d.title,
    css: playCss(d),
    mount: mountElevator,
    config: { ...config, plain: null, sealed: await sealText(plain!.code, plain!.text) },
    libs,
  });
}
export const htmlFileName = (d: ElevatorDoc): string => interactiveFileName(S.name, d.title);
