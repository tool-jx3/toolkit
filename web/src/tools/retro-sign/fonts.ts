/**
 * 招牌的字型：載入、找出字型沒有的字、換成後備字型。
 * 日文字型常缺繁中的字（麵、澡、髮、檯…），瀏覽器會悄悄換字型、粗細還不對，所以自己逐字決定：
 * 缺的字用風格最接近的繁中字型，並且告訴使用者是哪幾個字。
 */
import {
  ensureFont,
  findGoogleFont,
  isLocalFontAvailable,
  missingGlyphs,
  nearestWeight,
} from '@/core/fonts';
import { PEN_FACES } from '@/core/lettering';
import type { FontRef } from './model';
import { type Face, forgetMetrics, type Letters } from './text';

/** 字型最細的字重（平頭粗線照字的中心線寫，越細削得越準） */
const lightest = (family: string, or: number): number =>
  Math.min(...(findGoogleFont(family)?.weights ?? [or]));

export interface FontReport {
  letters: Letters;
  /** 這個字型沒有的字換成哪個後備字型（介面顯示用；照換到的字型分組） */
  swapped: { chars: string; stand: string }[];
  /** 哪個字型都沒有的字：不畫（不出現方框） */
  lost: string[];
  /** 字型有沒有載到；沒有時整個用系統的字型 */
  loaded: boolean;
  /** 專案檔用的電腦字型、上傳字型，這台電腦沒有：先用別的字型畫 */
  absent?: boolean;
  /** 霓虹：筆畫太密、彎不成管子，整個店名改照哪個字型彎（介面顯示用） */
  bent?: string;
  /** 平頭粗線：這個字型太粗，整個店名改照哪個字型的字形寫（介面顯示用） */
  redrawn?: string;
}

/** 霓虹彎不出來時改用的字型：筆畫一樣細、圓頭，最像彎出來的管子 */
export const TUBE_FONT: FontRef = { source: 'google', family: 'Huninn', weight: 400 };

/** 平頭粗線：字型太粗、削不出中心線時改用的字型（細、方正，常用的繁中字都有） */
export const PEN_FONT: FontRef = { source: 'google', ...PEN_FACES[0] };

/**
 * 英文與數字不好讀的字型 → 改用哪個字型畫英數：Yuji Boku 的英數是草寫（BAR 讀不出來），
 * 同系列的 Yuji Syuku 是一般的寫法。
 */
const PLAIN_LATIN: Readonly<Record<string, string>> = { 'Yuji Boku': 'Yuji Syuku' };
const LATIN = /[!-~\u00c0-\u024f\uff01-\uff5e]/;

/**
 * 字型自己的寫法和繁中不一樣的字（2026-12-22 把目錄裡有中日文的字型都畫「麵」「真」看過）：
 * - 只有 Yuji 系列把「麵」畫成「麺」；其他日文字型的「麵」是對的，或是沒有這個字（換字型並列出來）。
 * - 「真」畫成「眞」的是下面這幾個繁中字型。
 */
const NOODLE: readonly string[] = ['Yuji Syuku', 'Yuji Boku'];
const TRUE_OLD: readonly string[] = [
  'Huninn',
  'Bpmf Huninn',
  'LXGW WenKai TC',
  'LXGW WenKai Mono TC',
  'Chocolate Classical Sans',
  'Cactus Classical Serif',
];

/** 字型欄位要說明哪一種寫法；沒有特別的時 null */
export function glyphNote(ref: FontRef): 'noodle' | 'japanese' | 'true' | null {
  if (ref.source !== 'google') return null;
  if (NOODLE.includes(ref.family)) return 'noodle';
  if (TRUE_OLD.includes(ref.family)) return 'true';
  return findGoogleFont(ref.family)?.scripts.includes('jp') ? 'japanese' : null;
}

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

/**
 * 還是沒有的字：思源黑體 → 日文的思源黑體（繁中字型沒有的日文漢字，例如「燗」）→
 * 霞鶩文楷（簡體字，例如「汤」「对」）→ 韓文。
 */
const LAST: readonly Face[] = [
  { family: 'Noto Sans TC', weight: 700, generic: 'sans-serif' },
  { family: 'Noto Sans JP', weight: 700, generic: 'sans-serif' },
  { family: 'LXGW WenKai TC', weight: 700, generic: 'serif' },
  { family: 'Noto Sans KR', weight: 700, generic: 'sans-serif' },
];

/** 電腦字型、上傳字型現在有沒有（專案檔可能是在別的電腦存的） */
async function onThisComputer(ref: FontRef, text: string): Promise<boolean> {
  if (ref.source === 'upload') {
    /* 上傳的字型要先從瀏覽器的儲存空間讀回來 */
    await ensureFont(ref.family, ref.weight, text);
    const plain = (s: string) => s.replace(/^["']|["']$/g, '');
    for (const f of document.fonts) if (plain(f.family) === ref.family) return true;
  }
  return isLocalFontAvailable(ref.family);
}

/** thin：字要重新寫成平頭粗線，全部用最細的字重 */
export async function prepareLetters(
  ref: FontRef,
  text: string,
  thin = false,
): Promise<FontReport> {
  const lean = (f: Face): Face => (thin ? { ...f, weight: lightest(f.family, f.weight) } : f);
  const face = lean(mainFace(ref));
  const chars = [...new Set(Array.from(text.replace(/\s/g, '')))].join('');
  const plain = (loaded: boolean): FontReport => ({
    letters: { face, swap: new Map() },
    swapped: [],
    lost: [],
    loaded,
  });
  if (!chars) return plain(true);
  if (ref.source !== 'google' && !(await onThisComputer(ref, chars))) {
    const other = await prepareLetters(
      { source: 'google', family: LAST[0].family, weight: LAST[0].weight },
      chars,
      thin,
    );
    return { ...other, absent: true, loaded: true };
  }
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
  let rest = (await missingGlyphs(face, chars)).filter((c) => !swap.has(c));
  const swapped: FontReport['swapped'] = [];
  for (const next of rest.length ? [standIn(ref), ...LAST].map(lean) : []) {
    if (!rest.length) break;
    const text2 = rest.join('');
    if (!(await ensureFont(next.family, next.weight, text2))) continue;
    const still = new Set(await missingGlyphs(next, text2));
    const got = rest.filter((c) => !still.has(c));
    if (!got.length) continue;
    for (const c of got) swap.set(c, next);
    const stand = findGoogleFont(next.family)?.label ?? next.family;
    const same = swapped.find((g) => g.stand === stand);
    if (same) same.chars += got.join('');
    else swapped.push({ chars: got.join(''), stand });
    rest = rest.filter((c) => still.has(c));
  }
  for (const c of rest) swap.set(c, null);
  return { letters: { face, swap }, swapped, lost: rest, loaded: true };
}
