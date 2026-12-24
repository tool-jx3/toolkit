import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { openingCss } from '@/core/interactive/playerCss';
import { pictureSvg } from '@/core/vector';
import { emblem, emblemName } from '@/core/vector/emblems';
import { openingSvg } from '@/core/vector/openings';
import { type BombConfig, mountBomb, type PlayModule } from './engine';
import type { BombDoc, Built } from './model';
import { type ColorId, colorOf, type Module } from './rules';
import { S } from './strings';

const color = (id: ColorId) => ({ color: colorOf(id).hex, name: colorOf(id).name });
const playModule = (m: Module): PlayModule => {
  if (m.kind === 'wires') return { kind: m.kind, wires: m.wires.map(color), cut: m.cut };
  if (m.kind === 'letters') return m;
  if (m.kind === 'switches')
    return { kind: m.kind, lamps: m.lamps.map(color), start: m.start, up: m.up };
  return {
    kind: m.kind,
    order: m.order,
    keys: m.keys.map((k) => ({
      name: emblemName(k.id),
      svg: pictureSvg({
        width: 110,
        height: 110,
        items: [emblem(k.id, 55, 55, 100, { fill: 'currentColor', line: '#e8e2cf', lineWidth: 3 })],
      }),
    })),
  };
};
export const playConfig = (d: BombDoc, b: Built): BombConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  time: d.minutes * 60 + d.seconds,
  strikes: d.strikes,
  serial: b.bomb.serial,
  batteries: b.bomb.batteries,
  modules: b.modules.map(playModule),
  opening: openingSvg(d.opening),
  accent: d.accent,
  labels: { ...S.player },
});

export const playCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;width:100%;max-width:820px;margin:0 auto;padding:18px;border:3px solid #4a4d54;border-radius:18px;background:linear-gradient(#34373d,#24262b);color:#ecebe6;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.6}`,
    `${s} *{box-sizing:border-box}`,
    `${s} button{font:inherit;color:inherit;cursor:pointer}${s} button:disabled{cursor:default}`,
    `${s} :focus-visible{outline:3px solid #ffd166;outline-offset:2px}`,
    openingCss(`${s} .bm-cover`, 290),
    `${s} .bm-cover{display:flex;flex-direction:column;align-items:center;gap:14px;min-height:320px;justify-content:center;padding:20px;text-align:center}`,
    `${s} .bm-title{margin:0;font-size:28px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .bm-text{margin:0;max-width:36em;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .bm-ending{font-size:19px}`,
    `${s} .bm-big{margin:0;padding:6px 26px;border-radius:10px;background:#0a0a0b;color:var(--bm-accent);font:700 54px/1.3 ui-monospace,Consolas,monospace;text-shadow:0 0 16px var(--bm-accent)}`,
    `${s} .bm-won .bm-big{color:#5be38a;text-shadow:0 0 16px #5be38a}`,
    `${s} .bm-btn{align-self:center;min-height:42px;padding:6px 26px;border:1px solid #767b85;border-radius:9px;background:#454951}`,
    `${s} .bm-btn:hover:not(:disabled){background:#555a64}`,
    `${s} .bm-go{border-color:var(--bm-accent);background:var(--bm-accent);color:#16171a;font-weight:700;font-size:18px}`,
    `${s} .bm-go:hover:not(:disabled){background:var(--bm-accent);filter:brightness(1.12)}`,
    `${s} .bm-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:0 0 14px}`,
    `${s} .bm-plate{display:flex;align-items:center;gap:8px;padding:4px 12px;border-radius:6px;background:#d9d3bf;color:#23211c}`,
    `${s} .bm-serial{font:700 22px/1.3 ui-monospace,Consolas,monospace;letter-spacing:.08em}`,
    `${s} .bm-small{font-size:13px;opacity:.85}`,
    `${s} .bm-cells{display:flex;align-items:center;gap:5px}`,
    `${s} .bm-cell{width:12px;height:26px;border-radius:3px;background:linear-gradient(#c9964a 32%,#22242a 32%);box-shadow:inset 0 0 0 1px #0006}`,
    `${s} .bm-time{padding:0 16px;border-radius:8px;background:#0a0a0b;color:var(--bm-accent);font:700 34px/1.4 ui-monospace,Consolas,monospace;text-shadow:0 0 10px var(--bm-accent)}`,
    `${s} .bm-time[data-hurry="1"]{animation:bm-blink 1s steps(2) infinite}`,
    `${s} .bm-miss{letter-spacing:.12em;color:#ffb3a5}`,
    `${s} .bm-sound{display:flex;align-items:center;gap:6px;margin-left:auto;font-size:14px;cursor:pointer}`,
    `${s} .bm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px}`,
    `${s} .bm-card{display:flex;flex-direction:column;gap:12px;min-height:250px;padding:14px;border:2px solid #14151a;border-radius:12px;background:#4b4f57;box-shadow:inset 0 1px 0 #fff2}`,
    `${s} .bm-head{display:flex;justify-content:space-between;align-items:center;font-size:14px}`,
    `${s} .bm-led{width:16px;height:16px;border-radius:50%;background:#3a1512;box-shadow:inset 0 0 0 2px #0008}`,
    `${s} .bm-card[data-done] .bm-led{background:#4be07f;box-shadow:0 0 12px #4be07f}`,
    `${s} .bm-card[data-done]{opacity:.75}`,
    `${s} .bm-wires{display:flex;flex-direction:column;justify-content:space-around;flex:1;padding:6px 0;border-radius:8px;background:#1b1d21}`,
    `${s} .bm-wire{display:flex;width:100%;min-height:32px;align-items:center;padding:0 10px;border:0;background:none}`,
    `${s} .bm-line{flex:1;height:10px;background:linear-gradient(#fff6,transparent 45%,#0006),var(--c)}`,
    `${s} .bm-line:first-child{border-radius:5px 0 0 5px}${s} .bm-line:last-child{border-radius:0 5px 5px 0}`,
    `${s} .bm-wire:hover:not(:disabled) .bm-line{filter:brightness(1.25);height:13px}`,
    `${s} .bm-wire[data-cut] .bm-line:first-child{margin-right:14px;transform:rotate(3deg)}${s} .bm-wire[data-cut] .bm-line:last-child{margin-left:14px;transform:rotate(-4deg)}`,
    `${s} .bm-keys{display:grid;grid-template-columns:repeat(2,minmax(0,92px));justify-content:center;align-content:center;flex:1;gap:12px}`,
    `${s} .bm-key{aspect-ratio:1;padding:14px;border:0;border-radius:10px;background:#e8e2cf;color:#26241f;box-shadow:0 5px 0 #a79f86}`,
    `${s} .bm-key svg{display:block;width:100%;height:100%}`,
    `${s} .bm-key:active:not(:disabled),${s} .bm-key[data-on]{transform:translateY(4px);box-shadow:0 1px 0 #a79f86}`,
    `${s} .bm-key[data-on]{background:#9fd8ae}`,
    `${s} .bm-wheels{display:flex;justify-content:center;align-items:center;flex:1;gap:8px}`,
    `${s} .bm-wheel{display:flex;flex-direction:column;align-items:stretch;gap:4px;width:46px}`,
    `${s} .bm-letter{border-radius:7px;background:#0f1512;color:#8df5a8;font:700 32px/56px ui-monospace,Consolas,monospace;text-align:center}`,
    `${s} .bm-turn{min-height:32px;padding:0;border:0;border-radius:7px;background:#2c2f35;font-size:14px}`,
    `${s} .bm-lamps{display:flex;justify-content:center;gap:16px}`,
    `${s} .bm-lamp{display:grid;place-items:center;width:46px;height:46px;border:3px solid #16171b;border-radius:50%;background:var(--c);box-shadow:0 0 14px var(--c);color:#fff;font-weight:700;-webkit-text-stroke:3px #0009;paint-order:stroke fill}`,
    `${s} .bm-switches{display:flex;justify-content:center;align-items:center;flex:1;gap:10px}`,
    `${s} .bm-switch{display:flex;flex-direction:column;align-items:center;gap:2px;width:44px;padding:6px 0 2px;border:0;border-radius:8px;background:#1b1d21}`,
    `${s} .bm-lever{position:relative;width:18px;height:58px;border-radius:9px;background:#08090b}`,
    `${s} .bm-lever::after{position:absolute;left:-3px;bottom:0;width:24px;height:26px;border-radius:7px;background:linear-gradient(#d6d8dc,#8b8f97);content:"";transition:bottom .1s}`,
    `${s} .bm-switch[data-up="1"] .bm-lever::after{bottom:32px}`,
    `${s} .bm-status{min-height:1.6em;margin:12px 0 0;text-align:center}`,
    `@keyframes bm-blink{50%{opacity:.45}}`,
    `@keyframes bm-shake{25%,75%{transform:translateX(-7px)}50%{transform:translateX(7px)}}`,
    `${s}.bm-shake{animation:bm-shake .3s}`,
    `@media (prefers-reduced-motion:reduce){${s},${s} *{animation:none!important;transition:none!important}}`,
  ].join('\n');

export const buildHtml = (d: BombDoc, b: Built): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'bm',
    title: d.title,
    css: playCss,
    mount: mountBomb,
    config: playConfig(d, b),
  });
export const htmlFileName = (d: BombDoc): string => interactiveFileName(S.name, d.title);
