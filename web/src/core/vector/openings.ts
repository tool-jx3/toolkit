/**
 * 給玩家玩的網頁（謎題與機關）的開場圖：21 個場景，1200 × 675。主題在上面六成，下面留給標題與按鈕。
 * 全部用程式畫，存成 SVG 放進設定（`openingSvg`），匯出的單一 HTML 檔不用另外帶圖。純資料。
 */
import { type Picture, pictureSvg, type Shape } from './index';
import type { OpeningId, OpeningPick } from './openingIds';
import { H, W } from './openings/kit';
import { alley, fountain, platform } from './openings/outside';
import { bar, garage, hold, ship, ward } from './openings/places';
import { archive, elevator, lab, letters, piano, scales, study } from './openings/rooms';
import { door, pipes, rubble, runes, stairs, tunnel } from './openings/under';

const DRAW = {
  door,
  stairs,
  pipes,
  tunnel,
  rubble,
  runes,
  archive,
  scales,
  elevator,
  lab,
  piano,
  letters,
  study,
  fountain,
  platform,
  alley,
  ward,
  bar,
  ship,
  hold,
  garage,
} satisfies Record<OpeningId, () => Shape[]>;
export const openingPicture = (id: OpeningId): Picture => ({
  width: W,
  height: H,
  items: DRAW[id](),
});
const made = new Map<OpeningId, string>();
/** 放進玩家網頁的 SVG：裁切成填滿、給輔助技術略過；不放圖時是空字串 */
export function openingSvg(id: OpeningPick): string {
  if (id === 'none') return '';
  let svg = made.get(id);
  if (!svg) {
    svg = pictureSvg(openingPicture(id)).replace(
      '<svg ',
      '<svg preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false" ',
    );
    made.set(id, svg);
  }
  return svg;
}
