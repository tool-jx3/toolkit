/** 給玩家的網頁：設定、樣式與打包。 */
import { readableTextColor } from '@/core/color';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { gemEngine } from './engine';
import { growKit } from './grow';
import { type GardenDoc, playKinds, sceneOf } from './model';
import { type GardenConfig, mountGarden } from './player';
import { sceneryKit } from './scenery';
import { crystalKit } from './solids';
import { FEED_COLOR, FEEDS, SEED_COLOR } from './species';
import { FEED_LABEL, S, SEED_HINT, SEED_LABEL } from './strings';

export const titleOf = (d: GardenDoc): string => d.play.title.trim() || S.name;
export function playConfig(d: GardenDoc): GardenConfig {
  const title = titleOf(d);
  return {
    title,
    intro: d.play.intro.trim(),
    accent: d.cardColor,
    ink: readableTextColor(d.cardColor),
    days: d.play.days,
    hints: d.play.hints,
    goal: d.play.goal,
    goalText: d.play.goalText.trim(),
    save: `trpg-mineral-garden:${title}`,
    seeds: d.play.seeds.map((id) => ({
      id,
      name: SEED_LABEL[id],
      hint: SEED_HINT[id],
      color: SEED_COLOR[id],
    })),
    feeds: FEEDS.map((id) => ({ id, name: FEED_LABEL[id], color: FEED_COLOR[id] })),
    kinds: playKinds(d).map((k) => ({
      id: k.id,
      seed: k.seed,
      need: k.need,
      rarity: k.rarity,
      ...(k.own ? { own: true } : null),
      cm: k.cm,
      name: k.gem.name,
      sub: k.gem.sub,
      no: k.gem.no,
      facts: k.gem.facts,
      text: k.gem.text,
      look: k.gem.look,
    })),
    scene: sceneOf(d),
    labels: { ...S.player },
  };
}
export const playCss = (s: string): string =>
  [
    `${s}{--mg:#7a4fc0;box-sizing:border-box;width:100%;max-width:860px;margin:0 auto;overflow:hidden;border-radius:18px;background:#fbf8f1;color:#2b2630;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.65}`,
    `${s} *{box-sizing:border-box}${s} [hidden]{display:none!important}`,
    `${s} button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}`,
    `${s} :focus-visible{outline:3px solid var(--mg);outline-offset:2px}${s} h2:focus-visible{outline:none}`,
    `${s} .mg-stage{position:relative}`,
    `${s} .mg-canvas{display:block;width:100%;height:min(58vh,560px);min-height:260px;touch-action:none;cursor:grab;background:#1a1726}${s} .mg-canvas:active{cursor:grabbing}`,
    `${s} .mg-top{position:absolute;inset:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;pointer-events:none}${s} .mg-top>button{pointer-events:auto}`,
    `${s} .mg-title{margin:0;padding:4px 12px;border-radius:9px;background:rgba(251,248,241,.9);font-size:18px;line-height:1.4;overflow-wrap:anywhere;flex:0 1 auto}`,
    `${s} .mg-chip{min-height:40px;margin:0;padding:4px 14px;border:1px solid rgba(43,38,48,.25);border-radius:20px;background:rgba(251,248,241,.94)}${s} .mg-chip[aria-pressed=true]{border-color:#4b2bd0;background:#4b2bd0;color:#fff}${s} .mg-book{margin-left:auto}`,
    `${s} .mg-flash{position:absolute;inset:auto 0 12px;margin:0;text-align:center;pointer-events:none}`,
    `${s} .mg-flash:not(:empty){width:fit-content;max-width:90%;margin:0 auto;padding:3px 16px;border-radius:16px;background:rgba(30,24,44,.82);color:#fff}`,
    `${s} .mg-panel,${s} .mg-shelf{padding:16px 18px 20px}`,
    `${s} .mg-head{margin:0 0 10px;font-size:18px;line-height:1.4}`,
    `${s} .mg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,1fr));gap:8px}${s} .mg-feeds{grid-template-columns:repeat(auto-fill,minmax(124px,1fr))}`,
    `${s} .mg-pick{display:flex;min-height:48px;align-items:center;gap:10px;padding:8px 12px;border:1px solid #cfc6b4;border-radius:11px;background:#fff;text-align:left}${s} .mg-pick:hover{border-color:var(--mg)}`,
    `${s} .mg-word{display:flex;min-width:0;flex-direction:column;line-height:1.4}${s} small{color:#6a6170;font-size:13px}`,
    `${s} .mg-dot{flex:none;width:20px;height:20px;border:1px solid rgba(43,38,48,.35);border-radius:50% 50% 50% 4px;transform:rotate(45deg)}`,
    `${s} .mg-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px;margin-top:14px}${s} .mg-left{justify-content:flex-start;margin-top:4px}${s} .mg-between{justify-content:space-between;margin:0 0 6px}${s} .mg-between .mg-head{margin:0}`,
    `${s} .mg-track{display:flex;gap:7px}${s} .mg-track .mg-dot{width:16px;height:16px}`,
    `${s} .mg-link{min-height:40px;padding:4px 8px;border:0;background:none;color:#5a5164;text-decoration:underline;text-underline-offset:3px}`,
    `${s} .mg-go,${s} .mg-btn{min-height:46px;padding:6px 24px;border:1px solid var(--mg);border-radius:11px;background:#fff}${s} .mg-go{background:var(--mg);color:var(--mg-ink,#fff);font-weight:700}`,
    `${s} .mg-cover{display:flex;flex-direction:column;align-items:center;gap:12px;padding:8px 0;text-align:center}${s} .mg-big{margin:0;font-size:28px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .mg-text{margin:0;white-space:pre-line;overflow-wrap:anywhere}${s} .mg-sub{margin:0;color:#6a6170;font-size:14px}`,
    `${s} .mg-card,${s} .mg-detail{display:flex;flex-direction:column;gap:6px}${s} .mg-name{margin:0;font-size:24px;line-height:1.35}${s} .mg-stars{color:#a8740c;letter-spacing:2px}`,
    `${s} .mg-facts{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;margin:4px 0}${s} dt{color:#6a6170}${s} dd{margin:0;overflow-wrap:anywhere}${s} .mg-wide{grid-column:1/-1}`,
    `${s} .mg-goal{margin:0 0 6px;padding:12px 16px;border:2px solid var(--mg);border-radius:12px;background:#fff;font-weight:700;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .mg-detail{padding:4px 0 12px}${s} .mg-detail:empty{display:none}`,
    `${s} .mg-cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}`,
    `${s} .mg-cell{display:flex;min-width:0;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border:1px solid #d8d0c0;border-radius:11px;background:#fff;font-size:14px;line-height:1.4}${s} .mg-cell[data-on]{border-color:var(--mg);box-shadow:0 0 0 1px var(--mg)}`,
    `${s} .mg-cell img{width:88px;height:88px;border-radius:8px;background:#2a2740}${s} .mg-none{background:#efe9dd;color:#6a6170}${s} .mg-none i{display:grid;width:88px;height:88px;place-items:center;font-size:30px;font-style:normal}`,
    `@media (max-width:480px){${s} .mg-grid{grid-template-columns:1fr 1fr}${s} .mg-canvas{height:44vh}}`,
  ].join('\n');

export const playLibs = {
  crystal: crystalKit,
  scenery: sceneryKit,
  engine: gemEngine,
  grow: growKit,
};
/** 試玩：直接掛上去 */
export const mountHere = (root: HTMLElement, config: GardenConfig) =>
  mountGarden(root, config, playLibs);
export function buildHtml(d: GardenDoc): InteractiveHtml {
  const config = playConfig(d);
  return mountedHtml({
    name: S.name,
    prefix: 'mg',
    title: config.title,
    page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:12px;background:#d9d2e4}',
    css: playCss,
    mount: mountGarden,
    config,
    libs: playLibs,
  });
}
export const htmlFileName = (d: GardenDoc): string => interactiveFileName(S.name, titleOf(d));
