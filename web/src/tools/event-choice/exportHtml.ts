import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { drawPicture } from '@/core/vector';
import { BAD, type Images, OK, SKIN, scenery } from './art';
import { type EventConfig, mountEvent } from './engine';
import { BACK, type EventDoc, nextOf } from './model';
import { bonusOf, checkOdds, parsePeople, rollCheck } from './rules';
import { hintText, S } from './strings';

export const libs = { kit: playerKit, roll: rollCheck };

function pictures(d: EventDoc, images: Images): string[] {
  const c = document.createElement('canvas');
  c.width = 560;
  c.height = 700;
  const g = c.getContext('2d');
  return d.scenes.map((s) => {
    if (!g) return '';
    drawPicture(g, {
      width: 560,
      height: 700,
      background: SKIN[d.look].bg,
      items: scenery(d, s, images, 10, 10, 540, 680),
    });
    return c.toDataURL('image/jpeg', 0.86);
  });
}
export function playConfig(d: EventDoc, images: Images): EventConfig {
  const people = parsePeople(d.people);
  const pics = pictures(d, images);
  const to = (v: string) => {
    const at = nextOf(d, v);
    return at === BACK ? -2 : at ? d.scenes.findIndex((s) => s.id === at) : -1;
  };
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    accent: SKIN[d.look].main,
    people: people.map((p) => p.name),
    scenes: d.scenes.map((s, i) => ({
      name: s.name.trim(),
      text: s.text.trim(),
      image: pics[i]!,
      choices: s.choices.map((c) => {
        const skill = c.skill.trim();
        return {
          text: c.text.trim(),
          skill,
          check: c.check,
          who: (skill && people.length ? people : [undefined]).map((p) => {
            const bonus = bonusOf(p, skill);
            return { bonus, hint: hintText(checkOdds(c.check, bonus), d.hint) };
          }),
          ok: { text: c.okText.trim(), to: to(c.okTo) },
          bad: { text: c.badText.trim(), to: to(c.badTo) },
        };
      }),
    })),
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<EventDoc, 'look'>) =>
  (s: string): string => {
    const P = SKIN[d.look];
    const dark = d.look === 'ember';
    return [
      playerCss(s, { max: 980, bg: P.bg, fg: P.ink }),
      `${s}{font-family:${P.font}}`,
      dark ? '' : `${s} .pz-go{color:#fff}`,
      `${s} .ev-scene{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:22px;align-items:start}`,
      `${s} .ev-pic{display:block;width:100%;height:auto}`,
      `${s} .ev-side{display:flex;min-width:0;flex-direction:column;gap:12px}`,
      `${s} .ev-name{margin:0;color:${P.soft};font-size:18px}${s} .ev-text{margin:0;font-size:18px;line-height:1.8;white-space:pre-line;overflow-wrap:anywhere}`,
      `${s} .ev-list{display:flex;flex-direction:column;gap:10px}`,
      `${s} .ev-choice{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 14px;min-height:52px;padding:8px 16px;border:1px solid ${P.edge};border-left:7px solid ${P.main};border-radius:6px;background:${P.panel};text-align:left}`,
      `${s} .ev-choice:hover{outline:2px solid ${P.main}}${s} .ev-choice span{flex:1 1 12em;font-weight:700;overflow-wrap:anywhere}${s} .ev-choice small{color:${P.soft};font-size:15px}`,
      `${s} .ev-chosen{margin:0;padding:8px 14px;border-left:7px solid ${P.main};background:${P.panel};font-weight:700;overflow-wrap:anywhere}${s} .ev-ask{margin:0}`,
      `${s} .ev-rolls{display:flex;flex-wrap:wrap;gap:10px}`,
      `${s} .ev-coin{width:52px;height:52px;border:5px solid #2b2e34;border-radius:50%;background:#565b65;animation:ev-flip .7s backwards}${s} .ev-coin[data-up]{border-color:#8a5a12;background:radial-gradient(circle at 35% 30%,#fff0b8,#e9b43c 60%,#b57d1e)}`,
      `${s} .ev-die{display:flex;min-width:52px;height:52px;align-items:center;justify-content:center;border:3px solid ${P.ink};border-radius:9px;background:${P.panel};font-size:24px;font-weight:900;animation:ev-die .5s backwards}`,
      '@keyframes ev-flip{0%{transform:rotateX(0) translateY(0)}50%{transform:translateY(-40px) rotateX(900deg)}100%{transform:translateY(0) rotateX(1440deg)}}@keyframes ev-die{0%{transform:translateY(-60px) rotate(-200deg);opacity:0}}',
      `${s} .ev-status{display:flex;min-height:3em;flex-direction:column;gap:10px}${s} .ev-sum{margin:0;color:${P.soft}}${s} .ev-sum b{padding:2px 14px;border-radius:5px;background:${BAD};color:#fff}${s} .ev-sum b[data-ok="1"]{background:${OK}}`,
      `@media (max-width:680px){${s}{padding:12px}${s} .ev-scene{grid-template-columns:minmax(0,1fr)}${s} .ev-pic{height:220px;object-fit:cover}}`,
    ].join('\n');
  };
export const buildHtml = (d: EventDoc, images: Images): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'ev',
    title: d.title,
    css: playCss(d),
    mount: mountEvent,
    config: playConfig(d, images),
    libs,
  });
export const htmlFileName = (d: EventDoc): string => interactiveFileName(S.name, d.title);
