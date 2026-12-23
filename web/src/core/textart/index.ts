/**
 * 用文字排的小圖（顏文字、文字裝飾）共用：粗估字寬、把一行的內容對到指定的位置、哪些符號常見、收藏存成文字檔。
 * 都是純函式，不看實際的字型（同一段文字會貼到不同的軟體，字型本來就不一樣）。
 */
import type { Random } from '@/core/timeline/random';

/* ---------- 寬度（粗估） ---------- */
const MARK = /\p{M}/u;
const WIDE =
  /[\u2500-\u257f\u3000-\u318f\u3400-\u9fff\ua000-\ua4cf\ufe30-\ufe4f\uff01-\uff60\uffe0-\uffe6]|\p{Emoji_Presentation}/u;
/** 框線（─、┈）在中文字型是全形寬，在英文字型比較窄；照中文的算 */
const BROAD = /[\u2190-\u22ff\u25a0-\u27bf\u2a00-\u2aff]/;
const THIN = /[.,:;'`|!()[\]{}/·˙˚°ˊˋ´^ˆˇ˘ᵔᵕ◜◝›‹˃˂˖ᐢᐡ՞₍₎⸝˶]/;
/** 開頭的空白用這個字：一般的空白貼到聊天軟體時會被刪掉 */
export const BLANK = '\u2800';
const SPACE_EM = 0.28;
const BLANK_EM = 0.65;
export function emWidth(text: string): number {
  let w = 0;
  for (const c of text) {
    if (MARK.test(c)) continue;
    if (c === ' ') w += SPACE_EM;
    else if (c === BLANK) w += BLANK_EM;
    else if (WIDE.test(c)) w += 1;
    else if (THIN.test(c)) w += 0.38;
    else w += BROAD.test(c) ? 0.9 : 0.56;
  }
  return w;
}
/** 最寬的一行（em）：畫面上照它縮放 */
export const widestEm = (text: string): number => Math.max(1, ...text.split('\n').map(emWidth));

/** 排一行：每一段的中心對到指定的位置 */
export function centeredLine(items: { text: string; center: number }[]): string {
  let out = '';
  for (const { text, center } of items) {
    if (!text) continue;
    let need = center - emWidth(text) / 2 - emWidth(out);
    if (!out && need >= BLANK_EM / 2) {
      out = BLANK;
      need -= BLANK_EM;
    }
    out += ' '.repeat(Math.max(0, Math.round(need / SPACE_EM))) + text;
  }
  return out;
}

/* ---------- 常見的符號 ---------- */
/** 各種裝置大多顯示得出來的字：拉丁、希臘、西里爾字母、常用符號、注音、假名、漢字、全形、表情符號 */
const COMMON =
  /^[\n\u0020-\u00ff\u02c6-\u02dd\u0370-\u045f\u2010-\u205e\u2070-\u209c\u2190-\u22ff\u2312\u2500-\u266f\u2700-\u27bf\u2800\u3000-\u312f\u4e00-\u9fff\uff00-\uffef\u{1f300}-\u{1faff}]*$/u;
export const isCommon = (text: string): boolean => COMMON.test(text);

/** 拿掉沒有用的空白行；行首的空白照原樣留著，最後面的拿掉 */
export const cleanArt = (raw: string, maxLength: number, maxLines: number): string =>
  raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((l) => l.replaceAll(BLANK, ' ').trim())
    .slice(0, maxLines)
    .join('\n')
    .slice(0, maxLength)
    .trimEnd();

/* ---------- 收藏的文字檔 ---------- */
/** 一個一段，中間空一行（有的不只一行） */
export const joinArts = (list: readonly string[]): string => list.map((t) => `${t}\n\n`).join('');
/** 讀回來：有空白行就一段一個，沒有就一行一個；同樣的只留一個 */
export function splitArts(raw: string): string[] {
  const text = raw.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const blocks = /\n[ \t]*\n/.test(text) ? text.split(/\n[ \t]*\n/) : text.split('\n');
  return [...new Set(blocks.filter((b) => b.replaceAll(BLANK, ' ').trim()))];
}

/** 固定種子的洗牌 */
export function shuffle<T>(list: readonly T[], r: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
