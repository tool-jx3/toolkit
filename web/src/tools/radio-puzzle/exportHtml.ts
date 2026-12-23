import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { mountRadio, type RadioConfig } from './engine';
import { BANDS, type RadioDoc } from './model';
import { stationLoop } from './sound';
import { BAND_LABEL, S } from './strings';

export const playConfig = (d: RadioDoc): RadioConfig => {
  const b = BANDS[d.band];
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    theme: d.theme,
    start: d.start,
    width: (b.width * d.width) / 100,
    band: { ...b, name: BAND_LABEL[d.band] },
    stations: d.stations.map((s) => ({
      freq: s.freq,
      name: s.name.trim(),
      kind: s.kind,
      caption: s.caption ? s.text.trim() : '',
      speech: s.kind === 'voice' && d.speak ? s.text.trim() : '',
      loop: stationLoop(s),
    })),
    labels: { ...S.player },
  };
};

export const playCss = (s: string): string =>
  [
    `${s}{--rd-case:linear-gradient(100deg,#6b4226,#8a5a35 30%,#6f4527 62%,#8a5b37);--rd-edge:#3b2413;--rd-text:#fbeed6;--rd-plate:#e9d9b4;--rd-ink:#3a2a18;--rd-glow:#ffb347;box-sizing:border-box;width:100%;max-width:760px;margin:0 auto;padding:20px;border:4px solid var(--rd-edge);border-radius:24px;background:var(--rd-case);color:var(--rd-text);font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.6}`,
    `${s}[data-theme="army"]{--rd-case:linear-gradient(#59614a,#454c3a);--rd-edge:#24291d;--rd-text:#eef0e2;--rd-plate:#20241b;--rd-ink:#c9d6a8;--rd-glow:#9be15d}`,
    `${s}[data-theme="black"]{--rd-case:linear-gradient(#33353b,#1f2025);--rd-edge:#0c0d10;--rd-text:#ececec;--rd-plate:#0d1016;--rd-ink:#bcd8f0;--rd-glow:#6cc4ff}`,
    `${s} *{box-sizing:border-box}`,
    `${s} .rd-title{margin:0;font-size:24px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .rd-intro{margin:2px 0 12px;opacity:.85;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .rd-dial{display:block;width:100%;border-radius:10px;background:var(--rd-plate);cursor:ew-resize;touch-action:none;filter:brightness(.72)}`,
    `${s}[data-on="1"] .rd-dial{filter:none;box-shadow:0 0 22px color-mix(in srgb,var(--rd-glow) 45%,transparent)}`,
    `${s} .rd-band{fill:var(--rd-ink);font:700 18px sans-serif;opacity:.75}`,
    `${s} .rd-num{fill:var(--rd-ink);font:600 17px ui-monospace,Consolas,monospace;text-anchor:middle}`,
    `${s} .rd-tick{stroke:var(--rd-ink);stroke-width:1.6;opacity:.65}${s} .rd-big{stroke-width:3;opacity:1}`,
    `${s} .rd-needle{stroke:#e2352b;stroke-width:4}`,
    `${s} .rd-screen{position:relative;min-height:150px;margin:14px 0;padding:14px 18px;border:2px solid #0008;border-radius:10px;background:#0b0e0c;color:var(--rd-glow);opacity:.55}`,
    `${s}[data-on="1"] .rd-screen{opacity:1;text-shadow:0 0 8px color-mix(in srgb,var(--rd-glow) 60%,transparent)}`,
    `${s} .rd-freq{font:700 26px/1.3 ui-monospace,Consolas,monospace}`,
    `${s} .rd-bars{display:inline-flex;align-items:flex-end;gap:3px;height:22px;margin-left:14px;vertical-align:middle}`,
    `${s} .rd-bars i{width:6px;height:calc(6px + var(--n,0)*4px);background:currentColor;opacity:.22}${s} .rd-bars i[data-on="1"]{opacity:1}`,
    ...[0, 1, 2, 3, 4].map((n) => `${s} .rd-bars i:nth-child(${n + 1}){--n:${n}}`),
    `${s} .rd-name{float:right;max-width:50%;font-size:17px;line-height:34px;overflow:hidden;white-space:nowrap}`,
    `${s} .rd-line{clear:both;margin:8px 0 0;font-size:19px;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .rd-sr{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}`,
    `${s} .rd-controls{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px}`,
    `${s} .rd-col{display:flex;flex-direction:column;gap:10px;min-width:180px}`,
    `${s} .rd-vol{display:flex;align-items:center;gap:8px;font-size:14px}${s} .rd-volume{flex:1;min-width:110px;accent-color:var(--rd-glow)}`,
    `${s} .rd-btn{min-height:40px;padding:4px 16px;border:1px solid var(--rd-edge);border-radius:9px;background:#0004;color:inherit;font:inherit;cursor:pointer}`,
    `${s} .rd-btn:hover{background:#0007}`,
    `${s} .rd-power{font-weight:700}${s} .rd-power::before{display:inline-block;width:11px;height:11px;margin-right:9px;border-radius:50%;background:#40201b;content:""}${s}[data-on="1"] .rd-power::before{background:var(--rd-glow);box-shadow:0 0 10px var(--rd-glow)}`,
    `${s} .rd-tune{display:flex;align-items:center;gap:14px;margin:0 auto}`,
    `${s} .rd-fine{width:46px;padding:0}`,
    `${s} .rd-knob{position:relative;width:150px;height:150px;border:4px solid #17120d;border-radius:50%;background:repeating-conic-gradient(#2a2723 0 5deg,#413d37 5deg 10deg);cursor:grab;touch-action:none;transform:rotate(var(--turn))}`,
    `${s} .rd-knob:active{cursor:grabbing}`,
    `${s} .rd-knob::before{position:absolute;inset:14px;border-radius:50%;background:#35312b;box-shadow:inset 0 0 0 2px #0006;content:""}`,
    `${s} .rd-knob i{position:absolute;left:50%;top:20px;width:8px;height:30px;margin-left:-4px;border-radius:4px;background:var(--rd-glow)}`,
    `${s} .rd-memos{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px;font-size:14px}${s} .rd-memos:empty{display:none}`,
    `${s} .rd-chip{min-height:34px;padding:2px 12px}`,
    `${s} :focus-visible{outline:3px solid #fff;outline-offset:3px}`,
  ].join('\n');

export const buildHtml = (d: RadioDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'rd',
    title: d.title,
    css: playCss,
    mount: mountRadio,
    config: playConfig(d),
  });
export const htmlFileName = (d: RadioDoc): string => interactiveFileName(S.name, d.title);
