/** 程式畫的景：種類、名稱、怎麼算 */
import {
  bridge,
  city,
  corridor,
  factory,
  graves,
  mansion,
  nightCity,
  roofs,
  ruins,
  towers,
} from './built';
import { abyss, bokeh, moon, peaks, ridges, sea, stars, volcano } from './land';
import type { Plate } from './plate';
import { deadwood, forest } from './wood';

type Make = (width: number, height: number, seed: number) => Plate;
/** 天空是透明的，適合疊在圖形前面 */
export const PLATES: Record<
  string,
  readonly [label: string, make: Make, width: number, height: number]
> = {
  peaks: ['雪山', peaks, 1500, 660],
  volcano: ['火山', volcano, 1500, 660],
  ridges: ['層層山稜', ridges, 1500, 660],
  city: ['街區', city, 1500, 660],
  towers: ['高樓', towers, 1500, 660],
  nightCity: ['亮燈的高樓', nightCity, 1500, 660],
  roofs: ['屋頂', roofs, 1500, 660],
  ruins: ['廢墟', ruins, 1500, 660],
  factory: ['工廠', factory, 1500, 660],
  mansion: ['洋館', mansion, 1500, 660],
  bridge: ['斷橋', bridge, 1500, 660],
  corridor: ['長廊', corridor, 1280, 720],
  graves: ['墓園', graves, 1500, 660],
  forest: ['樹林', forest, 1500, 660],
  deadwood: ['枯樹', deadwood, 1500, 660],
  sea: ['海面', sea, 1500, 660],
  moon: ['大月亮', moon, 900, 900],
  stars: ['星空', stars, 1280, 720],
  abyss: ['深海', abyss, 1280, 720],
  bokeh: ['散景', bokeh, 1280, 720],
};
/** `plate:peaks:3` → 種類與號碼 */
export function parsePlate(art: string): { id: string; seed: number } | null {
  const [head, id = '', seed] = art.split(':');
  return head === 'plate' && id in PLATES ? { id, seed: Number(seed) || 1 } : null;
}
export function makePlate(id: string, seed: number): Plate | null {
  const p = PLATES[id];
  return p ? p[1](p[2], p[3], seed) : null;
}
