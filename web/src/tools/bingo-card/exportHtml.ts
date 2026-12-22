import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { mix } from '@/core/vector/kit';
import { lookOf } from './art';
import { type BingoConfig, mountBingo } from './engine';
import { type BingoDoc, hasFree, itemsOf } from './model';
import { S } from './strings';

/** 內容的指紋：題目改了，玩家手上存的舊卡就不再讀 */
const hash = (t: string): string => {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
export const playConfig = (d: BingoDoc, preview = false): BingoConfig => {
  const items = itemsOf(d);
  return {
    key: `trpg-bingo${preview ? '-preview' : ''}-${hash(`${d.title}${d.size}${hasFree(d)}${items.join('\n')}`)}`,
    title: d.title.trim(),
    subtitle: d.subtitle.trim(),
    items,
    size: d.size,
    free: hasFree(d) ? d.freeText.trim() : null,
    labels: { ...S.player },
  };
};
export const playCss =
  (d: BingoDoc) =>
  (s: string): string => {
    const l = lookOf(d);
    return [
      `${s}{box-sizing:border-box;width:100%;max-width:720px;margin:0 auto;color:${l.ink};font-family:${l.family};line-height:1.35}`,
      `${s} *{box-sizing:border-box}`,
      `${s} .bg-box{padding:clamp(10px,3vw,26px);border-radius:14px;border:2px solid ${l.line};background:${l.back};text-align:center}`,
      `${s} .bg-title{margin:0 0 4px;font-size:clamp(22px,5vw,34px);font-weight:900;color:${d.style === 'horror' ? l.ink : l.accent};overflow-wrap:anywhere}`,
      `${s} .bg-sub{margin:0 0 14px;color:${l.soft};font-size:15px;overflow-wrap:anywhere}`,
      `${s} .bg-grid{display:grid;gap:4px}`,
      `${s} button{font:inherit;color:inherit;cursor:pointer}`,
      `${s} :focus-visible{outline:3px solid ${l.accent};outline-offset:2px}`,
      `${s} .bg-cell{aspect-ratio:1;min-width:0;padding:4px;border:1.5px solid ${l.line};border-radius:8px;background:${l.cell};font-size:${d.size === 5 ? 'clamp(10px,2.4vw,15px)' : 'clamp(12px,3vw,20px)'};overflow-wrap:anywhere;overflow:hidden;position:relative}`,
      `${s} .bg-cell:hover{background:${mix(l.cell, l.accent, 0.1)}}`,
      `${s} .bg-cell[aria-pressed=true]{background:${mix(l.cell, l.accent, 0.24)};border-color:${l.accent};font-weight:700}`,
      `${s} .bg-cell[aria-pressed=true]::after{content:"";position:absolute;inset:9%;border:4px solid ${l.accent};border-radius:50%;opacity:.6;transform:rotate(-14deg)}`,
      `${s} .bg-cell.bg-lit{background:${mix(l.cell, l.accent, 0.45)}}`,
      `${s} .bg-free{cursor:default;color:${l.ink}}`,
      `${s} .bg-say{margin:14px 0 10px;min-height:1.6em;color:${l.soft}}`,
      `${s} .bg-win{color:${d.style === 'horror' ? l.ink : l.accent};font-weight:900;font-size:22px}`,
      `${s} .bg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}`,
      `${s} .bg-btn{min-height:40px;padding:6px 18px;border:1.5px solid ${l.line};border-radius:8px;background:${l.cell}}`,
      `${s} .bg-btn[data-sure]{border-color:${l.accent};font-weight:700}`,
    ].join('\n');
  };
export const buildHtml = (d: BingoDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'bg',
    title: d.title,
    page: `html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:${mix(lookOf(d).back, '#808080', 0.18)}}`,
    css: playCss(d),
    mount: mountBingo,
    config: playConfig(d),
  });
export const htmlFileName = (d: BingoDoc): string => interactiveFileName('賓果卡', d.title);
