/** 風格共用的小工具：讀回設定、切成一塊一塊的字、畫的時候的對位 */
import { fontCss } from '../../fonts';
import type { LyricCtx, LyricFont, LyricMeasureEnv, LyricRect } from '../types';

const HEX = /^#[0-9a-f]{6}$/i;
export const asColor = (v: unknown, fallback: string): string =>
  typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fallback;
export const asAmount = (
  v: unknown,
  range: { min: number; max: number },
  fallback: number,
): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.min(range.max, Math.max(range.min, Math.round(v)))
    : fallback;
export const asFlag = (v: unknown, fallback: boolean): boolean =>
  typeof v === 'boolean' ? v : fallback;
export function asFont(v: unknown, fallback: LyricFont): LyricFont {
  if (!v || typeof v !== 'object') return { ...fallback };
  const o = v as Record<string, unknown>;
  const family = typeof o.family === 'string' ? o.family.trim().slice(0, 200) : '';
  if ((o.source !== 'google' && o.source !== 'local' && o.source !== 'upload') || !family)
    return { ...fallback };
  return { source: o.source, family, weight: asAmount(o.weight, { min: 100, max: 1000 }, 400) };
}

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const easeOut = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
export const easeInOut = (v: number): number => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
export const mixColor = (a: string, b: string, k: number): string => {
  const p = Number.parseInt(a.slice(1), 16);
  const q = Number.parseInt(b.slice(1), 16);
  const c = (s: number) => {
    const u = (p >> s) & 255;
    return Math.round(u + (((q >> s) & 255) - u) * k);
  };
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`;
};

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uac00-\ud7af\u{20000}-\u{3ffff}]/u;
const KANA = /[\u3040-\u30ff\u31f0-\u31ff]/u;
/** 標點黏在前一塊後面，不自己成一塊 */
const TAIL = /[\p{P}\p{M}\p{S}ー]/u;
export interface Piece {
  text: string;
  /** 0～1：適不適合當最大的字（漢字最適合，假名、虛字不適合） */
  weight: number;
}
const LIGHT = '的了在是我你他她它們和與也又就都而於之其這那有不一個著過嗎呢啊吧呀把被讓向從到';
/** 中日韓文字一字一塊、英文一個單字一塊；標點跟著前面，最多 max 塊（超過時相鄰的併在一起） */
export function piecesOf(text: string, max: number): Piece[] {
  const out: Piece[] = [];
  let word = '';
  const flush = () => {
    if (word) out.push({ text: word, weight: Math.min(1, 0.35 + word.length * 0.07) });
    word = '';
  };
  for (const ch of text.normalize('NFC')) {
    if (/\s/u.test(ch)) flush();
    else if (CJK.test(ch) || KANA.test(ch)) {
      if (ch === 'ー' && out.length && !word) {
        out[out.length - 1]!.text += ch;
        continue;
      }
      flush();
      out.push({ text: ch, weight: KANA.test(ch) ? 0.1 : LIGHT.includes(ch) ? 0.2 : 1 });
    } else if (TAIL.test(ch) && !word && out.length) out[out.length - 1]!.text += ch;
    else word += ch;
  }
  flush();
  while (out.length > max) {
    /* 併最輕的相鄰兩塊 */
    let at = 0;
    let low = Number.POSITIVE_INFINITY;
    for (let i = 0; i + 1 < out.length; i++) {
      const cost =
        [...out[i]!.text].length +
        [...out[i + 1]!.text].length +
        (out[i]!.weight + out[i + 1]!.weight) * 0.6;
      if (cost < low) {
        low = cost;
        at = i;
      }
    }
    const [a, b] = [out[at]!, out[at + 1]!];
    const gap = /[\w)]$/.test(a.text) && /^[\w(]/.test(b.text) ? ' ' : '';
    out.splice(at, 2, { text: a.text + gap + b.text, weight: Math.max(a.weight, b.weight) * 0.6 });
  }
  return out;
}
export const widthOf = (text: string, font: string, env: LyricMeasureEnv): number => {
  let w = 0;
  for (const ch of text) w += env.advance(ch, font);
  return w;
};
export const faceCss = (face: LyricFont, size: number): string => fontCss(face, size);

/** 基準畫面（短邊 1080）放進 rect：之後的座標就是基準畫面的 */
export function fitStage(
  ctx: LyricCtx,
  plan: { width: number; height: number },
  rect: LyricRect,
): void {
  const k = Math.min(rect.width / plan.width, rect.height / plan.height);
  ctx.translate(
    rect.x + (rect.width - plan.width * k) / 2,
    rect.y + (rect.height - plan.height * k) / 2,
  );
  ctx.scale(k, k);
}
/** 短邊 1080 的基準畫面 */
export const stageSize = (size: { width: number; height: number }) => {
  const k = 1080 / Math.max(1, Math.min(size.width, size.height));
  return { width: size.width * k, height: size.height * k };
};
