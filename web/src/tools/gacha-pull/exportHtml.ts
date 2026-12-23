import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { drawPicture } from '@/core/vector';
import { CARD_H, CARD_W, cardFace, type Images, SKY } from './art';
import { type GachaConfig, mountGacha } from './engine';
import { type GachaDoc, specOf } from './model';
import { pullOne } from './rules';
import { S } from './strings';

export const libs = { kit: playerKit, pull: pullOne };

function cardImages(d: GachaDoc, images: Images): string[] {
  const c = document.createElement('canvas');
  c.width = CARD_W * 1.5;
  c.height = CARD_H * 1.5;
  const g = c.getContext('2d');
  return d.prizes.map((p) => {
    if (!g) return '';
    drawPicture(
      g,
      { width: CARD_W, height: CARD_H, background: '#101217', items: cardFace(d, p, images) },
      1.5,
    );
    return c.toDataURL('image/jpeg', 0.88);
  });
}
export function playConfig(d: GachaDoc, images: Images): GachaConfig {
  const pics = cardImages(d, images);
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    accent: d.tiers[3]!.color,
    tickets: d.tickets,
    tiers: d.tiers.map((t) => ({ name: t.name, color: t.color })),
    prizes: d.prizes.map((p, i) => ({
      name: p.name.trim() || '—',
      tier: Number(p.tier),
      note: p.note.trim(),
      image: pics[i]!,
    })),
    spec: specOf(d),
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<GachaDoc, 'look'>) =>
  (s: string): string => {
    const [a, b] = SKY[d.look];
    return [
      playerCss(s, { max: 1000, bg: `linear-gradient(${a},${b})`, fg: '#f4f1ea' }),
      `${s} .gp-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}${s} .gp-grid[data-n="1"]{grid-template-columns:minmax(0,280px);justify-content:center}`,
      `${s} .gp-card{position:relative;aspect-ratio:${CARD_W}/${CARD_H};padding:0;border:3px solid #59606d;border-radius:12px;background:repeating-linear-gradient(45deg,#14171d 0 10px,#1c2027 10px 20px);animation:gp-in .5s backwards}`,
      `${s} .gp-card img{display:block;width:100%;height:100%;border-radius:8px;object-fit:cover}`,
      `${s} .gp-card:not([data-open])::after{content:"";position:absolute;inset:32%;border:3px solid #808793;transform:rotate(45deg)}`,
      `${s} .gp-card:not([data-open])[data-tier="2"],${s} .gp-card:not([data-open])[data-tier="3"]{border-color:var(--c);box-shadow:0 0 18px var(--c)}`,
      `${s} .gp-card[data-open]{border-color:var(--c);background:#101217;animation:gp-flip .4s}`,
      `${s} .gp-card[data-open][data-tier="3"]{box-shadow:0 0 30px 6px var(--c)}${s} .gp-card[data-open][data-tier="2"]{box-shadow:0 0 18px 2px var(--c)}`,
      '@keyframes gp-in{from{transform:translateY(120px);opacity:0}}@keyframes gp-flip{0%{transform:scaleX(.05)}70%{transform:scale(1.07)}}',
      `${s} .gp-open{position:relative;overflow:hidden;height:420px;background:#08090c}`,
      `${s} .gp-open b{position:absolute;inset:0;margin:auto;width:60px;height:60px;border-radius:50%;background:radial-gradient(#fff,var(--a) 40%,transparent 70%);animation:gp-glow 1.7s forwards}`,
      `${s} .gp-open i{position:absolute;z-index:1;top:0;bottom:0;left:0;width:50%;background:linear-gradient(90deg,#22252b,#565d68);animation:gp-left 1.7s forwards}${s} .gp-open i+i{left:50%;background:linear-gradient(270deg,#22252b,#565d68);animation-name:gp-right}`,
      '@keyframes gp-left{0%,45%{transform:none}90%,100%{transform:translateX(-100%)}}@keyframes gp-right{0%,45%{transform:none}90%,100%{transform:translateX(100%)}}',
      '@keyframes gp-glow{40%{background:radial-gradient(#fff,var(--a) 40%,transparent 70%);transform:scale(3)}60%{background:radial-gradient(#fff,var(--c) 40%,transparent 70%)}100%{background:radial-gradient(#fff,var(--c) 40%,transparent 70%);transform:scale(26)}}',
      `${s} .gp-count{margin:12px 0;text-align:center}${s} .gp-log{max-width:36em;margin:0 auto}${s} .gp-log ul{margin:8px 0;padding:0;list-style:none}${s} .gp-log li{margin:4px 0;padding:2px 10px;border-left:5px solid}${s} .gp-foot>.pz-btn{display:block;margin:0 auto}`,
      `@media (max-width:620px){${s} .gp-grid{gap:6px}${s} .gp-grid:not([data-n="1"]){grid-template-columns:repeat(4,minmax(0,1fr))}${s} .gp-card{border-width:2px}}`,
    ].join('\n');
  };
export const buildHtml = (d: GachaDoc, images: Images): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'gp',
    title: d.title,
    css: playCss(d),
    mount: mountGacha,
    config: playConfig(d, images),
    libs,
  });
export const htmlFileName = (d: GachaDoc): string => interactiveFileName(S.name, d.title);
