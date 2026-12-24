/** 一次畫好一個畫面：工具與縮圖都從這裡進去 */
import type { View } from './camera';
import type { Timed } from './clock';
import { type Frame, SpellRenderer } from './renderer';
import { buildScene, type Cast, createScene } from './scene';
import type { Spell } from './types';

let shared: SpellRenderer | null = null;
const scene = createScene();
/** 整頁共用的一個；顯示卡斷線過就重開 */
export function spellRenderer(): SpellRenderer {
  if (!shared || shared.lost) shared = new SpellRenderer();
  return shared;
}
export interface PaintOptions extends Pick<Frame, 'gain' | 'fade' | 'pics'> {
  code: (l: Timed) => string | null;
  pic?: (l: Timed) => number;
  cast?: Cast | null;
  only?: number | null;
  /** 煙的細緻程度：立體格子每邊幾格 */
  fog?: number;
}
/** 畫好的畫布是共用的，馬上用 drawImage 拿走 */
export function paintSpell(
  spell: Spell,
  time: number,
  view: View,
  width: number,
  height: number,
  o: PaintOptions,
): HTMLCanvasElement {
  const { code, pic = () => -1, cast, only, fog = 40, ...rest } = o;
  buildScene(scene, spell, time, view, { code, pic, cast, only });
  return spellRenderer().draw(
    { scene, view, look: spell.look, time, seed: spell.seed, fog, ...rest },
    width,
    height,
  );
}
