import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { cellShapes, LOOK } from './art';
import { mountPipes, type PipeConfig } from './engine';
import type { PipeDoc } from './model';
import type { Pipes } from './rules';
import { ENDS, S } from './strings';

export const playConfig = (d: PipeDoc, p: Pipes): PipeConfig => {
  const art = (wet: boolean) =>
    p.start.map((m, i) =>
      pictureSvg({
        width: 100,
        height: 100,
        items: [
          {
            type: 'group',
            x: 50,
            y: 50,
            items: cellShapes(
              m,
              d.theme,
              d.color,
              wet,
              i === p.source ? 'source' : p.sinks.includes(i) ? 'sink' : 'pipe',
            ),
          },
        ],
      }),
    );
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    win: d.win.trim(),
    lose: d.lose.trim(),
    opening: openingSvg(d.opening),
    accent: d.color,
    cols: p.cols,
    rows: p.rows,
    start: p.start,
    fixed: p.fixed,
    source: p.source,
    sinks: p.sinks,
    time: d.time,
    show: d.show,
    dry: art(false),
    wet: art(true),
    names: [...ENDS[d.theme]],
    labels: { ...S.player },
  };
};
export const playCss =
  (d: Pick<PipeDoc, 'theme'>) =>
  (s: string): string => {
    const L = LOOK[d.theme];
    return [
      playerCss(s, { bg: L.board, max: 640 }),
      `${s} .pp-time:empty{display:none}`,
      `${s} .pp-time{padding:0 12px;border-radius:7px;background:#0009;color:var(--pz-accent);font-weight:700}`,
      `${s} .pp-board{display:grid;gap:0;margin:12px 0 0;padding:8px;border-radius:12px;background:${L.edge}}`,
      `${s} .pp-cell{position:relative;aspect-ratio:1;min-width:0;padding:0;border:1px solid ${L.edge};border-radius:7%;background:${L.tile}}`,
      `${s} .pp-cell:hover:not([data-fixed]){filter:brightness(1.14)}`,
      `${s} .pp-cell[data-fixed]{cursor:default;background:radial-gradient(circle at 9% 9%,${L.edge} 5%,transparent 5.5%),radial-gradient(circle at 91% 9%,${L.edge} 5%,transparent 5.5%),radial-gradient(circle at 9% 91%,${L.edge} 5%,transparent 5.5%),radial-gradient(circle at 91% 91%,${L.edge} 5%,transparent 5.5%),${L.fixed}}`,
      `${s} .pp-turn,${s} .pp-art{position:absolute;inset:0;display:block}${s} .pp-turn{transition:transform .14s}`,
      `${s} .pp-art svg{display:block;width:100%;height:100%}`,
      `${s} .pp-wet{opacity:0;transition:opacity .2s}${s} .pp-cell[data-wet] .pp-wet{opacity:1}`,
      `${s} .pp-cell:focus-visible{z-index:1}`,
    ].join('\n');
  };
export const buildHtml = (d: PipeDoc, p: Pipes): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'pp',
    title: d.title,
    css: playCss(d),
    mount: mountPipes,
    config: playConfig(d, p),
  });
export const htmlFileName = (d: PipeDoc): string => interactiveFileName(S.name, d.title);
