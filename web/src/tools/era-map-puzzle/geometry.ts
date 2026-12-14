/**
 * 地點牌的大小與位置、圖片在地圖範圍裡的位置（整張圖的 px）。puzzle.ts 照樣匯出這幾個（其他檔案從那裡 import）；
 * 跨時代的記號（crossMarks.ts）直接用這裡的，檢算（puzzle.ts）才能用它的擺法而不繞成循環。
 */
import { CARD_H, CARD_H_TRACE, CARD_W, type Doc, MAP_BOX, type Pin, type Side } from './model';

/** 牌的寬高（整張圖的 px） */
export function cardSize(d: Doc): [number, number] {
  const k = d.pins.size / 100;
  return [CARD_W * k, (d.clue === 'trace' ? CARD_H_TRACE : CARD_H) * k];
}

/** 某一邊的位置（B 連動時用 A 的） */
export const pinsOf = (d: Doc, side: Side): Pin[] => (side === 1 && d.pins.b ? d.pins.b : d.pins.a);

/** 牌的中心（整張圖的 px） */
export function cardCenter(d: Doc, side: Side, place: number): [number, number] {
  const [u, v] = pinsOf(d, side)[place];
  return [MAP_BOX.x + MAP_BOX.w * u, MAP_BOX.y + MAP_BOX.h * v];
}

/** 圖片放在地圖範圍裡的位置（等比放進去、置中；整張圖的 px） */
export function imageFrame(img: { width: number; height: number }): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const k = Math.min(MAP_BOX.w / img.width, MAP_BOX.h / img.height);
  const w = img.width * k;
  const h = img.height * k;
  return { x: MAP_BOX.x + (MAP_BOX.w - w) / 2, y: MAP_BOX.y + (MAP_BOX.h - h) / 2, w, h };
}
