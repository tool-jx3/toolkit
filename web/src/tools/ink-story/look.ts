import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { puzzleFrame } from '@/core/interactive/puzzleFrame';
import { alpha, mix } from '@/core/vector/kit';
import { SKIN } from '@/tools/gamebook/exportHtml';
import { playPuzzle } from '@/ui/puzzleRef';
import { mountInk, type PlayConfig } from './engine';
import { type InkDoc, listOf } from './model';
import { S } from './strings';

const FAMILY = {
  serif: '"Noto Serif TC","Songti TC","PMingLiU",serif',
  sans: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  mono: '"Noto Sans Mono CJK TC",Consolas,Menlo,"Noto Sans TC",monospace',
} as const;
export function playConfig(
  d: InkDoc,
  json: string,
  /** 圖的 id → 網址 */
  urls: ReadonlyMap<string, string>,
  more: Partial<PlayConfig> = {},
  /** 謎題檔的 id → HTML */
  puzzles?: ReadonlyMap<string, string>,
): PlayConfig {
  const url = (i: { id: string } | null) => (i && urls.get(i.id)) || '';
  return {
    title: d.title.trim(),
    author: d.author.trim(),
    accent: SKIN[d.look].accent,
    json,
    layout: d.layout,
    show: listOf(d.show),
    speakers: d.speakers
      .filter((s) => s.name.trim())
      .map((s) => ({ name: s.name.trim(), color: s.color, right: s.right, image: url(s.image) })),
    pics: Object.fromEntries(
      d.pics.filter((p) => p.name.trim() && url(p.image)).map((p) => [p.name.trim(), url(p.image)]),
    ),
    puzzles: Object.fromEntries(
      d.puzzles.flatMap((p) => {
        const one = playPuzzle(p.puzzle, puzzles);
        return p.name.trim() && one ? [[p.name.trim(), one]] : [];
      }),
    ),
    back: d.back,
    slow: d.slow,
    cover: d.cover,
    save: '',
    labels: { ...S.player },
    ...more,
  };
}
export const playCss =
  (d: Pick<InkDoc, 'look' | 'size'>) =>
  (s: string): string => {
    const P = SKIN[d.look];
    const light = d.look === 'parchment' || d.look === 'paper';
    const said = light ? 0.12 : 0.2;
    return [
      playerCss(s, { max: 760, bg: P.bg, fg: P.fg }),
      `${s}{border:1px solid ${P.line};font-family:${FAMILY[P.font]};font-size:${d.size}px;line-height:1.95}`,
      `${s} .pz-go{color:${light ? '#fff' : '#17181b'}}`,
      `${s} .is-state{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:2px 20px;margin:-18px -18px 14px;padding:10px 20px;border-bottom:1px solid ${P.line};border-radius:15px 15px 0 0;background:${P.bg};color:${P.soft};font-size:14px}`,
      `${s} .is-var{overflow-wrap:anywhere}${s} .is-var b{margin-left:8px;color:${P.fg};font-weight:600}`,
      `${s} .is-page{outline:0;padding:4px 6px}`,
      `${s} .is-back,${s} .is-img{display:block;width:100%;max-height:440px;margin:0 0 14px;border-radius:8px;object-fit:contain}`,
      `${s} .is-row{margin:0 0 .85em}${s} .is-text{margin:0;white-space:pre-line;overflow-wrap:anywhere}${s} .is-text strong{color:var(--pz-accent)}`,
      `${s} .is-old{opacity:.6}${s} h2.is-title{margin:0 0 1em;padding-bottom:.4em;border-bottom:1px solid ${P.line};font-size:1.35em;line-height:1.5}`,
      `${s} .is-pick{margin:1.2em 0;padding-left:14px;border-left:3px solid var(--pz-accent);color:${P.soft}}`,
      `${s} .is-big{font-size:1.5em;line-height:1.6}${s} .is-small{font-size:.85em;color:${P.soft}}${s} .is-center{text-align:center}`,
      `${s} .is-said{display:flex;align-items:flex-start;gap:12px}${s} .is-face{width:52px;height:52px;flex:none;border-radius:50%;object-fit:cover;object-position:top;border:2px solid var(--who)}`,
      `${s} .is-talk{min-width:0}${s} .is-who{display:block;color:${light ? `color-mix(in srgb,var(--who) 60%,${P.fg})` : 'var(--who)'};font-size:.82em;font-weight:700;line-height:1.5}`,
      /* 聊天 */
      `${s}.is-chat .is-talk{max-width:min(80%,34em)}${s}.is-chat .is-said .is-text{padding:7px 15px;border-radius:4px 16px 16px 16px;background:color-mix(in srgb,var(--who) ${said * 100}%,${mix(P.bg, P.fg, 0.05)});line-height:1.7}`,
      `${s}.is-chat .is-right{flex-direction:row-reverse}${s}.is-chat .is-right .is-who{text-align:right}${s}.is-chat .is-right .is-text{border-radius:16px 4px 16px 16px}${s}.is-chat .is-again{margin-top:-.45em}${s}.is-chat .is-old{opacity:1}`,
      `${s}.is-chat .is-text:not(.is-said .is-text){text-align:center;color:${P.soft};font-size:.92em}${s}.is-chat .is-pick{border:0;padding:0;text-align:center;font-size:.9em}`,
      `${s} .pz-frame{margin:0 0 14px}${s} .is-closed{margin:0;color:${P.soft};font-size:14px}${s} .is-solved{margin:0 0 10px;color:var(--pz-accent);font-weight:700}`,
      `${s} .is-foot{margin-top:22px}${s} .is-choices{display:grid;gap:10px}`,
      `${s} .is-choice{min-height:48px;padding:9px 16px;border:1px solid ${P.line};border-radius:8px;background:${mix(P.bg, P.fg, 0.05)};text-align:left;overflow-wrap:anywhere;transition:border-color .15s,background .15s}${s} .is-choice:hover:not(:disabled){border-color:var(--pz-accent);background:${alpha(P.accent, 0.14)}}${s} .is-choice:disabled{border-style:dashed}`,
      `${s} .is-end{display:flex;flex-direction:column;align-items:center;gap:4px;padding:18px 0 4px;border-top:1px solid ${P.line};text-align:center}${s} .is-end strong{color:var(--pz-accent);font-size:1.5em}${s} .is-end span,${s} .is-trouble{color:${P.soft};font-size:14px}`,
      `${s} .is-tools{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:16px;margin-top:14px}${s} .is-link{min-height:32px;padding:2px 4px;border:0;background:none;color:${P.soft};font-size:14px;text-decoration:underline;text-underline-offset:3px}`,
      `${s} .is-new{animation:is-in .5s ease-out both;animation-delay:calc(var(--i)*.14s)}@keyframes is-in{from{opacity:0;transform:translateY(6px)}}`,
      `${s} .is-shake .is-text{animation:is-shake .5s linear both;animation-delay:calc(var(--i,0)*.14s + .2s)}@keyframes is-shake{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}`,
    ].join('\n');
  };
/** 匯出的 HTML；runtime 是 inkjs 的執行檔（瀏覽器版，會放在 `inkjs`） */
export const buildHtml = (
  d: InkDoc,
  json: string,
  urls: ReadonlyMap<string, string>,
  runtime: string,
  puzzles?: ReadonlyMap<string, string>,
): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'is',
    title: d.title,
    css: playCss(d),
    mount: mountInk,
    config: playConfig(d, json, urls, { save: `ink-story:${d.title.trim() || 'story'}` }, puzzles),
    libs: {
      kit: playerKit,
      frame: puzzleFrame,
      ink: () => (globalThis as unknown as { inkjs: never }).inkjs,
    },
    scripts: [runtime],
  });
export const htmlFileName = (d: InkDoc): string => interactiveFileName('ink', d.title);
