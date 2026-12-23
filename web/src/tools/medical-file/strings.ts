import type { Kind, Wound } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  chart: '病歷',
  autopsy: '驗屍報告',
  lab: '檢驗報告',
  bag: '藥袋',
};
export const WOUND_LABEL: Record<Wound, string> = {
  cut: '割傷、刺傷',
  bruise: '瘀傷、勒痕',
  burn: '燒燙傷',
  bite: '咬痕',
  mark: '刺青、符號',
  unknown: '不明',
};
export const BODY_HINT: Record<Kind, string> = {
  chart: '小標題寫成【主訴】，自己一行。',
  autopsy: '小標題寫成【外部所見】，自己一行。',
  lab: '一行一項：項目｜結果｜單位｜參考值。數字超出參考值會自動標紅。',
  bag: '一行一種藥：藥名｜怎麼吃。',
};
export const S = {
  name: '醫療與驗屍文件',
  usage: [
    '選一種文件就會換上整份範例，再把字改成你的。',
    '欄位一行一格，寫成「欄位｜內容」；內容用手寫的字填進去。',
    '驗屍報告的人體圖：在「傷痕」加一處，再到右邊的圖上拖到位置，編號與說明會一起列出來。',
    '檢驗報告的數字超出參考值時會自動標紅並加上箭頭。',
    '都是虛構的表格，只當道具用，不要冒充真的醫療文件；裡面的用藥說明也不是醫療建議。',
  ],
} as const;
export const pairs = (t: string, max = 12): string[][] =>
  t
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, max)
    .map((l) => l.split(/[｜|]/).map((v) => v.trim()));
/** 超出參考值：高 1、低 -1、正常或看不出來 0；參考值是文字而結果是文字時不判斷 */
export function flagOf(value: string, range: string): -1 | 0 | 1 {
  const v = Number.parseFloat(value.replace(/[<>＜＞,\s]/g, ''));
  const m = /(-?[\d.]+)\s*[–\-~～]\s*(-?[\d.]+)/.exec(range);
  if (!Number.isFinite(v)) return 0;
  if (m) return v < Number(m[1]) ? -1 : v > Number(m[2]) ? 1 : 0;
  const one = Number.parseFloat(range);
  if (!Number.isFinite(one) || !/^[\d.]+$/.test(range.trim())) {
    if (/^[<＜≤]/.test(range.trim()))
      return v > Number.parseFloat(range.replace(/[^\d.]/g, '')) ? 1 : 0;
    return 0;
  }
  return v < one ? -1 : v > one ? 1 : 0;
}
