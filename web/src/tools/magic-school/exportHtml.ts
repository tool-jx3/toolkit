import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { drawPicture } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import { inkOf, LETTER_H, LETTER_W, letterPicture, SLOT, studentCode } from './art';
import { mountSchool, type SchoolConfig } from './engine';
import { houseName, type SchoolDoc } from './model';
import { judge } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, judge, code: studentCode };
export function playConfig(d: SchoolDoc): SchoolConfig {
  const c = document.createElement('canvas');
  c.width = LETTER_W;
  c.height = LETTER_H;
  const g = c.getContext('2d');
  const letter = (i: number) => {
    if (!g) return '';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, LETTER_W, LETTER_H);
    drawPicture(g, { ...letterPicture(d, i, null), background: '#cbb98d' });
    return c.toDataURL('image/jpeg', 0.88);
  };
  const { ink, soft } = inkOf(d);
  return {
    title: d.school.trim(),
    motto: d.motto.trim(),
    intro: d.intro.trim(),
    accent: mix(d.accent, '#ffffff', 0.3),
    houses: d.houses.map((h, i) => ({
      name: houseName(d, i),
      color: d.paper === 'night' ? mix(h.color, '#ffffff', 0.5) : h.color,
      letter: letter(i),
    })),
    quiz: d.questions.map((q) => ({
      text: q.text,
      options: q.options.map((o) => ({
        text: o.text || '……',
        main: o.main,
        side: o.side,
        gain: o.gain,
      })),
    })),
    w: LETTER_W,
    h: LETTER_H,
    ink,
    soft,
    slot: SLOT,
    labels: { ...S.player },
  };
}
export const playCss = (s: string): string =>
  [
    playerCss(s, { max: 720, bg: 'linear-gradient(#171c3d,#2f2450)', fg: '#f1ead9' }),
    `${s} .pz-title,${s} .ms-q,${s} .ms-got{font-family:"Noto Serif TC","Songti TC","PMingLiU",serif}`,
    `${s} .ms-motto{margin:-6px 0 0;color:#c9bfa4}`,
    `${s} .ms-name{width:min(100%,320px);min-height:46px;padding:6px 14px;border:1px solid var(--pz-accent);border-radius:9px;background:#0f1330;color:inherit;font:inherit;text-align:center}`,
    `${s} .ms-page{display:flex;min-height:420px;flex-direction:column;gap:12px;align-items:stretch;justify-content:center;animation:ms-in .4s}${s} .ms-page>.pz-btn{align-self:flex-start}`,
    '@keyframes ms-in{from{opacity:0;transform:translateY(12px)}}',
    `${s} .ms-bar{height:6px;border-radius:3px;background:#ffffff26}${s} .ms-bar i{display:block;height:100%;border-radius:3px;background:var(--pz-accent)}`,
    `${s} .ms-nth{margin:0;color:#c9bfa4;font-size:14px}${s} .ms-q{margin:0 0 6px;font-size:22px;line-height:1.5;overflow-wrap:anywhere}`,
    `${s} .ms-list{display:flex;flex-direction:column;gap:10px}`,
    `${s} .ms-opt{min-height:50px;padding:10px 18px;border:1px solid #ffffff40;border-radius:10px;background:#ffffff12;text-align:left;overflow-wrap:anywhere}${s} .ms-opt:hover,${s} .ms-opt[aria-pressed]{border-color:var(--pz-accent);background:#ffffff24}`,
    `${s} .ms-wait{padding:180px 0;text-align:center;animation:ms-blink 1s infinite alternate}@keyframes ms-blink{to{opacity:.35}}`,
    `${s} .ms-got{margin:0 0 12px;font-size:20px;text-align:center}`,
    `${s} .ms-letter{display:block;width:100%;height:auto;margin-bottom:14px;border-radius:4px;box-shadow:0 8px 30px #0008;animation:ms-in .7s}`,
  ].join('\n');
export const buildHtml = (d: SchoolDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'ms',
    title: d.school,
    css: playCss,
    mount: mountSchool,
    config: playConfig(d),
    libs,
  });
export const htmlFileName = (d: SchoolDoc): string => interactiveFileName(S.name, d.school);
