import type { Ground } from './grid';
import type { IsoDoc } from './model';
import type { Season, ThingGroup } from './things';

export const GROUP_LABEL: Record<ThingGroup, string> = {
  nature: '草木',
  house: '房子',
  wall: '牆與橋',
  room: '家具',
  town: '街上',
  relic: '遺跡',
  people: '人與動物',
};
export const GROUND_LABEL: Record<Ground, string> = {
  grass: '草地',
  dirt: '泥土',
  path: '小路',
  cobble: '石頭路',
  sand: '沙地',
  snow: '雪地',
  ice: '冰面',
  stone: '石板',
  planks: '木地板',
  tiles: '磁磚',
  marble: '大理石',
  tatami: '榻榻米',
  road: '柏油路',
  lava: '岩漿',
  water: '水',
  none: '挖空',
};
export const SEASON_LABEL: Record<Season, string> = {
  spring: '春天',
  summer: '夏天',
  autumn: '秋天',
  winter: '冬天',
};
export const TIME_LABEL: Record<IsoDoc['time'], string> = {
  day: '白天',
  dusk: '黃昏',
  night: '晚上',
};
export const WEATHER_LABEL: Record<IsoDoc['weather'], string> = {
  none: '沒有',
  petals: '花瓣',
  leaves: '落葉',
  snow: '下雪',
  rain: '下雨',
  fireflies: '螢火蟲',
};
export const S = {
  name: '等距像素場景',
  usage: [
    '先挑一個現成的場景，或從「空的草地」開始。',
    '到「東西」挑一樣，在圖上點一下就放上去；再點一次同一個東西會轉個方向，按 R 也可以先轉好。',
    '到「地面」挑一種，在圖上拖曳鋪過去。水放在比較高的地方，旁邊比較低，就會變成瀑布。',
    '圖下面可以換成堆高、挖低、搬東西、拿掉。',
    '「環境」換季節、時間、天氣。晚上時窗戶、路燈、營火會照亮旁邊。',
    '「會動的」存成動圖；「單獨一個」把選好的東西存成透明背景的圖，可以當棋子。',
  ],
} as const;
