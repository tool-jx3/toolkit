import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { alpha } from '@/core/vector/kit';
import { ICON, KIND_COLOR, layoutOf, SKIN } from './art';
import { type BranchConfig, mountBranch } from './engine';
import { type BranchDoc, nameOf, type Spot, spotsOf } from './model';
import { S } from './strings';

const inner = (id: EmblemId): string =>
  pictureSvg({ width: 110, height: 110, items: emblemShapes(id, { fill: 'currentColor' }) })
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
export function playConfig(d: BranchDoc, spots: readonly Spot[]): BranchConfig {
  const { width, height, at } = layoutOf(d, spots);
  const index = new Map(spots.map((s, i) => [s.id, i]));
  /* 網頁的標題和圖例在外面：上下裁掉一點 */
  const ys = [...at.values()].map((p) => p.y);
  const top = Math.min(...ys) - 80;
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    accent: SKIN[d.look].walked,
    width,
    height: round(Math.min(height, Math.max(...ys) + 80 - top)),
    fog: d.fog,
    nodes: spots.map((s) => {
      const p = at.get(s.id)!;
      return {
        x: round(p.x),
        y: round(p.y - top),
        r: round(p.r),
        layer: s.layer,
        kind: s.kind,
        name: nameOf(d, s),
        text: s.text,
        color: KIND_COLOR[s.kind],
        next: s.next.map((id) => index.get(id)!),
      };
    }),
    icons: Object.fromEntries(Object.entries(ICON).map(([k, id]) => [k, inner(id)])),
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<BranchDoc, 'look'>) =>
  (s: string): string => {
    const P = SKIN[d.look];
    const dark = d.look !== 'parchment';
    return [
      playerCss(s, { max: 1100, bg: P.bg, fg: P.ink }),
      dark ? '' : `${s} .pz-go{color:#fff}`,
      `${s} .bm-title{margin-bottom:8px;text-align:center}`,
      `${s} .bm-scroll{overflow:auto;padding:4px 0 10px}`,
      `${s} .bm-area{position:relative;width:100%}`,
      `${s} .bm-roads{position:absolute;inset:0}${s} .bm-roads svg{display:block;width:100%;height:100%}`,
      `${s} .bm-roads line{stroke:${P.road};stroke-width:5;stroke-linecap:round;stroke-dasharray:2 13}${s} .bm-roads .on{stroke:${P.walked};stroke-width:9;stroke-dasharray:none}${s} .bm-roads .off{opacity:.35}`,
      `${s} .bm-node{position:absolute;display:flex;aspect-ratio:1;align-items:center;justify-content:center;transform:translate(-50%,-50%);padding:0;border:5px solid ${P.hidden};border-radius:50%;background:${P.face};color:${P.ink};font-weight:900}`,
      `${s} .bm-node svg{display:block;width:72%;height:72%}${s} .bm-node:disabled{opacity:1}`,
      `${s} .bm-node[data-state="off"]{opacity:.32}`,
      `${s} .bm-node[data-state="been"]{box-shadow:0 0 0 4px ${P.walked}}`,
      `${s} .bm-node[data-state="here"]{box-shadow:0 0 0 6px ${P.walked},0 0 26px 8px ${alpha(P.walked, 0.6)}}`,
      `${s} .bm-node[data-state="near"]{animation:bm-near 1.6s infinite}${s} .bm-node[data-state="near"]:hover{transform:translate(-50%,-50%) scale(1.12)}`,
      `@keyframes bm-near{50%{box-shadow:0 0 0 7px ${alpha(P.walked, 0.45)}}}`,
      `${s} .bm-card{min-height:5.4em;max-width:40em;margin:6px auto 14px;padding:12px 18px;border:1px solid ${P.road};border-radius:10px;background:${P.face};text-align:center}${s} .bm-card p{margin:4px 0 0;overflow-wrap:anywhere}${s} .bm-hint{color:${P.soft}}`,
    ].join('\n');
  };
export const buildHtml = (d: BranchDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'bm',
    title: d.title,
    css: playCss(d),
    mount: mountBranch,
    config: playConfig(d, spotsOf(d)),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: BranchDoc): string => interactiveFileName(S.name, d.title);
