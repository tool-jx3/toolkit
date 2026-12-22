/** 玩家的 HTML：一個檔案，圖內嵌、不用連網（程式＝engine.ts 的 mountBeam 原樣放進去） */
import {
  type InteractiveHtml,
  interactiveFileName,
  scriptJson,
  standaloneDocument,
  styleText,
  widgetId,
} from '@/core/interactive';
import { type Picture, pictureSvg } from '@/core/vector';
import { type Angle, entryCell, type MirrorKind } from './core';
import { type BeamConfig, mountBeam } from './engine';
import type { BeamDoc } from './model';
import { CELL, DIR_NAME, mirrorShapes, roomPicture } from './picture';
import { S } from './strings';

const dataUri = (p: Picture): string => `data:image/svg+xml,${encodeURIComponent(pictureSvg(p))}`;

export function beamConfig(d: BeamDoc): BeamConfig {
  const p = d.puzzle;
  const { picture, origin } = roomPicture(d, 'room', { bare: true });
  const art: Record<string, string[]> = {};
  for (const kind of new Set(p.start.map((m) => m.kind)) as Set<MirrorKind>)
    art[kind] = ([0, 1] as Angle[]).map((o) =>
      dataUri({
        width: CELL,
        height: CELL,
        items: [{ type: 'group', x: CELL / 2, y: CELL / 2, items: mirrorShapes({ o, kind }, '') }],
      }),
    );
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    win: d.winText.trim() || S.player.solved,
    trap: d.trapText.trim() || S.player.trapped,
    background: dataUri(picture),
    width: picture.width,
    height: picture.height,
    cell: CELL,
    ox: origin.x,
    oy: origin.y,
    cols: p.cols,
    rows: p.rows,
    cells: p.cells,
    emitter: p.emitter,
    target: p.target,
    traps: p.traps,
    at: entryCell(p),
    mirrors: p.start,
    art,
    color: d.beamColor,
    labels: { ...S.player.labels, dirs: [...DIR_NAME] },
  };
}

export function beamCss(s: string): string {
  return [
    `${s}{box-sizing:border-box;width:100%;max-width:1200px;margin:0 auto;padding:16px;border-radius:14px;background:#1d1f24;color:#eceae5;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
    `${s} .bm-title{margin:0 0 4px;font-size:22px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .bm-intro{margin:0 0 10px;color:#b5bac1;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .bm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px}`,
    `${s} .bm-count{margin-right:auto;font-variant-numeric:tabular-nums}`,
    `${s} .bm-btn{margin:0;padding:6px 14px;border:1px solid #454b55;border-radius:8px;background:#2e333b;color:inherit;font:inherit;font-size:14px;cursor:pointer}`,
    `${s} .bm-btn:hover{background:#3a404a}${s} .bm-btn:disabled{opacity:.45;cursor:default}`,
    `${s} .bm-btn:focus-visible{outline:2px solid #ffd26a;outline-offset:2px}`,
    `${s} .bm-scroll{overflow-x:auto}`,
    `${s} .bm-board{display:block;width:100%;height:auto;border-radius:8px;user-select:none;-webkit-user-select:none}`,
    `${s} .bm-beam{fill:none;stroke:var(--bm-beam);stroke-linejoin:round;stroke-linecap:round}`,
    `${s} .bm-wide{stroke-width:18;opacity:.35}${s} .bm-thin{stroke-width:7;stroke-dasharray:22 6;animation:bm-flow .7s linear infinite}`,
    `${s}[data-solved] .bm-thin{stroke-dasharray:none;animation:none}`,
    '@keyframes bm-flow{to{stroke-dashoffset:-28}}',
    `@media (prefers-reduced-motion:reduce){${s} .bm-thin{animation:none}}`,
    `${s} .bm-mirror,${s} .bm-arrow{cursor:pointer;outline:none}`,
    `${s} .bm-ring{fill:transparent;stroke:transparent;stroke-width:4}`,
    `${s} .bm-mirror:hover .bm-ring{stroke:#ffd26a88}${s} .bm-mirror[aria-pressed="true"] .bm-ring,${s} .bm-mirror:focus-visible .bm-ring{stroke:#ffd26a}`,
    `${s} .bm-arrow circle{fill:#ffd26a;stroke:#1d1f24;stroke-width:3}${s} .bm-arrow path{fill:none;stroke:#1d1f24;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}`,
    `${s} .bm-turn path{stroke-width:4}`,
    `${s} .bm-arrow:hover circle,${s} .bm-arrow:focus-visible circle{fill:#fff}`,
    `${s} .bm-you circle{fill:#3f7fd6;stroke:#fff;stroke-width:3}${s} .bm-you text{fill:#fff;font-weight:700}`,
    `${s} .bm-say{min-height:1.6em;margin:12px 0 0;font-size:17px;font-weight:700;overflow-wrap:anywhere}`,
    `${s}[data-solved] .bm-say{color:#ffd26a}${s}[data-trap] .bm-say{color:#ff8a80}`,
    `${s} .bm-hint{margin:6px 0 0;font-size:13px;color:#9aa1ab}`,
  ].join('\n');
}

export function buildHtml(d: BeamDoc): InteractiveHtml {
  const id = widgetId('bm');
  const snippet = `<!-- ${S.html.commentStart} -->
<div id="${id}"></div>
<style>
${styleText(beamCss(`#${id}`))}
</style>
<script>
(function () {
  var root = document.getElementById(${scriptJson(id)});
  if (!root || root.getAttribute('data-ready')) return;
  var mount = (${mountBeam.toString()});
  mount(root, ${scriptJson(beamConfig(d))});
})();
</script>
<!-- ${S.html.commentEnd} -->`;
  return {
    snippet,
    standalone: standaloneDocument({
      title: d.title.trim() || S.name,
      css: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:#121317}',
      body: snippet,
    }),
  };
}
export const htmlFileName = (d: BeamDoc): string => interactiveFileName(S.name, d.title);
