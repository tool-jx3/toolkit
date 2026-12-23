import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { boardShapes, LOOK, layout, pieceShapes } from './art';
import { type BoardConfig, mountBoard } from './engine';
import type { BoardDoc } from './model';
import { afterMoves, applyMove, axis, fullName, gridOf, moveText, SIDES, sideOf } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, apply: applyMove };
export function playConfig(d: BoardDoc): BoardConfig {
  const g = gridOf(d.kind, d.go);
  const { cw, ch, width, height } = layout(d.kind, g);
  const a = axis(d.kind, g);
  let now = d.cells;
  const moves = d.moves.map((m) => {
    const t = moveText(d.kind, now, m, g);
    now = afterMoves(now, [m], d.kind, g);
    return { ...m, text: t };
  });
  const used = [...new Set([...d.cells, ...d.moves.map((m) => m.as ?? '')].filter(Boolean))];
  const first = d.moves[0];
  const piece = first ? (first.as ?? d.cells[first.from] ?? '') : '';
  const all = Array.from({ length: g.w * g.h }, (_, i) => i);
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    win: d.win.trim(),
    wrong: d.wrong.trim(),
    accent: '#e0a93a',
    go: d.kind === 'go',
    w: g.w,
    h: g.h,
    board: pictureSvg({ width, height, items: boardShapes(d) }),
    art: Object.fromEntries(
      used.map((p) => [
        p,
        {
          name: fullName(d.kind, p),
          svg: pictureSvg({
            width: cw,
            height: ch,
            items: [{ type: 'group', x: cw / 2, y: ch / 2, items: pieceShapes(d.kind, p, d.flip) }],
          }),
        },
      ]),
    ),
    cells: d.cells,
    order: d.flip ? all.reverse() : all,
    names: Array.from({ length: g.w * g.h }, (_, i) => {
      const x = i % g.w;
      const y = Math.floor(i / g.w);
      return `${(a.bottom[x] ?? a.top[x])!}${a.left[y] ?? a.right[y] ?? `之 ${y + 1}`}`;
    }),
    moves,
    side: piece ? SIDES[d.kind][sideOf(d.kind, piece)] : SIDES[d.kind][0],
    hand: [
      ...new Set(d.moves.flatMap((m, i) => (i % 2 === 0 && m.from < 0 && m.as ? [m.as] : []))),
    ],
    tries: d.tries,
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<BoardDoc, 'look' | 'kind' | 'go'>) =>
  (s: string): string => {
    const g = gridOf(d.kind, d.go);
    const { cw, ch, width, height } = layout(d.kind, g);
    return [
      playerCss(s, { bg: LOOK[d.look].bg, fg: LOOK[d.look].ink, max: 680 }),
      `${s} .bg-board{position:relative;aspect-ratio:${width}/${height};max-height:78vh;margin:0 auto;user-select:none}`,
      `${s} .bg-base{position:absolute;inset:0;overflow:hidden;border-radius:4px}${s} .bg-base svg,${s} .bg-cell svg,${s} .bg-hand svg{display:block;width:100%;height:100%;pointer-events:none}`,
      `${s} .bg-grid{position:absolute;inset:0;display:grid;grid-auto-rows:1fr}`,
      `${s} .bg-cell{min-width:0;min-height:0;padding:0;border:0;background:none;touch-action:manipulation}`,
      `${s} .bg-last{background:#ffd23d59}${s} .bg-pick{background:#4fa3ff80}${s} .bg-cell:hover{background-color:#ffffff30}`,
      `${s} .bg-hand{width:${cw}px;height:${ch}px;padding:4px;border:2px solid transparent;border-radius:10px;background:#ffffff1f}${s} .bg-hand[aria-pressed=true]{border-color:var(--pz-accent)}`,
      `${s} .bg-left{margin:0;text-align:center;font-size:14px;opacity:.75}${s} .bg-left:empty{display:none}`,
      `${s} .bg-no{animation:bg-no .32s}@keyframes bg-no{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}`,
    ].join('\n');
  };
export const buildHtml = (d: BoardDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'bg',
    title: d.title,
    css: playCss(d),
    mount: mountBoard,
    config: playConfig(d),
    libs,
  });
export const htmlFileName = (d: BoardDoc): string => interactiveFileName(S.name, d.title);
