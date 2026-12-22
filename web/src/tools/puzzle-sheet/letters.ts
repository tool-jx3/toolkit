/**
 * 文字與格子（規格 F11、F14）：把詞、要藏的一句話拆成一格一個字，還有填空格用的字。
 *
 * - 比對一律用原字：全形、異體字、大小寫都當成不同的字，不做任何轉換；只有「英文一律大寫」打開時把半形 a～z 換成 A～Z。
 * - 空白與標點不進格子（詞表上照原本寫的顯示）。
 * - 注音的聲調（ˊˇˋ˙）併進前一個注音那一格，不自己占一格。
 */
import { createRandom, type Random } from '@/core/timeline/random';

export type { Random };

/** 種子＋用途 → 自己的一串亂數（各部分互不影響：改一個設定不會讓別的部分跟著變） */
export const randomFor = (seed: number, ...parts: (string | number)[]): Random =>
  createRandom([seed, ...parts].join('|'));

/** 洗牌（回傳新的陣列） */
export function shuffled<T>(items: readonly T[], rnd: Random): T[] {
  const out = items.slice();
  for (let left = out.length; left > 1; left--) {
    const k = rnd.int(0, left - 1);
    const last = out[left - 1];
    out[left - 1] = out[k];
    out[k] = last;
  }
  return out;
}

const TONES = 'ˊˇˋ˙';
const BOPOMOFO = /^[\u3105-\u312f\u31a0-\u31bf]/;
const USABLE = /[\p{L}\p{N}\p{Emoji_Presentation}]/u;

let segmenter: Intl.Segmenter | null | undefined;

/** 看起來的一個字一個字切（表情符號、異體字選擇符不會切開）；沒有 Intl.Segmenter 時退回一個字元一個 */
export function graphemes(text: string): string[] {
  if (segmenter === undefined)
    segmenter =
      typeof Intl !== 'undefined' && 'Segmenter' in Intl
        ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' })
        : null;
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
}

/** 半形英文小寫換成大寫（全形的不動） */
export const upperAscii = (text: string): string =>
  text.replace(/[a-z]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 32));

/** 文字 → 一格一個字 */
export function toCells(text: string, upper: boolean): string[] {
  const out: string[] = [];
  for (const g of graphemes(upper ? upperAscii(text) : text)) {
    if (TONES.includes(g)) {
      const last = out.length - 1;
      if (last >= 0 && BOPOMOFO.test(out[last]) && out[last].length === 1) out[last] += g;
      continue;
    }
    if (USABLE.test(g)) out.push(g);
  }
  return out;
}

/* ---------- 填空格的字 ---------- */

type Script = 'han' | 'bopomofo' | 'upper' | 'lower' | 'digit' | 'kana' | 'wide' | 'other';

/** 全形英數與半形的距離 */
const WIDE = 0xfee0;

export function scriptOf(cell: string): Script {
  if (BOPOMOFO.test(cell)) return 'bopomofo';
  if (/^[A-Z]/.test(cell)) return 'upper';
  if (/^[a-z]/.test(cell)) return 'lower';
  if (/^[0-9]/.test(cell)) return 'digit';
  if (/^[\u3041-\u30ff]/.test(cell)) return 'kana';
  if (/^[\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/.test(cell)) return 'wide';
  if (/^\p{Script=Han}/u.test(cell)) return 'han';
  return 'other';
}

/** 常用字（本站自己挑：日常與劇本裡常出現的字） */
const HAN =
  '一二三四五六七八九十百千萬上下左右中大小多少高低長短前後內外東西南北天地日月星風雲雨雪雷電山水火木金土石田沙海河湖林森花草葉果樹根春夏秋冬年時分秒早晚夜晨光影明暗黑白紅青黃綠藍紫人口手足目耳心身頭面聲音言語文字書信紙筆墨畫圖門窗牆屋樓室房間床桌椅燈燭鏡鐘鑰匙刀劍弓箭車船馬牛羊犬貓鳥魚蟲龍虎父母兄弟姊妹子女男老少友敵王后公主神鬼靈魂夢死生活命血骨肉衣帽鞋衫布線針食飯茶酒糖鹽米麵走跑飛行來去進出開關看見聽說讀寫想知記忘找尋問答借還買賣送收打破修造用做作工事物件具器店市街道路橋站港島村鎮城國家校院寺廟塔井墓園場館廳堂新舊真假對錯好壞美醜快慢冷熱乾濕輕重硬軟甜苦香臭空滿平安危險祕密';

/** 注音：聲母、介音、韻母（常見的多放幾次） */
const BPMF =
  'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄧㄧㄨㄨㄨㄩㄚㄚㄛㄜㄜㄝㄞㄟㄠㄠㄡㄢㄢㄣㄣㄤㄥㄥㄦ';

/** 英文字母的比重（大約每千字出現的次數；少見的至少 2） */
const LATIN: Readonly<Record<string, number>> = {
  e: 12,
  t: 9,
  a: 8,
  o: 8,
  i: 7,
  n: 7,
  s: 6,
  h: 6,
  r: 6,
  d: 4,
  l: 4,
  c: 3,
  u: 3,
  m: 3,
  w: 2,
  f: 2,
  g: 2,
  y: 2,
  p: 2,
  b: 2,
  v: 2,
  k: 2,
  j: 1,
  x: 1,
  q: 1,
  z: 1,
};
const LATIN_BAG = Object.entries(LATIN)
  .map(([c, n]) => c.repeat(n))
  .join('');

const KANA =
  'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん';

export type FillerMode = 'auto' | 'words' | 'custom';

/**
 * 填空格的字庫（有重複＝比較常出現）。
 * - auto：看詞表用了哪些文字（中文、注音、英文、數字…），照比例混進同一種文字的常用字，再放進三成詞表裡的字當干擾；
 * - words：只用詞表裡的字；custom：只用自己填的字。
 */
export function fillerPool(cells: readonly string[], mode: FillerMode, custom: string): string[] {
  const own = cells.length ? cells.slice() : ['？'];
  if (mode === 'custom') {
    const mine = toCells(custom, false);
    if (mine.length) return mine;
  }
  if (mode === 'words') return own;
  const SIZE = 240;
  const share = new Map<Script, string[]>();
  for (const c of own) {
    const s = scriptOf(c);
    share.set(s, [...(share.get(s) ?? []), c]);
  }
  const bags: Record<Script, string[]> = {
    han: Array.from(HAN),
    bopomofo: Array.from(BPMF),
    upper: Array.from(upperAscii(LATIN_BAG)),
    lower: Array.from(LATIN_BAG),
    digit: Array.from('0123456789'),
    kana: Array.from(KANA),
    wide: [],
    other: [],
  };
  const out: string[] = [];
  for (const [script, mine] of share) {
    let bag = bags[script];
    if (script === 'wide') {
      const up = mine.some((c) => c >= 'Ａ' && c <= 'Ｚ');
      const num = mine.some((c) => c >= '０' && c <= '９');
      const src = `${up ? upperAscii(LATIN_BAG) : ''}${num ? '0123456789' : ''}` || LATIN_BAG;
      bag = Array.from(src, (c) => String.fromCharCode(c.charCodeAt(0) + WIDE));
    }
    /* 詞表的注音有聲調時，韻母也混進有聲調的，聲調才不會只出現在答案裡 */
    if (script === 'bopomofo' && mine.some((c) => c.length > 1))
      bag = [
        ...bag,
        ...Array.from('ㄧㄨㄩㄚㄛㄜㄞㄠㄡㄢㄣㄤㄥ').flatMap((c) => [`${c}ˊ`, `${c}ˇ`, `${c}ˋ`]),
      ];
    const n = Math.max(1, Math.round((SIZE * mine.length) / own.length));
    const fromWords = bag.length ? Math.round(n * 0.3) : n;
    for (let i = 0; i < fromWords; i++) out.push(mine[i % mine.length]);
    /* 字庫比較大時整個放進去、比較小時重複到夠 */
    const rest = Math.max(bag.length, n - fromWords);
    if (bag.length) for (let i = 0; i < rest; i++) out.push(bag[i % bag.length]);
  }
  return out;
}
