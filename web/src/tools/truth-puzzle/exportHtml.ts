import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openSealed, sealText } from '@/core/interactive/seal';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { faceShapes, LOOK } from './art';
import { mountTruth, type TruthConfig } from './engine';
import type { Look, TruthDoc } from './model';
import { answerCode, makeTruth, type Truth } from './rules';
import { claimText, nameAt, ruleText, S } from './strings';

export const libs = { kit: playerKit, open: openSealed };
export const truthOf = (d: TruthDoc): Truth => makeTruth({ ...d, people: d.names.length });
export function playConfig(d: TruthDoc, t: Truth): TruthConfig {
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    lose: d.lose.trim(),
    opening: openingSvg(d.opening),
    accent: d.look === 'dark' ? LOOK.dark.accent : '#e0a93a',
    culprit: t.mode === 'culprit',
    rule: ruleText(t, t.claims.length),
    people: t.claims.map((c, i) => {
      const name = nameAt(d.names, i);
      return {
        name,
        says: claimText(c, i, d.names, t.mode),
        art: pictureSvg({
          width: 124,
          height: 124,
          items: [{ type: 'group', x: 62, y: 62, items: faceShapes(name, i, d.look) }],
        }),
      };
    }),
    tries: d.tries,
    sealed: null,
    plain: { code: answerCode(t), text: d.win.trim() },
    labels: { ...S.player },
  };
}
export const playCss =
  (look: Look) =>
  (s: string): string => {
    const c = LOOK[look];
    return [
      playerCss(s, { bg: look === 'tavern' ? '#3a2616' : '#24272d', max: 820 }),
      `${s} .tp-rule{margin:0 0 14px;text-align:center;font-weight:700;color:var(--pz-accent)}`,
      `${s} .tp-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px}`,
      `${s} .tp-card{display:flex;min-width:0;align-items:center;gap:14px;padding:12px;border:3px solid transparent;border-radius:12px;background:${c.card};color:${c.ink};text-align:left}`,
      `${s} .tp-face{flex:none;width:72px}${s} .tp-face svg{display:block;width:100%;height:auto}`,
      `${s} .tp-body{display:flex;min-width:0;flex:1;flex-direction:column;gap:2px;overflow-wrap:anywhere}`,
      `${s} .tp-mark:empty{display:none}${s} .tp-mark{flex:none;padding:2px 9px;border-radius:99px;background:#7a7f8a;color:#fff;font-size:14px}`,
      `${s} .tp-card[data-state="1"]{border-color:var(--pz-accent)}${s} .tp-card[data-state="1"] .tp-mark{background:#2f7a4b}`,
      `${s} .tp-card[data-state="2"]{border-color:#b8443a}${s} .tp-card[data-state="2"] .tp-mark{background:#a5362d}`,
      `${s} .pz-bar{margin-top:8px}`,
    ].join('\n');
  };
export async function buildHtml(d: TruthDoc): Promise<InteractiveHtml> {
  const { plain, ...config } = playConfig(d, truthOf(d));
  return mountedHtml({
    name: S.name,
    prefix: 'tp',
    title: d.title,
    css: playCss(d.look),
    mount: mountTruth,
    config: { ...config, plain: null, sealed: await sealText(plain!.code, plain!.text) },
    libs,
  });
}
export const htmlFileName = (d: TruthDoc): string => interactiveFileName(S.name, d.title);
