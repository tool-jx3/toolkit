import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { pictureSvg } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { bottleShapes, LOOK, nameOf } from './art';
import { mountPotion, type PotionConfig } from './engine';
import type { PotionDoc, Theme } from './model';
import { compare, makePotion, type Potion } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, check: compare };
export const potionOf = (d: Pick<PotionDoc, 'kinds' | 'slots' | 'repeat' | 'seed'>): Potion =>
  makePotion(d);
export const playConfig = (d: PotionDoc, p: Potion): PotionConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: '#e0a93a',
  items: Array.from({ length: p.kinds }, (_, i) => ({
    name: nameOf(d, i),
    art: pictureSvg({ width: 120, height: 150, items: bottleShapes(d.theme, i) }),
  })),
  slots: p.slots,
  repeat: d.repeat,
  tries: d.tries,
  mixed: p.recipe.map((v, i) => v + 37 * (i + 3)),
  notes: d.notes ? p.trials : [],
  labels: { ...S.player },
});
export const playCss =
  (theme: Theme) =>
  (s: string): string =>
    [
      playerCss(s, { bg: LOOK[theme].bg, max: 780 }),
      `${s} svg{display:block;width:100%;height:auto;pointer-events:none}`,
      `${s} .pp-pot{display:flex;justify-content:center;gap:10px;margin:0 0 14px;padding:14px;border-radius:14px;background:#0004}`,
      `${s} .pp-slot{display:flex;flex:0 1 92px;min-width:0;aspect-ratio:4/5;align-items:center;justify-content:center;padding:4px;border:2px dashed #ffffff59;border-radius:10px;font-size:22px;color:#ffffffb8}`,
      `${s} .pp-stir{animation:pp-stir .45s}@keyframes pp-stir{25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}`,
      `${s} .pp-shelf{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:10px;margin:12px 0 18px}`,
      `${s} .pp-item{display:flex;min-width:0;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border:1px solid #ffffff3d;border-radius:10px;background:#ffffff12;font-size:14px;overflow-wrap:anywhere}`,
      `${s} .pp-item:hover:not(:disabled){border-color:var(--pz-accent)}${s} .pp-art{width:52px}`,
      `${s} .pp-log{margin-top:12px;padding:12px 16px;border-radius:12px;background:${LOOK[theme].paper};color:${LOOK[theme].ink}}`,
      `${s} .pp-log h2{margin:0 0 6px;font-size:17px}${s} .pp-list{margin:0;padding:0;list-style:none}`,
      `${s} .pp-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:6px 0;border-top:1px solid #0002}`,
      `${s} .pp-set{display:flex;gap:6px}${s} .pp-small{width:38px}${s} .pp-say{display:flex;flex-wrap:wrap;gap:4px 12px}`,
      `${s} .pp-hit{color:#22633a}${s} .pp-near{color:#84500f}`,
    ].join('\n');
export const buildHtml = (d: PotionDoc): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'pp',
    title: d.title,
    css: playCss(d.theme),
    mount: mountPotion,
    config: playConfig(d, potionOf(d)),
    libs,
  });
export const htmlFileName = (d: PotionDoc): string => interactiveFileName(S.name, d.title);
