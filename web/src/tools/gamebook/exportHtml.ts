import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { puzzleFrame } from '@/core/interactive/puzzleFrame';
import { alpha, mix } from '@/core/vector/kit';
import { openingSvg } from '@/core/vector/openings';
import { playPuzzle } from '@/ui/puzzleRef';
import { type BookConfig, mountBook } from './engine';
import { type BookDoc, itemsOf, type Look } from './model';
import { S } from './strings';

export interface Skin {
  bg: string;
  fg: string;
  soft: string;
  line: string;
  accent: string;
  /** 印出來的紙與字 */
  paper: string;
  ink: string;
  mark: string;
  font: 'serif' | 'sans' | 'mono';
}
export const SKIN: Readonly<Record<Look, Skin>> = {
  parchment: {
    bg: '#efe0bd',
    fg: '#38270f',
    soft: '#7a6238',
    line: '#c4a976',
    accent: '#8c3a1f',
    paper: '#f3e6c8',
    ink: '#2e200c',
    mark: '#8c3a1f',
    font: 'serif',
  },
  night: {
    bg: '#121a2b',
    fg: '#e4e9f2',
    soft: '#93a3bf',
    line: '#33425f',
    accent: '#f0b95a',
    paper: '#ffffff',
    ink: '#141a26',
    mark: '#26406e',
    font: 'serif',
  },
  paper: {
    bg: '#fbfaf5',
    fg: '#23221e',
    soft: '#6f6b60',
    line: '#d8d3c4',
    accent: '#2f5d50',
    paper: '#ffffff',
    ink: '#1c1b18',
    mark: '#2f5d50',
    font: 'serif',
  },
  terminal: {
    bg: '#07110b',
    fg: '#a9f5b6',
    soft: '#62a672',
    line: '#1f4a2c',
    accent: '#6df08a',
    paper: '#ffffff',
    ink: '#101512',
    mark: '#1d6b35',
    font: 'mono',
  },
  crimson: {
    bg: '#1a0a0d',
    fg: '#f1e2df',
    soft: '#b98a88',
    line: '#552028',
    accent: '#e0435a',
    paper: '#ffffff',
    ink: '#1d0d10',
    mark: '#a01c32',
    font: 'serif',
  },
};
export function playConfig(
  d: BookDoc,
  pictures: ReadonlyMap<string, string>,
  {
    save = '',
    from = -1,
    puzzles,
  }: { save?: string; from?: number; puzzles?: ReadonlyMap<string, string> } = {},
): BookConfig {
  const at = new Map(d.parts.map((p, i) => [p.id, i]));
  const stat = new Map(d.stats.map((s, i) => [s.id, i]));
  const go = (id: string) => at.get(id) ?? -1;
  const st = (id: string) => stat.get(id) ?? -1;
  return {
    opening: openingSvg(d.opening),
    title: d.title.trim(),
    author: d.author.trim(),
    intro: d.intro.trim(),
    accent: SKIN[d.look].accent,
    stats: d.stats.map((s) => ({
      name: s.name.trim() || '數值',
      start: Math.min(s.start, s.max),
      max: s.max,
      zero: go(s.zero),
    })),
    bag: itemsOf(d.bag),
    parts: d.parts.map((p) => ({
      text: p.text.trim(),
      image: (p.image && pictures.get(p.image.id)) || '',
      puzzle: playPuzzle(p.puzzle, puzzles),
      gain: itemsOf(p.gain),
      lose: itemsOf(p.lose),
      change: d.stats.map((s) => p.change[s.id] ?? 0),
      once: p.once,
      ending: p.ending,
      choices: p.choices.map((c) => ({
        text: c.text.trim(),
        to: go(c.to),
        fail: go(c.fail),
        need: c.need,
        item: c.item.trim(),
        stat: st(c.stat),
        least: c.least,
        roll: c.roll,
        dice: c.dice,
        sides: c.sides,
        bonus: st(c.bonus),
        target: c.target,
        early: c.early,
      })),
    })),
    showLocked: d.showLocked,
    back: d.back,
    save,
    from,
    labels: { ...S.player },
  };
}
const FAMILY = {
  serif: '"Noto Serif TC","Songti TC","PMingLiU",serif',
  sans: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  mono: '"Noto Sans Mono CJK TC",Consolas,Menlo,"Noto Sans TC",monospace',
} as const;
export const playCss =
  (d: Pick<BookDoc, 'look'>) =>
  (s: string): string => {
    const P = SKIN[d.look];
    const light = d.look === 'parchment' || d.look === 'paper';
    return [
      playerCss(s, { max: 720, bg: P.bg, fg: P.fg }),
      `${s}{border:1px solid ${P.line};font-family:${FAMILY[P.font]};font-size:17px;line-height:1.9}`,
      `${s} .pz-go{color:${light ? '#fff' : '#17181b'}}`,
      `${s} .gb-author{margin:0;color:${P.soft}}${s} .gb-found{margin:6px 0 0;color:${P.soft};font-size:14px}`,
      `${s} .gb-page{outline:0;padding:4px 6px}`,
      `${s} .gb-state{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0 0 14px;padding:0 0 10px;border-bottom:1px solid ${P.line};font-size:14px}`,
      `${s} .gb-stat{display:flex;align-items:center;gap:8px}${s} .gb-meter{display:block;width:72px;height:7px;border-radius:9px;background:linear-gradient(90deg,var(--pz-accent) calc(var(--v)*100%),${P.line} 0)}`,
      `${s} .gb-bag{margin:0;overflow-wrap:anywhere}${s} .gb-bag span{margin-right:8px;color:${P.soft}}${s} .gb-stat b,${s} .gb-bag b{font-weight:600}`,
      `${s} .gb-img{display:block;width:100%;max-height:420px;margin:0 0 14px;border-radius:8px;object-fit:contain}`,
      `${s} .gb-text{margin:0 0 .9em;white-space:pre-line;overflow-wrap:anywhere}`,
      `${s} .gb-fx{margin:0 0 14px;padding:6px 14px;border-left:3px solid var(--pz-accent);background:${alpha(P.accent, 0.1)};list-style:none;font-size:15px}`,
      `${s} .gb-foot{margin-top:18px}${s} .gb-choices{display:grid;gap:10px}`,
      `${s} .gb-choice{display:flex;min-height:48px;flex-wrap:wrap;align-items:center;gap:2px 12px;padding:9px 16px;border:1px solid ${P.line};border-radius:8px;background:${mix(P.bg, P.fg, 0.05)};text-align:left;overflow-wrap:anywhere}${s} .gb-choice:hover:not(:disabled){border-color:var(--pz-accent);background:${alpha(P.accent, 0.14)}}`,
      `${s} .gb-choice small{color:${P.soft};font-size:13px}${s} .gb-choice:disabled{border-style:dashed;opacity:.7}`,
      `${s} .gb-roll{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin:0 0 12px;padding:10px 16px;border:1px solid ${P.line};border-radius:8px}${s} .gb-roll[data-result="win"]{border-color:var(--pz-accent)}${s} .gb-roll strong{color:var(--pz-accent);font-size:20px}${s} .gb-roll[data-result="lose"] strong{color:${P.soft}}`,
      `${s} .pz-frame{margin:0 0 14px}${s} .gb-solved{margin:0 0 10px;color:var(--pz-accent);font-weight:700}`,
      `${s} .gb-loose{margin:0 0 10px;color:${P.soft}}`,
      `${s} .gb-end{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 18px;padding:16px 0 4px;border-top:1px solid ${P.line};text-align:center}${s} .gb-end strong{width:100%;color:var(--pz-accent);font-size:26px}${s} .gb-end span{color:${P.soft};font-size:14px}`,
      `${s} .gb-tools{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:16px;margin-top:16px}${s} .gb-link{min-height:32px;padding:2px 4px;border:0;background:none;color:${P.soft};font-size:14px;text-decoration:underline;text-underline-offset:3px}`,
    ].join('\n');
  };
export const buildHtml = (
  d: BookDoc,
  pictures: ReadonlyMap<string, string>,
  puzzles?: ReadonlyMap<string, string>,
): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'gb',
    title: d.title,
    css: playCss(d),
    mount: mountBook,
    config: playConfig(d, pictures, {
      save: `gamebook:${d.parts[0]!.id}:${d.title.trim()}`,
      puzzles,
    }),
    libs: { kit: playerKit, frame: puzzleFrame },
  });
export const htmlFileName = (d: BookDoc): string => interactiveFileName(S.name, d.title);
