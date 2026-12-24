/** 一次放好幾張圖：從檔名分出表情與哪一張（規格 1.2）。「開心_張嘴.png」「angry-open-blink.png」都可以 */
import type { PicKey } from './model';

const SHUT = /閉眼|闭眼|眨眼|目閉じ|目閉|blink|eyes?[-_ ]?closed?/gi;
const HALF = /嘴巴半開|半開|半开|半口|half/gi;
const OPEN = /張嘴|开口|開口|张嘴|口開け|口開き|口開|talk(?:ing)?|mouth[-_ ]?open|open/gi;
const CLOSED = /閉嘴|闭嘴|閉口|闭口|口閉じ|口閉|mouth[-_ ]?closed?|closed?|idle|quiet/gi;

export function guessPic(fileName: string): { face: string; key: PicKey } {
  let rest = fileName.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{2,5}$/i, '');
  const has = (re: RegExp): boolean => {
    const next = rest.replace(re, ' ');
    const hit = next !== rest;
    rest = next;
    return hit;
  };
  const shut = has(SHUT);
  const half = has(HALF);
  const open = has(OPEN);
  has(CLOSED);
  const face = rest
    .replace(/[\s_\-－・、.()（）[\]【】]+/g, ' ')
    .trim()
    .slice(0, 12);
  return {
    face,
    key: shut ? (open ? 'shutOpen' : 'shut') : half ? 'half' : open ? 'open' : 'closed',
  };
}
