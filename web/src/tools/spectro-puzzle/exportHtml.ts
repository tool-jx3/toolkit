import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { mountSpectro, type SpectroConfig } from './engine';
import { bandOf, type SpectroDoc } from './model';
import { S } from './strings';

/** 頻譜圖最上面的頻率：比圖高一點 */
export const viewMax = (d: Pick<SpectroDoc, 'low' | 'high' | 'scale'>): number =>
  Math.min(16000, Math.ceil((bandOf(d).high * 1.15) / 1000) * 1000);

export const playConfig = (d: SpectroDoc, audio: string): SpectroConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  audio,
  view: d.view,
  maxHz: viewMax(d),
  accent: d.accent,
  labels: { ...S.player, file: `聲音.${audio.startsWith('data:audio/mpeg') ? 'mp3' : 'wav'}` },
});

export const playCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;width:100%;max-width:960px;margin:0 auto;padding:18px;border-radius:14px;background:#1d1f25;color:#eceae5;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
    `${s} [hidden]{display:none!important}`,
    `${s} .sp-title{margin:0 0 4px;font-size:22px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .sp-intro{margin:0 0 12px;color:#b5bac1;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .sp-audio{display:block;width:100%;margin:0 0 12px}`,
    `${s} .sp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 10px}`,
    `${s} .sp-btn{margin:0;padding:6px 14px;border:1px solid #454b55;border-radius:8px;background:#2e333b;color:inherit;font:inherit;font-size:14px;text-decoration:none;cursor:pointer}`,
    `${s} .sp-btn:hover{background:#3a404a}`,
    `${s} .sp-btn:focus-visible,${s} .sp-range:focus-visible{outline:2px solid var(--sp-accent);outline-offset:2px}`,
    `${s} .sp-label{display:flex;align-items:center;gap:8px;font-size:14px;color:#b5bac1}`,
    `${s} .sp-range{width:130px;accent-color:var(--sp-accent)}`,
    `${s} .sp-box{position:relative;overflow:hidden;border-radius:10px;background:#080814}`,
    `${s} .sp-canvas{display:block;width:100%;height:auto;cursor:pointer}`,
    `${s} .sp-head{position:absolute;top:0;bottom:0;width:2px;background:var(--sp-accent);pointer-events:none}`,
    `${s} .sp-scale{position:absolute;inset:0 auto 0 6px;display:flex;flex-direction:column;justify-content:space-between;font-size:11px;color:#fff;opacity:.65;pointer-events:none}`,
    `${s} .sp-note{margin:8px 0 0;font-size:13px;color:#9aa1ab}`,
    `${s} .sp-note:empty{display:none}`,
  ].join('\n');

export const buildHtml = (d: SpectroDoc, audio: string): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'sp',
    title: d.title,
    css: playCss,
    mount: mountSpectro,
    config: playConfig(d, audio),
  });

export const htmlFileName = (d: SpectroDoc): string => interactiveFileName(S.name, d.title);
