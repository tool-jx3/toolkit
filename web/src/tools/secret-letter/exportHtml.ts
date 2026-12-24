import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openSealed, sealText } from '@/core/interactive/seal';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { envelopeShapes, PAPER } from './art';
import { type LettersConfig, mountLetters } from './engine';
import type { LettersDoc } from './model';
import { tidyCode } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, tidy: tidyCode, open: openSealed };
const CSS_SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif';
/** 有密碼的才放進去 */
const usable = (d: LettersDoc) => d.letters.filter((l) => tidyCode(l.code));
export function playConfig(d: LettersDoc): LettersConfig {
  const list = usable(d);
  const art = (name: string) =>
    pictureSvg({ width: 900, height: 560, items: envelopeShapes(d, name) });
  const pick = d.way === 'pick';
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    opening: openingSvg(d.opening),
    accent: '#d9a441',
    names: pick ? list.map((l) => l.name.trim()) : null,
    art: pick ? list.map((l) => art(l.name)) : [art('')],
    sealed: [],
    plain: list.map((l) => ({ code: tidyCode(l.code), text: l.text })),
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<LettersDoc, 'paper'>) =>
  (s: string): string => {
    const P = PAPER[d.paper];
    return [
      playerCss(s, { bg: P.bg, fg: '#f1eadb', max: 760 }),
      `${s} .sl-desk{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px;margin-top:14px}`,
      `${s} .sl-env{display:block;width:100%;padding:0;border:0;border-radius:8px;background:none;filter:drop-shadow(0 8px 12px #0008);transition:transform .2s}`,
      `${s} .sl-env svg{display:block;width:100%;height:auto;pointer-events:none}${s} button.sl-env:hover{transform:translateY(-4px) rotate(-.6deg)}`,
      `${s} .sl-big{max-width:460px;margin:6px auto 20px}`,
      `${s} .sl-code{min-height:44px;width:12em;max-width:100%;padding:6px 14px;border:2px solid #a08a5c;border-radius:9px;background:#fffaf0;color:#2b2116;font:inherit;font-size:19px;letter-spacing:.12em;text-align:center}`,
      `${s} .sl-no{animation:sl-no .35s}@keyframes sl-no{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`,
      `${s} .sl-open{transition:transform .6s,opacity .6s;transform:translateY(-26px) scale(1.05);opacity:0}`,
      `${s}.sl-reading{display:flex;flex-direction:column;align-items:center;gap:18px}`,
      `${s} .sl-page{width:100%;max-width:560px;min-height:300px;padding:34px 38px;border-radius:3px;background:linear-gradient(${P.page},${P.page});color:${P.ink};box-shadow:0 14px 34px #0009;font-family:${CSS_SERIF};animation:sl-in .5s}`,
      `${s} .sl-to{margin:0 0 14px;font-size:22px;font-weight:700}${s} .sl-text{margin:0;font-size:18px;line-height:2;white-space:pre-line;overflow-wrap:anywhere}`,
      '@keyframes sl-in{from{transform:translateY(30px);opacity:0}}',
    ].join('\n');
  };
export async function buildHtml(d: LettersDoc): Promise<InteractiveHtml> {
  const { plain, ...config } = playConfig(d);
  const sealed = await Promise.all(plain!.map((l) => sealText(l.code, l.text)));
  return mountedHtml({
    name: S.name,
    prefix: 'sl',
    title: d.title,
    css: playCss(d),
    mount: mountLetters,
    config: { ...config, plain: null, sealed },
    libs,
  });
}
export const htmlFileName = (d: LettersDoc): string => interactiveFileName(S.name, d.title);
