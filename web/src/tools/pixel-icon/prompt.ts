/** 給 AI 看的說明：這一套圖示的畫法、每個字是什麼顏色、照抄格式的範例 */
import { ICON_SIZE as N } from '@/core/pixelicon/catalog';
import { CHARS, type IconColors, RAMP_LABEL, RAMPS } from '@/core/pixelicon/ramps';
import { cellsToText } from '@/core/pixelicon/raster';

const STEP = ['亮', '本色', '暗', '最深'];
export function letterTable(c: IconColors): string {
  return [
    '. 透明',
    `# 外框 ${c.ink}`,
    ...RAMPS.map((r, i) =>
      [
        RAMP_LABEL[r],
        ...c.ramps[r].map((hex, k) => `${CHARS[2 + i * 4 + k]} ${STEP[k]} ${hex}`),
      ].join('｜'),
    ),
  ].join('\n');
}
export const promptText = (
  want: string,
  colors: IconColors,
  sample: { name: string; cells: Uint8Array },
): string => `請幫我畫一個 ${N} × ${N} 格的像素圖示：${want.trim() || '（在這裡寫想畫的東西）'}

用文字畫：${N} 行，每行剛好 ${N} 個字，一個字就是一格。只能用下面表裡的字，大小寫不同就是不同的顏色。

【顏色】
${letterTable(colors)}

【畫法】
1. 主體放中間、撐滿畫面，四周最多留 2 格，一眼就看得出是什麼。
2. 外面用「#」描一圈，粗細剛好 1 格，不可以斷掉；轉角的那一格留空，看起來才圓。
3. 裡面的零件之間也用「#」分開，但不要每一條都畫，細節用同一個色系的「暗」就好。
4. 光從左上來：每一塊的左邊和上面留 1 格「亮」，右邊和下面留 2 格「暗」，中間是「本色」。
5. 左上角點 2～3 格白色（奶白的「亮」）當高光。
6. 一張圖用 3～5 個色系。不要漸層，不要半透明，不要零散的小點。
7. 要可愛：形狀圓一點、比例胖一點。有臉的話，眼睛是 1 × 2 格的「#」，兩邊各點 2 格粉紅當腮紅。

【範例：${sample.name}】
${cellsToText(sample.cells)}

先想好形狀再畫。畫完檢查行數和每行的字數，然後只回答那 ${N} 行，放在程式碼框裡。`;
