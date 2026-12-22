/**
 * 字型有沒有某個字（2026-12-22 新增，第一個用的是懷舊招牌產生器）。
 *
 * 瀏覽器遇到字型沒有的字會自己換成別的字型，不會說。這裡把字型和一個「每個字都是空白」的小字型
 * （本站自己做的，640 bytes）排在一起畫：字型沒有的字就會落到空白的那個，畫出來什麼都沒有。
 * 呼叫前要先 `await ensureFont(family, weight, text)`；字型沒有載入時每個字都會被當成沒有。
 */

const BLANK_FAMILY = 'toolkit-blank';
const BLANK_FONT =
  'AAEAAAAKAIAAAwAgT1MvMk8TWs8AAACsAAAAYGNtYXAAIQBVAAABDAAAAChnbHlmAAAAAAAAATQAAAAEaGVhZF8eQOUAAAE4AAAANmhoZWEDIgMjAAABcAAAACRobXR4B9AAAAAAAZQAAAAIbG9jYQAAAAAAAAGcAAAABm1heHAAAwABAAABpAAAACBuYW1lB8kflQAAAcQAAACccG9zdAADAAAAAAJgAAAAIAAEA+gBkAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABUS0lUAEAAIf//AyD/OAAAAyAAyAAAAAAAAAAAAAAAAAAAACAAAAAAAAEAAwAKAAAADAANAAAAAAAcAAAAAAAAAAEAAAAhABD//wAAAAEAAAAAAAEAAAABAAAjcR9LXw889QALA+gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAIAAAAAAAAAAQAAAyD/OAAAA+gAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAID6AAAA+gAAAAAAAAAAAAAAAEAAAACAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAGAE4AAwABBAkAAQAQAAAAAwABBAkAAgAOABAAAwABBAkAAwAQAB4AAwABBAkABAAQAC4AAwABBAkABQACAD4AAwABBAkABgAOAEAAVABLACAAQgBsAGEAbgBrAFIAZQBnAHUAbABhAHIAVABLACAAQgBsAGEAbgBrAFQASwAgAEIAbABhAG4AawAxAFQASwBCAGwAYQBuAGsAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';

let blank: Promise<boolean> | null = null;

function loadBlank(): Promise<boolean> {
  blank ??= (async () => {
    if (typeof document === 'undefined' || typeof FontFace === 'undefined') return false;
    const face = new FontFace(
      BLANK_FAMILY,
      `url(data:font/ttf;base64,${BLANK_FONT}) format('truetype')`,
    );
    document.fonts.add(await face.load());
    return true;
  })().catch(() => false);
  return blank;
}

const known = new Map<string, boolean>();
let pad: CanvasRenderingContext2D | null = null;

/** 畫出來有沒有東西 */
function hasInk(css: string, ch: string): boolean {
  pad ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!pad) return true;
  const size = 48;
  if (pad.canvas.width !== size) {
    pad.canvas.width = size;
    pad.canvas.height = size;
  }
  pad.clearRect(0, 0, size, size);
  pad.font = css;
  pad.textBaseline = 'middle';
  pad.textAlign = 'center';
  pad.fillText(ch, size / 2, size / 2);
  const { data } = pad.getImageData(0, 0, size, size);
  for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return true;
  return false;
}

/**
 * 字型沒有的字（不重複，照出現的順序；空白與控制字元不算）。
 * 判斷不了的環境（沒有畫布、小字型載不進來）回傳空的。同一個字型的同一個字只查一次。
 */
export async function missingGlyphs(
  font: { family: string; weight: number },
  text: string,
): Promise<string[]> {
  const chars = [...new Set(Array.from(text))].filter((c) => !/[\s\p{C}\p{M}\p{Z}]/u.test(c));
  if (!chars.length || !(await loadBlank())) return [];
  const name = font.family.replace(/["\\]/g, '');
  const css = `${font.weight} 32px "${name}", "${BLANK_FAMILY}"`;
  return chars.filter((c) => {
    const key = `${font.weight}\n${name}\n${c}`;
    let has = known.get(key);
    if (has === undefined) {
      has = hasInk(css, c);
      known.set(key, has);
    }
    return !has;
  });
}
