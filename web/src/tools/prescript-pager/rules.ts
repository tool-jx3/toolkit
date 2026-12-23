/** 亂碼與顯現的規則（純計算）；`scramble` 會用 `toString()` 放進玩家的 HTML，不可以用到函式外面的東西 */

/**
 * 某一刻螢幕上的字：shown 個字已經定下來，其他的是亂碼。全形的位置放全形、半形的放半形，換行與空白不動，
 * 所以每一刻的寬度都一樣。同樣的 tick 一定是同樣的亂碼。
 */
export function scramble(text: string, shown: number, tick: number, glyphs: [string, string]) {
  const [wide, narrow] = glyphs.map((g) => Array.from(g)) as [string[], string[]];
  return Array.from(text)
    .map((c, i) => {
      if (i < shown || /\s/.test(c)) return c;
      const pool = (c.codePointAt(0) as number) > 0x2e7f ? wide : narrow;
      const h = Math.imul(Math.imul(i + 11, 0x9e3779b1) ^ (tick + 7), 0x85ebca77);
      return pool[((h ^ (h >>> 15)) >>> 0) % pool.length] as string;
    })
    .join('');
}
export const GLYPH_SETS = ['ruin', 'kana', 'block', 'code'] as const;
export type GlyphSet = (typeof GLYPH_SETS)[number];
/** 全形、半形各一組 */
export const GLYPHS: Record<GlyphSet, [string, string]> = {
  ruin: ['罰斷赦獄門針繩夜火骨眼環刻絕鐘輪鎖灰線岸', '#%&@*+=?/\\<>XZKV7049'],
  kana: ['アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ', 'ﾊﾋﾌﾍﾎﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ'],
  block: ['▓▒░█▚▞▙▟▛▜◧◨◩◪', '|/\\-_=+:;.'],
  code: ['０１２３４５６７８９ＡＢＣＤＥＦ', '0123456789ABCDEF'],
};

/** 動畫的時間表（秒） */
export const WAIT = 1.4;
export const NOISE = 0.5;
export const HOLD = 3;
export const TICKS = 18;
export const clipSeconds = (reveal: number): number => WAIT + NOISE + reveal + HOLD;
/** 第 t 秒：還在等（只有燈在閃）回傳 null，不然是定下來幾個字 */
export function shownAt(t: number, reveal: number, length: number): number | null {
  if (t < WAIT) return null;
  const p = (t - WAIT - NOISE) / reveal;
  return Math.min(length, Math.max(0, Math.floor(p * length)));
}
