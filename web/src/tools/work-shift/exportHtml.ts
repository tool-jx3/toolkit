import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { drawPicture, pictureSvg } from '@/core/vector';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { cell, GRADE_COLOR, type Images } from './art';
import { mountShift, type ShiftConfig } from './engine';
import { type ShiftDoc, specOf } from './model';
import { gradeOf, rateBand, runShift } from './rules';
import { BANDS, GRADES, nameOf, S } from './strings';

export const libs = { kit: playerKit, run: runShift, grade: gradeOf };

const icon = (id: EmblemId): string =>
  pictureSvg({ width: 110, height: 110, items: emblemShapes(id, { fill: 'currentColor' }) })
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
function photo(d: ShiftDoc, images: Images): string {
  const c = document.createElement('canvas');
  c.width = c.height = 620;
  const g = c.getContext('2d');
  if (!g) return '';
  drawPicture(g, {
    width: 620,
    height: 620,
    background: '#1d2427',
    items: cell(d, images, 10, 10, 600, 600, 0, 0),
  });
  return c.toDataURL('image/jpeg', 0.86);
}
export function playConfig(d: ShiftDoc, images: Images): ShiftConfig {
  return {
    title: nameOf(d),
    intro: d.note.trim(),
    accent: d.color,
    image: photo(d, images),
    works: d.works.map((w, i) => ({
      name: w.name,
      color: w.color,
      icon: icon(w.emblem),
      rate: d.showRate ? BANDS[rateBand(w.rate)]! : '',
      spec: specOf(d, i),
    })),
    good: d.good,
    fair: d.fair,
    grades: [...GRADES],
    gradeColors: [...GRADE_COLOR],
    counter: d.counter,
    change: [d.onBad, d.onFair, d.onGood],
    hurt: d.hurtName.trim() || '傷害',
    goal: d.goal,
    breach: d.breach.trim(),
    labels: { ...S.player },
  };
}
export const playCss = (s: string): string =>
  [
    playerCss(s, { max: 980, bg: 'linear-gradient(#262e31,#161b1d)', fg: '#eef0ee' }),
    `${s} .ws-top{display:flex;flex-wrap:wrap;gap:4px 20px;margin-bottom:14px;padding-bottom:10px;border-bottom:3px solid #d3a72c}${s} .ws-name{flex:1 1 auto;font-size:20px;overflow-wrap:anywhere}`,
    `${s} .ws-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start}${s} .ws-pic{display:block;width:100%;height:auto}`,
    `${s} .ws-side{display:flex;min-width:0;flex-direction:column;gap:12px}${s} .ws-ask{margin:0}`,
    `${s} .ws-work{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;min-height:64px;padding:8px 16px;border:1px solid #58656a;border-left:9px solid;border-radius:9px;background:#1d2528;text-align:left}${s} .ws-work:hover{filter:brightness(1.35)}`,
    `${s} .ws-work i{width:38px;height:38px}${s} .ws-work svg{display:block;filter:brightness(1.35)}${s} .ws-work span{flex:1 1 auto;font-size:20px;font-weight:700}${s} .ws-work small{color:#b9c1c2;font-size:15px}`,
    `${s} .ws-doing{margin:0;padding:8px 14px;border-left:9px solid;background:#1d2528;font-size:20px;font-weight:700}`,
    `${s} .ws-grid{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}${s} .ws-grid i{display:flex;aspect-ratio:1;align-items:center;justify-content:center;border:2px solid #4a565a;border-radius:6px;background:#12181a;color:#fff;font-style:normal;font-weight:900}`,
    `${s} .ws-grid i[data-ok]{animation:ws-pop .25s}${s} .ws-grid i[data-ok="1"]{border-color:#ffffffa0}${s} .ws-grid i[data-ok="1"]::after{content:"✓"}${s} .ws-grid i[data-ok="0"]{border-color:#c5483d;background:#5b2320}${s} .ws-grid i[data-ok="0"]::after{content:"✕"}@keyframes ws-pop{0%{transform:scale(1.4)}}`,
    `${s} .ws-meter{min-height:1.65em;margin:0}${s} .ws-status{min-height:7em}${s} .ws-status p{margin:6px 0}${s} .ws-grade{padding:8px 14px;border:3px solid;border-radius:9px;background:#0c1011;font-size:20px;font-weight:700;text-align:center}`,
    `${s} .ws-breach{background:#2a0806;animation:ws-alarm 1s infinite}${s} .ws-alarm{margin:0;color:#ff6a5b;font-size:46px}@keyframes ws-alarm{50%{background:#4b0f0a}}`,
    `@media (max-width:680px){${s}{padding:12px}${s} .ws-main{grid-template-columns:minmax(0,1fr)}${s} .ws-pic{height:200px;object-fit:cover}}`,
  ].join('\n');
export const buildHtml = (d: ShiftDoc, images: Images): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'ws',
    title: nameOf(d),
    css: playCss,
    mount: mountShift,
    config: playConfig(d, images),
    libs,
  });
export const htmlFileName = (d: ShiftDoc): string => interactiveFileName(S.name, d.name || d.code);
