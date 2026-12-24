import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { JUG, jugShapes, LOOK } from './art';
import { type JugConfig, mountJugs } from './engine';
import type { JugDoc, Theme } from './model';
import { type Jugs, makeJugs, parseSizes, pour, type Step, solve, startOf } from './rules';
import { goalText, jugName, ruleText, S } from './strings';

export const libs = { kit: playerKit, move: pour };
export interface Puzzle extends Jugs {
  /** 倒不出來（或容器太少）時是 null */
  steps: Step[] | null;
  problem: string | null;
}
export function puzzleOf(d: JugDoc): Puzzle {
  if (d.from === 'auto') return { ...makeJugs(d), problem: null };
  const sizes = parseSizes(d.sizes);
  if (sizes.length < 2) {
    const use = sizes.length ? [...sizes, sizes[0]!] : [2, 1];
    return {
      kind: d.kind,
      sizes: use,
      start: startOf(d.kind, use),
      target: d.target,
      steps: null,
      problem: S.few,
    };
  }
  const j: Jugs = { kind: d.kind, sizes, start: startOf(d.kind, sizes), target: d.target };
  const steps = solve(j);
  return { ...j, steps, problem: steps ? null : S.impossible };
}
export const playConfig = (d: JugDoc, p: Puzzle): JugConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: '#e0a93a',
  goal: goalText(p, d.unit.trim()),
  rule: ruleText(p.kind),
  tap: p.kind === 'tap',
  sizes: p.sizes,
  names: p.sizes.map((_, i) => jugName(i)),
  start: p.start,
  target: p.target,
  unit: d.unit.trim(),
  art: p.sizes.map((s, i) =>
    Array.from({ length: s + 1 }, (_, now) =>
      pictureSvg({
        width: JUG.w,
        height: JUG.h,
        items: jugShapes(d.theme, s, Math.max(...p.sizes), now, jugName(i)),
      }),
    ),
  ),
  limit: d.spare && p.steps ? p.steps.length + d.spare : 0,
  labels: { ...S.player },
});
export const playCss =
  (theme: Theme) =>
  (s: string): string => {
    const L = LOOK[theme];
    return [
      playerCss(s, { bg: '#24272d', max: 780 }),
      `${s} .jp-goal{margin:0;text-align:center;font-size:20px;font-weight:700;color:var(--pz-accent)}${s} .jp-count{margin:2px 0 10px;text-align:center}`,
      `${s} .jp-shelf{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:14px;border-radius:14px;background:${L.card};color:${L.ink}}`,
      `${s} .jp-box{display:flex;flex:0 1 160px;min-width:92px;flex-direction:column;align-items:center;gap:4px}`,
      `${s} .jp-jug{display:block;width:100%;padding:6px;border:3px solid transparent;border-radius:12px;background:none}${s} .jp-jug:hover{background:#0000000f}`,
      `${s} .jp-jug[aria-pressed="true"]{border-color:var(--pz-accent);background:#e0a93a2e}${s} .jp-jug svg{display:block;width:100%;height:auto;pointer-events:none}`,
      `${s} .jp-now{font-weight:700;font-variant-numeric:tabular-nums}`,
      `${s} .jp-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}${s} .jp-tools .pz-btn{padding:4px 12px}`,
    ].join('\n');
  };
export const buildHtml = (d: JugDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'jp',
    title: d.title,
    css: playCss(d.theme),
    mount: mountJugs,
    config: playConfig(d, puzzleOf(d)),
    libs,
  });
export const htmlFileName = (d: JugDoc): string => interactiveFileName(S.name, d.title);
