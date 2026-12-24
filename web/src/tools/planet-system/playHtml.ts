/** 給玩家的網頁：設定、樣式與打包。 */
import { readableTextColor } from '@/core/color';
import { fontFamilyCss } from '@/core/fonts';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { aboutAll } from './about';
import { skyEngine } from './engine';
import { labelKit } from './labels';
import { assets, type SystemDoc } from './model';
import { orbitKit } from './orbits';
import { pilotKit } from './pilot';
import { mountSky, type SkyConfig } from './player';
import { shaderKit } from './shaders';
import { S, SPEEDS } from './strings';

export const titleOf = (d: SystemDoc): string => d.title.trim() || S.name;
export function playConfig(d: SystemDoc, maps: SkyConfig['maps'] = []): SkyConfig {
  const { sys, list } = aboutAll(d, true);
  return {
    title: titleOf(d),
    intro: d.intro.trim(),
    accent: d.play.accent,
    ink: readableTextColor(d.play.accent),
    system: sys,
    scale: d.scale,
    orbits: d.orbits,
    names: d.names,
    fill: d.fill,
    font: { weight: d.font.weight, family: fontFamilyCss(d.font.family), size: d.nameSize },
    bodies: list.map((a) => ({
      id: a.id,
      name: a.name,
      sub: a.sub,
      note: a.note,
      facts: d.play.facts ? a.facts.slice(1) : [],
      moon: !!a.host,
    })),
    ground: d.play.ground,
    speeds: SPEEDS.map((s) => ({ value: s.value, label: `1 秒 ${s.label}` })),
    maps: maps.filter((m) => sys.bodies.some((b) => b.id === m.id)),
    labels: { ...S.player },
  };
}

/** 自己的地圖：縮到寬 2048 以內，放進網頁裡 */
export async function mapUrls(d: SystemDoc): Promise<SkyConfig['maps']> {
  const out: SkyConfig['maps'] = [];
  for (const b of d.bodies) {
    if (!b.map || b.secret) continue;
    const bmp = await assets.bitmap(b.map.id).catch(() => undefined);
    if (!bmp) continue;
    const k = Math.min(1, 2048 / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height);
    out.push({ id: b.id, url: c.toDataURL('image/jpeg', 0.88) });
  }
  return out;
}

export const playCss = (s: string): string =>
  [
    `${s}{--ps:#2f5fb8;position:relative;box-sizing:border-box;width:100%;height:var(--ps-high,min(100vh,100dvh));min-height:420px;overflow:hidden;background:#04060d;color:#eef2fc;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.65}`,
    `${s} *{box-sizing:border-box}${s} [hidden]{display:none!important}`,
    `${s} button,${s} select{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}`,
    `${s} :focus-visible{outline:3px solid #8fc0ff;outline-offset:2px}${s} .ps-canvas:focus-visible{outline-offset:-3px}`,
    `${s} .ps-canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}${s} .ps-canvas:active{cursor:grabbing}`,
    `${s} .ps-top{position:absolute;inset:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;pointer-events:none}${s} .ps-top>button{pointer-events:auto;flex:none}`,
    `${s} .ps-title{margin:0;min-width:0;font-size:20px;line-height:1.35;overflow-wrap:anywhere;text-shadow:0 1px 6px #000,0 0 2px #000}`,
    `${s} .ps-chip{min-height:42px;margin:0;padding:4px 14px;border:1px solid #4a587c;border-radius:10px;background:#111930}${s} .ps-chip:hover{border-color:#a9c0f0}${s} .ps-chip[aria-pressed=true],${s} .ps-chip[aria-expanded=true]{border-color:#a9c0f0;background:#26355e}`,
    `${s} .ps-chip.ps-go{border-color:var(--ps);background:var(--ps);color:var(--ps-ink,#fff);font-weight:700}`,
    `${s} .ps-list{position:absolute;top:64px;right:14px;display:flex;width:210px;max-width:calc(100% - 28px);max-height:calc(100% - 150px);flex-direction:column;gap:2px;overflow:auto;padding:8px;border:1px solid #33405f;border-radius:12px;background:#0b1122}`,
    `${s} .ps-row{flex:none;min-height:40px;padding:4px 12px;border:0;border-radius:8px;background:none;text-align:left;overflow-wrap:anywhere}${s} .ps-row:hover{background:#1c2747}${s} .ps-row[aria-current=true]{background:#2c3d6e}${s} .ps-moon{padding-left:32px;color:#b8c5e4}`,
    `${s} .ps-info{position:absolute;left:14px;bottom:80px;width:340px;max-width:calc(100% - 28px);max-height:calc(100% - 160px);overflow:auto;padding:14px 18px;border:1px solid #33405f;border-radius:12px;background:rgba(11,17,34,.93)}`,
    `${s} .ps-name{margin:0;font-size:22px;line-height:1.35;overflow-wrap:anywhere}${s} .ps-sub{margin:0;color:#a9b8da;font-size:14px}${s} .ps-text{margin:8px 0 0;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .ps-facts{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:10px 0 0;font-size:14px}${s} dt{color:#a9b8da}${s} dd{margin:0;overflow-wrap:anywhere}`,
    `${s} .ps-bar{position:absolute;inset:auto 0 0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:12px 14px;pointer-events:none}${s} .ps-bar>*{pointer-events:auto}`,
    `${s} .ps-now{min-width:7em;max-width:14em;overflow:hidden;text-align:center;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 6px #000,0 0 2px #000}`,
    `${s} .ps-hour{width:150px;height:42px;accent-color:#8fc0ff}`,
    `${s} .ps-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}`,
    `${s} .ps-cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:rgba(4,6,13,.5);text-align:center}${s} .ps-cover .ps-text{max-width:34em;margin:0;text-shadow:0 1px 8px #000,0 0 2px #000}`,
    `${s} .ps-huge{margin:0;font-size:clamp(30px,6vw,54px);line-height:1.25;overflow-wrap:anywhere;text-shadow:0 2px 16px #000}${s} .ps-big{min-height:50px;padding:6px 40px;font-size:18px}`,
    `@media (max-width:640px){${s} .ps-info{right:14px;bottom:124px;width:auto;max-height:44%}${s} .ps-now{min-width:5em;max-width:9em}${s} .ps-chip{padding:4px 11px}${s} .ps-bar{gap:6px;padding:8px}}`,
  ].join('\n');

export const playLibs = {
  orbits: orbitKit,
  shaders: shaderKit,
  engine: skyEngine,
  labels: labelKit,
  pilot: pilotKit,
};
/** 試玩：直接掛上去 */
export const mountHere = (root: HTMLElement, config: SkyConfig) => mountSky(root, config, playLibs);
export async function buildHtml(d: SystemDoc): Promise<InteractiveHtml> {
  const config = playConfig(d, await mapUrls(d));
  return mountedHtml({
    name: S.name,
    prefix: 'ps',
    title: config.title,
    page: 'html,body{margin:0;height:100%;background:#04060d}',
    css: playCss,
    mount: mountSky,
    config,
    libs: playLibs,
  });
}
export const htmlFileName = (d: SystemDoc): string => interactiveFileName(S.name, titleOf(d));
