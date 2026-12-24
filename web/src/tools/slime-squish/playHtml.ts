/** 給玩家的網頁、OBS 用的網頁：設定、樣式與打包。 */
import { readableTextColor } from '@/core/color';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { slimeEngine } from './engine';
import { faceKit } from './face';
import { jellyKit } from './jelly';
import type { Camera } from './look';
import { assets, type SlimeDoc } from './model';
import { type MoveKind, playKit } from './play';
import { mountSlime, type SlimeConfig } from './player';
import { shaderKit } from './shaders';
import { shapeKit } from './shapes';
import { squishKit } from './sound';
import { MOVE_LABEL, S, TOOL_LABEL } from './strings';

export const titleOf = (d: Pick<SlimeDoc, 'title'>): string => d.title.trim() || S.name;
/** 玩家可以按的動作 */
export const PLAYER_MOVES: readonly MoveKind[] = ['bounce', 'jiggle', 'cheer', 'drop'];
export const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 60);

export function playConfig(d: SlimeDoc, cam: Camera, picture = '', bare = false): SlimeConfig {
  return {
    title: titleOf(d),
    accent: d.play.accent,
    ink: readableTextColor(d.play.accent),
    look: bare ? { ...d.look, backdrop: 'none' } : d.look,
    feel: d.feel,
    move: d.move,
    amount: d.amount,
    react: d.react,
    power: d.power,
    radius: d.radius,
    cam,
    picture,
    tools: d.play.tools.map((id) => ({ id, label: TOOL_LABEL[id] })),
    moves: d.play.moves && !bare ? PLAYER_MOVES.map((id) => ({ id, label: MOVE_LABEL[id] })) : [],
    lines: bare ? [] : linesOf(d.play.lines),
    random: d.play.order === 'random',
    goal: bare ? 0 : d.play.goal,
    goalText: bare || !d.play.goal ? '' : d.play.goalText.trim(),
    sound: d.play.sound && !bare,
    bare,
    labels: { ...S.player },
  };
}
/** 肚子裡的圖：縮到長邊 640 以內，放進網頁裡 */
export async function pictureUrl(d: SlimeDoc): Promise<string> {
  if (d.look.core !== 'picture' || !d.picture) return '';
  const bmp = await assets.bitmap(d.picture.id).catch(() => undefined);
  if (!bmp) return '';
  const k = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.9);
}

export const playCss = (s: string): string =>
  [
    `${s}{--sq:#2f7d4a;position:relative;box-sizing:border-box;width:100%;height:var(--sq-high,min(100vh,100dvh));min-height:320px;overflow:hidden;color:#1c2430;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.6}`,
    `${s} *{box-sizing:border-box}${s} [hidden]{display:none!important}`,
    `${s} .sq-canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}${s} .sq-canvas:active{cursor:grabbing}`,
    `${s} :focus-visible{outline:3px solid var(--sq);outline-offset:2px}${s} .sq-canvas:focus-visible{outline-offset:-4px}`,
    `${s} .sq-title{position:absolute;left:14px;top:12px;max-width:calc(100% - 28px);margin:0;padding:4px 14px;border-radius:10px;background:rgba(255,255,255,.88);font-size:20px;line-height:1.4;overflow-wrap:anywhere;pointer-events:none}`,
    `${s} .sq-count{position:absolute;right:14px;top:12px;margin:0;padding:6px 12px;border-radius:10px;background:rgba(255,255,255,.88);font-size:14px;font-variant-numeric:tabular-nums;pointer-events:none}`,
    `${s} .sq-bubble{position:absolute;max-width:min(300px,64%);margin:0;padding:8px 16px;border-radius:16px;background:#fff;box-shadow:0 4px 18px rgba(20,30,50,.22);transform:translate(-50%,-100%);overflow-wrap:anywhere;pointer-events:none}`,
    `${s} .sq-prize{position:absolute;left:50%;top:18%;width:max-content;max-width:min(460px,86%);margin:0;padding:16px 26px;border:3px solid var(--sq);border-radius:16px;background:#fff;box-shadow:0 8px 34px rgba(20,30,50,.3);transform:translate(-50%,-30%);text-align:center;font-size:19px;font-weight:700;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .sq-bar{position:absolute;inset:auto 0 0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 14px;padding:12px;pointer-events:none}${s} .sq-bar>*{pointer-events:auto}${s} .sq-group{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}`,
    `${s} .sq-chip{min-width:44px;min-height:42px;margin:0;padding:4px 14px;border:1px solid #8a94a6;border-radius:10px;background:#fff;color:#1c2430;font:inherit;cursor:pointer;touch-action:manipulation}${s} .sq-chip:hover{border-color:var(--sq)}${s} .sq-chip[aria-pressed=true]{border-color:var(--sq);background:var(--sq);color:var(--sq-ink,#fff);font-weight:700}`,
    `${s} .sq-text{margin:0;padding:24px}`,
    `@media (max-width:560px){${s} .sq-title{font-size:17px;max-width:62%}${s} .sq-chip{padding:4px 11px}${s} .sq-bar{gap:6px;padding:8px}}`,
  ].join('\n');

export const playLibs = {
  shapes: shapeKit,
  jelly: jellyKit,
  faces: faceKit,
  shaders: shaderKit,
  engine: slimeEngine,
  play: playKit,
  sound: squishKit,
};
/** 試玩：直接掛上去 */
export const mountHere = (root: HTMLElement, config: SlimeConfig) =>
  mountSlime(root, config, playLibs);
export async function buildHtml(d: SlimeDoc, cam: Camera, bare = false): Promise<InteractiveHtml> {
  const config = playConfig(d, cam, await pictureUrl(d), bare);
  return mountedHtml({
    name: S.name,
    prefix: 'sq',
    title: config.title,
    page: `html,body{margin:0;height:100%;background:${bare ? 'transparent' : '#fff'}}`,
    css: playCss,
    mount: mountSlime,
    config,
    libs: playLibs,
  });
}
export const htmlFileName = (d: SlimeDoc, bare = false): string =>
  interactiveFileName(bare ? `${S.name}_OBS` : S.name, titleOf(d));
