import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { mountPhone, type PhoneConfig } from './engine';
import { digitsOf, menuOf, type PhoneDoc } from './model';
import { S } from './strings';

const linesOf = (t: string) =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
export const playConfig = (d: PhoneDoc): PhoneConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  phone: d.phone,
  speak: d.speak,
  wrong: d.wrong.trim(),
  lines: d.lines
    .filter((l) => digitsOf(l.number))
    .map((l) => ({
      number: digitsOf(l.number),
      kind: l.kind,
      text: linesOf(l.text),
      menu: menuOf(l.menu),
    })),
  labels: { ...S.player },
});
export const playCss = (s: string): string =>
  [
    playerCss(s, { max: 520 }),
    `${s} .ph-center{margin:0 auto 10px;text-align:center}`,
    `${s} .ph-body{display:flex;flex-direction:column;align-items:center;gap:14px;max-width:380px;margin:0 auto;padding:20px;border-radius:26px;background:linear-gradient(#2c2f35,#17181c);box-shadow:inset 0 2px 0 #ffffff22,0 12px 30px #0007}`,
    `${s}.ph-rotary .ph-body{background:linear-gradient(#25262a,#0d0d10)}${s}.ph-booth .ph-body{border-radius:12px;background:linear-gradient(#5b7f63,#33503b)}`,
    `${s} .ph-screen{display:block;width:100%;min-height:44px;padding:6px 14px;border-radius:8px;background:#0a120c;color:#a5f0b5;font:700 22px/32px ui-monospace,Consolas,monospace;text-align:right;letter-spacing:.08em;overflow-wrap:anywhere}`,
    `${s}.ph-rotary .ph-screen{background:#e9e2cc;color:#2a2721}`,
    `${s} .ph-pad{display:grid;width:100%;grid-template-columns:repeat(3,1fr);gap:10px}`,
    `${s} .ph-key{min-height:58px;border:0;border-radius:12px;background:#e8e4d8;color:#1d1e21;font-size:24px;font-weight:700;box-shadow:0 4px 0 #9d9887}`,
    `${s}.ph-booth .ph-key{border-radius:50%;aspect-ratio:1;min-height:0;width:min(100%,76px);justify-self:center;background:linear-gradient(#eceff1,#aab2b7);box-shadow:0 3px 0 #59646a}`,
    `${s} .ph-key:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 #9d9887}`,
    `${s} .ph-dial{position:relative;width:min(100%,320px);aspect-ratio:1}`,
    `${s} .ph-plate,${s} .ph-wheel{position:absolute;inset:0;border-radius:50%}`,
    `${s} .ph-plate{background:#efe8d3}`,
    `${s} .ph-num{position:absolute;transform:translate(-50%,-50%);color:#1c1b18;font-size:26px;font-weight:700}`,
    `${s} .ph-wheel{background:transparent;box-shadow:inset 0 0 0 5px #b9bdc2}`,
    `${s} .ph-hole{position:absolute;width:17%;aspect-ratio:1;transform:translate(-50%,-50%);padding:0;border:4px solid #b9bdc2;border-radius:50%;background:transparent}`,
    `${s} .ph-hole:hover:not(:disabled){background:#e0a93a55}`,
    `${s} .ph-hub{position:absolute;inset:29%;border-radius:50%;background:radial-gradient(circle at 40% 35%,#eceef0,#8f959b);pointer-events:none}`,
    `${s} .ph-stop{position:absolute;right:2%;top:58%;width:22%;height:9px;transform:rotate(18deg);border-radius:5px;background:linear-gradient(#f4f5f6,#7f868c);pointer-events:none}`,
    `${s} .ph-hook{width:100%}${s}[data-up="1"] .ph-hook{border-color:#c8433a;background:#c8433a;color:#fff}`,
    `${s} .ph-said{display:flex;min-height:3.4em;flex-direction:column;gap:8px;margin:4px auto 10px;max-width:34em}`,
    `${s} .ph-said p{margin:0;padding:7px 14px;border-radius:4px 14px 14px 14px;background:#3a3e46;overflow-wrap:anywhere;animation:ph-in .3s}`,
    `${s} .ph-sound{display:flex;align-items:center;gap:6px;width:max-content;margin:0 auto;font-size:14px;cursor:pointer}`,
    `${s} .ph-past{margin-top:12px;font-size:14px}${s} .ph-past summary{cursor:pointer}${s} .ph-log{margin:6px 0 0;padding-left:26px;font-family:ui-monospace,Consolas,monospace}`,
    `@keyframes ph-in{from{opacity:0;transform:translateY(6px)}}`,
  ].join('\n');
export const buildHtml = (d: PhoneDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'ph',
    title: d.title,
    css: playCss,
    mount: mountPhone,
    config: playConfig(d),
  });
export const htmlFileName = (d: PhoneDoc): string => interactiveFileName(S.name, d.title);
