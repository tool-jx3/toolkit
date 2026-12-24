import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openingSvg } from '@/core/vector/openings';
import { LOOK } from './art';
import { type MazeConfig, mountMaze } from './engine';
import type { MazeDoc, Theme } from './model';
import { MAX_NOTES, type Maze, makeMaze } from './rules';
import { S } from './strings';

export const notesOf = (d: Pick<MazeDoc, 'notes'>): string[] =>
  d.notes
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, MAX_NOTES);
export const mazeOf = (d: MazeDoc): Maze => makeMaze({ ...d, notes: notesOf(d).length });
export const playConfig = (d: MazeDoc, m: Maze): MazeConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: LOOK[d.theme].accent,
  maze: m,
  notes: notesOf(d),
  look: LOOK[d.theme],
  map: d.map,
  time: d.time,
  labels: { ...S.player },
});
export const playCss =
  (theme: Theme) =>
  (s: string): string =>
    [
      playerCss(s, { bg: LOOK[theme].bg, max: 760 }),
      `${s} .mw-info{justify-content:space-between;margin-bottom:8px}${s} .mw-info strong{color:var(--pz-accent)}`,
      `${s} .mw-box{position:relative}${s} .mw-view{display:block;width:100%;height:auto;border-radius:10px;background:#000}`,
      `${s} .mw-map{position:absolute;top:10px;right:10px;width:26%;max-width:150px;height:auto;border-radius:4px;image-rendering:pixelated;opacity:.9}`,
      `${s} .mw-note{min-height:3.3em;margin:10px 0 4px;text-align:center;color:var(--pz-accent);white-space:pre-line;overflow-wrap:anywhere}`,
      `${s} .mw-pad{display:grid;grid-template-columns:repeat(3,68px);gap:8px;justify-content:center}`,
      `${s} .mw-pad .pz-btn{min-height:52px;padding:0;font-size:22px;touch-action:manipulation}${s} .mw-pad [data-go="back"]{grid-column:2}`,
    ].join('\n');
export const buildHtml = (d: MazeDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'mw',
    title: d.title,
    css: playCss(d.theme),
    mount: mountMaze,
    config: playConfig(d, mazeOf(d)),
    libs: { kit: playerKit },
  });
export const htmlFileName = (d: MazeDoc): string => interactiveFileName(S.name, d.title);
