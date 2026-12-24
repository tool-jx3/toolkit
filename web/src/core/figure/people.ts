/**
 * 示範用的人：還沒放立繪時，預覽裡站的人（全身立繪內建的那 18 個）。
 * 整組畫人的程式約 130 kB：不是一開頁就要用的地方，用 `import('@/core/figure/people')` 再載。
 */
import { drawPicture, type Picture } from '@/core/vector';
import { figurePicture, type ViewId } from './art';
import { type Character, sampleCharacter } from './character';
import { SAMPLES } from './presets';

/** 內建的人的名字，順序就是代號 */
export const PEOPLE = SAMPLES.map((s) => s.name);
const CLEAR = { clear: true, back: '#ffffff', edge: 0, edgeColor: '#ffffff', shadow: false };

export const personNamed = (name: string): Character =>
  sampleCharacter(Math.max(0, PEOPLE.indexOf(name)));
/** 透明底的圖；`view` 是全身、半身、胸像 */
export const personPicture = (who: Character, view: ViewId = 'full'): Picture =>
  figurePicture(who, view, CLEAR);
/** 畫成點陣圖，四周沒有東西的地方裁掉；`height` 是裁完的高。
 * 給 `ratio`（寬／高）時固定成那個比例，人置中、貼著下緣 */
export function personCanvas(
  who: Character,
  view: ViewId,
  height: number,
  ratio?: number,
): HTMLCanvasElement {
  const pic = personPicture(who, view);
  const probe = document.createElement('canvas');
  const small = 240 / pic.height;
  probe.width = Math.ceil(pic.width * small);
  probe.height = 240;
  const g = probe.getContext('2d', { willReadFrequently: true })!;
  drawPicture(g, pic, small);
  const { data } = g.getImageData(0, 0, probe.width, probe.height);
  let [x0, y0, x1, y1] = [probe.width, probe.height, 0, 0];
  for (let y = 0; y < probe.height; y++)
    for (let x = 0; x < probe.width; x++)
      if (data[(y * probe.width + x) * 4 + 3]! > 8) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  const box = { x: x0 / small, y: y0 / small, w: (x1 - x0) / small, h: (y1 - y0) / small };
  const out = document.createElement('canvas');
  out.height = Math.max(1, Math.round(height));
  out.width = Math.max(1, Math.round(ratio ? height * ratio : (height * box.w) / box.h));
  const k = Math.min(out.height / box.h, out.width / box.w);
  const at = {
    x: (out.width / k - box.w) / 2 - box.x,
    y: out.height / k - box.h - box.y,
  };
  drawPicture(
    out.getContext('2d')!,
    { ...pic, items: [{ type: 'group', ...at, items: pic.items }] },
    k,
  );
  return out;
}
