/**
 * 招牌的字型：載入、找出字型沒有的字、換成後備字型。
 * 日文字型常缺繁中的字（麵、澡、髮、檯…），瀏覽器會悄悄換字型、粗細還不對，所以自己逐字決定：
 * 缺的字用風格最接近的繁中字型，並且告訴使用者是哪幾個字。
 */
import { ensureFont, findGoogleFont, missingGlyphs, nearestWeight } from '@/core/fonts';
import type { FontRef } from './model';
import { type Face, forgetMetrics, type Letters } from './text';

export interface FontReport {
  letters: Letters;
  /** 這個字型沒有、換成後備字型的字 */
  swapped: string[];
  /** 換成哪個字型（介面顯示用） */
  stand: string;
  /** 哪個字型都沒有的字：不畫（不出現方框） */
  lost: string[];
  /** 字型有沒有載到；沒有時整個用系統的字型 */
  loaded: boolean;
  /** 霓虹：筆畫太密、彎不成管子，整個店名改照哪個字型彎（介面顯示用） */
  bent?: string;
}

/** 霓虹彎不出來時改用的字型：筆畫一樣細、圓頭，最像彎出來的管子 */
export const TUBE_FONT: FontRef = { source: 'google', family: 'Huninn', weight: 400 };

/**
 * 英文與數字不好讀的字型 → 改用哪個字型畫英數：Yuji Boku 的英數是草寫（BAR 讀不出來），
 * 同系列的 Yuji Syuku 是一般的寫法。
 */
const PLAIN_LATIN: Readonly<Record<string, string>> = { 'Yuji Boku': 'Yuji Syuku' };
const LATIN = /[!-~\u00c0-\u024f\uff01-\uff5e]/;

export const latinFrom = (ref: FontRef): string | undefined =>
  ref.source === 'google' ? PLAIN_LATIN[ref.family] : undefined;

/** 風格最接近的繁中字型：粗黑、圓、明體、毛筆 */
function standIn(ref: FontRef): Face {
  const e = ref.source === 'google' ? findGoogleFont(ref.family) : undefined;
  const pick = (family: string, weight: number, generic: Face['generic']): Face => ({
    family,
    weight: nearestWeight(findGoogleFont(family)?.weights ?? [weight], weight),
    generic,
  });
  if (e?.category === 'serif') return pick('Noto Serif TC', Math.max(700, ref.weight), 'serif');
  if (e?.category === 'handwriting') return pick('LXGW WenKai TC', 700, 'serif');
  if (e?.category === 'rounded') return pick('Huninn', 400, 'sans-serif');
  if (e?.category === 'display') return pick('Noto Sans TC', 900, 'sans-serif');
  return pick('Noto Sans TC', Math.max(500, ref.weight), 'sans-serif');
}

export function mainFace(ref: FontRef): Face {
  const e = ref.source === 'google' ? findGoogleFont(ref.family) : undefined;
  return {
    family: e?.family ?? ref.family,
    weight: e ? nearestWeight(e.weights, ref.weight) : ref.weight,
    generic: e?.category === 'serif' || e?.category === 'handwriting' ? 'serif' : 'sans-serif',
  };
}

/** 還是沒有的字：思源黑體，再來是日文的思源黑體（繁中字型沒有的日文漢字、例如「燗」） */
const LAST: readonly Face[] = [
  { family: 'Noto Sans TC', weight: 700, generic: 'sans-serif' },
  { family: 'Noto Sans JP', weight: 700, generic: 'sans-serif' },
];

export async function prepareLetters(ref: FontRef, text: string): Promise<FontReport> {
  const face = mainFace(ref);
  const chars = [...new Set(Array.from(text.replace(/\s/g, '')))].join('');
  const plain = (loaded: boolean): FontReport => ({
    letters: { face, swap: new Map() },
    swapped: [],
    stand: '',
    lost: [],
    loaded,
  });
  if (!chars) return plain(true);
  const loaded = await ensureFont(face.family, face.weight, chars);
  forgetMetrics();
  if (!loaded) return plain(false);
  const swap = new Map<string, Face | null>();
  /* 英數另外用同系列的字型：不算換字，不用提醒是哪幾個（字型欄位有說明） */
  const latin = latinFrom(ref);
  const western = latin ? Array.from(chars).filter((c) => LATIN.test(c)) : [];
  if (latin && western.length) {
    const text2 = western.join('');
    if (await ensureFont(latin, 400, text2)) {
      const other: Face = { ...face, family: latin, weight: 400 };
      const none = new Set(await missingGlyphs(other, text2));
      for (const c of western) if (!none.has(c)) swap.set(c, other);
    }
  }
  const swapped = (await missingGlyphs(face, chars)).filter((c) => !swap.has(c));
  if (!swapped.length) return { ...plain(true), letters: { face, swap } };
  let rest = swapped;
  let stand = '';
  for (const next of [standIn(ref), ...LAST]) {
    if (!rest.length) break;
    const text2 = rest.join('');
    if (!(await ensureFont(next.family, next.weight, text2))) continue;
    const still = new Set(await missingGlyphs(next, text2));
    const got = rest.filter((c) => !still.has(c));
    for (const c of got) swap.set(c, next);
    if (got.length && !stand) stand = findGoogleFont(next.family)?.label ?? next.family;
    rest = rest.filter((c) => still.has(c));
  }
  for (const c of rest) swap.set(c, null);
  return {
    letters: { face, swap },
    swapped: swapped.filter((c) => !rest.includes(c)),
    stand,
    lost: rest,
    loaded: true,
  };
}
