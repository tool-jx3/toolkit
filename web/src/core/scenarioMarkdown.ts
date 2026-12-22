/**
 * 給劇本排版台（scenario-editor）貼上的 markdown（2026-12-22 從 plot-deck 的 `model/document.ts` 搬來共用，結果不變；
 * 地點關係圖產生器也用它）。
 *
 * 劇本排版台照 markdown 讀原稿（scenario-editor 的 `mdParse`）：行首的 ``` ~~~、# 標題、--- 橫線、![]() 圖片、
 * :: 寫法會變成別的區塊；段落的第一行開頭是「」『』※＊【判定】（場景）之類的，會被猜成台詞、注釋、特殊區塊或場景。
 * 寫的字照原樣保留，只在會被誤認的行首加一個零寬空格（U+200B；看不見，`trim` 也不會去掉），
 * 並把空行拿掉（不然一段會被切成好幾段，下一段的開頭又會被猜一次）。
 */
const ZW = '\u200b';
const MD_BLOCK_START = [
  /^ {0,3}(`{3,}|~{3,})/,
  /^ {0,3}#{1,6}(?=[ \t]|$)/,
  /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/,
  /^ {0,3}!\[/,
  /^ {0,3}[:：]{2,}/,
];
/** 段落第一行的開頭會被猜成別的書式 */
const MD_GUESS_START =
  /^[「『※＊]|^【?(技能判定|判定|技能檢定|檢定|特殊ルール|特殊規則)】?|^[（(【[]?(シーン|場面|場景)/;
/** 段落第一行的任何地方有這些時會被猜成別的書式 */
const MD_GUESS_ANYWHERE = [
  /[〈《]\S+[〉》].*(成功|失敗|ロール|判定|檢定)/,
  /(へ|に)(移行|移動|続く)[。．]?$/,
];

/** 寫的字分成行：空行拿掉，會被當成寫法的行首加零寬空格（圍起來的寫法裡也用這個） */
export function mdLines(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((ln) => ln.trim())
    .map((ln) => (MD_BLOCK_START.some((r) => r.test(ln)) ? `${ZW}${ln}` : ln));
}

/** 一段描述文：`label` 接在第一行前面；第一行會被猜成別的書式時，標籤自己成一行（沒有標籤時放一個零寬空格） */
export function mdPara(label: string, text: string): string[] {
  const lines = mdLines(text);
  if (!lines.length) return [];
  const first = `${label}${lines[0]}`.trim();
  if (MD_GUESS_ANYWHERE.some((r) => r.test(first))) return [label.trim() || ZW, ...lines, ''];
  if (!label && MD_GUESS_START.test(first)) lines[0] = `${ZW}${lines[0]}`;
  return [`${label}${lines[0]}`, ...lines.slice(1), ''];
}

/** 標籤（[…]）裡不能有 ] 與換行 */
export const mdLabel = (t: string) => t.replace(/[\]］\n\r]/g, ' ').trim();
/** 表格的儲存格裡不能有 | 與換行 */
export const mdCell = (t: string) => t.replace(/[|｜]/g, '／').replace(/\r?\n/g, ' ').trim();
/** # 後面只能有一行 */
export const mdHead = (t: string) => t.replace(/\r?\n/g, ' ').trim();
