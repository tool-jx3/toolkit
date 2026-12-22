/**
 * 密碼的編碼與解碼（純函式，不依賴 React 與畫布；規格 docs/refactor/specs/cipher-maker.md 第 3 節）。
 * 摩斯、點字、豬圈、旗語、凱撒、維吉尼亞、Autokey 的對照與規則參考 puzztool/puzzle-lib（MIT）改寫；
 * 埃特巴什、數字、電話按鍵的「編碼」方向、注音鍵盤、中文電碼、柵欄、換行抄寫、挖洞的格板是本站加的。
 */
import { createRandom } from '@/core/timeline';

export const CIPHERS = [
  'morse',
  'braille',
  'pigpen',
  'semaphore',
  'flags',
  'caesar',
  'atbash',
  'vigenere',
  'autokey',
  'number',
  'phone',
  'zhuyin',
  'telegraph',
  'rail',
  'columns',
  'grille',
] as const;
export type CipherId = (typeof CIPHERS)[number];

export const NUMBER_MODES = ['a1z26', 'dec', 'bin', 'oct', 'hex', 'unicode'] as const;
export type NumberMode = (typeof NUMBER_MODES)[number];

export interface CipherParams {
  cipher: CipherId;
  shift: number;
  key: string;
  numberMode: NumberMode;
  /** 注音鍵盤：注音 → 按鍵，或英數 → 注音 */
  zhuyinMode: 'keys' | 'zhuyin';
  telegraphBook: 'tw' | 'cn';
  rails: number;
  columns: number;
  grilleSize: number;
  filler: string;
  seed: number;
  /** 每幾個字空一格（0＝照明文的詞） */
  group: number;
}

/** 一個單位：明文的一個字（或記號）與它的密文 */
export interface Token {
  /** 明文（數字記號這類沒有對應明文的是空字串） */
  plain: string;
  /** 密文的文字寫法（摩斯「.-」、點字「⠁」、電碼「0001」…） */
  code: string;
  /** 圖形密碼：圖形的代號（畫法在 glyphs.ts） */
  glyph?: string;
}
/** 一個詞；詞與詞之間空一格，lineBreak＝這個詞之後換行 */
export interface Word {
  tokens: Token[];
  lineBreak?: boolean;
}

export interface Grille {
  size: number;
  /** size × size 個字，由左到右、由上到下 */
  cells: string[];
  /** 訊息的字在第幾格（由小到大） */
  holes: number[];
}

export interface Encoded {
  words: Word[];
  /** 可以複製的密文 */
  text: string;
  /** 這個密碼寫不出來的字（去掉重複） */
  unsupported: string[];
  /** 不能產生的原因 */
  error: string | null;
  grille?: Grille;
}

export interface TelegraphBook {
  /** 字 → 4 位數 */
  code(ch: string): string | undefined;
  /** 4 位數 → 字 */
  char(code: string): string | undefined;
}

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const MORSE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  '/': '-..-.',
  '-': '-....-',
  '=': '-...-',
  ':': '---...',
  '@': '.--.-.',
  '!': '-.-.--',
  "'": '.----.',
  '+': '.-.-.',
  '(': '-.--.',
  ')': '-.--.-',
};

/** 點字的點（1～6：左排由上到下 1 2 3、右排 4 5 6） */
export const BRAILLE: Record<string, string> = {
  A: '1',
  B: '12',
  C: '14',
  D: '145',
  E: '15',
  F: '124',
  G: '1245',
  H: '125',
  I: '24',
  J: '245',
  K: '13',
  L: '123',
  M: '134',
  N: '1345',
  O: '135',
  P: '1234',
  Q: '12345',
  R: '1235',
  S: '234',
  T: '2345',
  U: '136',
  V: '1236',
  W: '2456',
  X: '1346',
  Y: '13456',
  Z: '1356',
  ',': '2',
  ';': '23',
  ':': '25',
  '.': '256',
  '!': '235',
  '?': '236',
  "'": '3',
  '-': '36',
};
export const BRAILLE_NUMBER = '3456';
export const brailleChar = (dots: string): string =>
  String.fromCodePoint(0x2800 + [...dots].reduce((m, d) => m | (1 << (Number(d) - 1)), 0));

/** 旗語：兩面旗的方向（N、NE、E、SE、S、SW、W、NW；從看的人的角度） */
export const SEMAPHORE: Record<string, readonly [string, string]> = {
  A: ['SW', 'S'],
  B: ['W', 'S'],
  C: ['NW', 'S'],
  D: ['N', 'S'],
  E: ['S', 'NE'],
  F: ['S', 'E'],
  G: ['S', 'SE'],
  H: ['W', 'SW'],
  I: ['SW', 'NW'],
  J: ['N', 'E'],
  K: ['SW', 'N'],
  L: ['SW', 'NE'],
  M: ['SW', 'E'],
  N: ['SW', 'SE'],
  O: ['W', 'NW'],
  P: ['W', 'N'],
  Q: ['W', 'NE'],
  R: ['W', 'E'],
  S: ['W', 'SE'],
  T: ['NW', 'N'],
  U: ['NW', 'NE'],
  V: ['N', 'SE'],
  W: ['NE', 'E'],
  X: ['NE', 'SE'],
  Y: ['NW', 'E'],
  Z: ['E', 'SE'],
};
export const SEMAPHORE_NUMBER: readonly [string, string] = ['N', 'NE'];
/** 數字借用 A～I、K（前面先打數字記號） */
const SEMAPHORE_DIGIT = 'KABCDEFGHI';
/** 點字的數字借用 A～J（0＝J） */
const BRAILLE_DIGIT = 'JABCDEFGHI';

/** 電話按鍵：第幾鍵按幾下 */
const KEYPAD: Record<string, string> = {
  2: 'ABC',
  3: 'DEF',
  4: 'GHI',
  5: 'JKL',
  6: 'MNO',
  7: 'PQRS',
  8: 'TUV',
  9: 'WXYZ',
};
export const PHONE: Record<string, string> = Object.fromEntries(
  Object.entries(KEYPAD).flatMap(([k, cs]) => [...cs].map((c, i) => [c, k.repeat(i + 1)])),
);

/** 標準（大千式）注音鍵盤 */
export const ZHUYIN_KEYS: Record<string, string> = {
  ㄅ: '1',
  ㄆ: 'q',
  ㄇ: 'a',
  ㄈ: 'z',
  ㄉ: '2',
  ㄊ: 'w',
  ㄋ: 's',
  ㄌ: 'x',
  ㄍ: 'e',
  ㄎ: 'd',
  ㄏ: 'c',
  ㄐ: 'r',
  ㄑ: 'f',
  ㄒ: 'v',
  ㄓ: '5',
  ㄔ: 't',
  ㄕ: 'g',
  ㄖ: 'b',
  ㄗ: 'y',
  ㄘ: 'h',
  ㄙ: 'n',
  ㄧ: 'u',
  ㄨ: 'j',
  ㄩ: 'm',
  ㄚ: '8',
  ㄛ: 'i',
  ㄜ: 'k',
  ㄝ: ',',
  ㄞ: '9',
  ㄟ: 'o',
  ㄠ: 'l',
  ㄡ: '.',
  ㄢ: '0',
  ㄣ: 'p',
  ㄤ: ';',
  ㄥ: '/',
  ㄦ: '-',
  ˇ: '3',
  ˋ: '4',
  ˊ: '6',
  '˙': '7',
};
export const KEY_ZHUYIN: Record<string, string> = Object.fromEntries(
  Object.entries(ZHUYIN_KEYS).map(([z, k]) => [k, z]),
);

const mod26 = (n: number): number => ((n % 26) + 26) % 26;
const at = (c: string): number => c.charCodeAt(0) - 65;
const isLetter = (c: string): boolean => c >= 'A' && c <= 'Z';
export const keyLetters = (key: string): string =>
  key
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');

/** 明文整理：全形英數轉半形、換行統一；需要字母的密碼轉大寫 */
export function normalizePlain(text: string, upper = true): string {
  const t = text
    .normalize('NFKC')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
  return upper ? t.toUpperCase() : t;
}

/** 維吉尼亞與 Autokey（dir：1 加密、-1 解密） */
function polyalphabetic(text: string, key: string, auto: boolean, dir: 1 | -1): string {
  const stream = [...key];
  let i = 0;
  let out = '';
  for (const c of text) {
    if (!isLetter(c)) {
      out += c;
      continue;
    }
    const k = at(auto ? (stream[i] as string) : (key[i % key.length] as string));
    const r = String.fromCharCode(65 + mod26(at(c) + dir * k));
    if (auto) stream.push(dir === 1 ? c : r);
    out += r;
    i++;
  }
  return out;
}

/** 字母代換（凱撒、埃特巴什、維吉尼亞、Autokey）：不是字母的照原樣 */
export function substitute(text: string, p: CipherParams, dir: 1 | -1): string {
  switch (p.cipher) {
    case 'caesar':
      return text.replace(/[A-Z]/g, (c) => String.fromCharCode(65 + mod26(at(c) + dir * p.shift)));
    case 'atbash':
      return text.replace(/[A-Z]/g, (c) => String.fromCharCode(90 - at(c)));
    default:
      return polyalphabetic(text, keyLetters(p.key), p.cipher === 'autokey', dir);
  }
}

/* ---------- 排字的順序（中文也能用） ---------- */

/** 柵欄：第 i 個字在第幾道 */
export function railOrder(length: number, rails: number): number[] {
  const rows: number[][] = Array.from({ length: rails }, () => []);
  const period = Math.max(1, 2 * (rails - 1));
  for (let i = 0; i < length; i++) {
    const m = i % period;
    (rows[m < rails ? m : period - m] as number[]).push(i);
  }
  return rows.flat();
}

/** 換行抄寫：橫著寫滿每行 columns 個字，再一行一行直著讀；有鑰匙字時依字母順序決定先讀哪一行 */
export function columnOrder(length: number, columns: number, key = ''): number[] {
  const letters = [...key];
  const cols = Array.from({ length: columns }, (_, i) => i);
  if (letters.length === columns)
    cols.sort((a, b) => (letters[a] as string).localeCompare(letters[b] as string, 'en') || a - b);
  const out: number[] = [];
  for (const c of cols) for (let i = c; i < length; i += columns) out.push(i);
  return out;
}

export const columnCount = (p: CipherParams): number => keyLetters(p.key).length || p.columns;

const unorder = (chars: readonly string[], order: readonly number[]): string => {
  const out: string[] = [];
  order.forEach((src, i) => {
    out[src] = chars[i] as string;
  });
  return out.join('');
};

/* ---------- 挖洞的格板 ---------- */

export function buildGrille(message: readonly string[], p: CipherParams): Grille {
  const size = p.grilleSize;
  const rnd = createRandom(`grille:${p.seed}:${size}`);
  const total = size * size;
  const pool = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = rnd.int(0, i);
    [pool[i], pool[j]] = [pool[j] as number, pool[i] as number];
  }
  const holes = pool.slice(0, message.length).sort((a, b) => a - b);
  const filler = [...p.filler.replace(/\s/g, '')];
  const cells = Array.from({ length: total }, () => rnd.pick(filler.length ? filler : ['口']));
  holes.forEach((h, i) => {
    cells[h] = message[i] as string;
  });
  return { size, cells, holes };
}

/* ---------- 編碼 ---------- */

type One = (ch: string) => Token[] | null;

function encoderOf(p: CipherParams, book: TelegraphBook | null): One {
  let digits = false;
  /* 點字、旗語：一串數字前面加一個數字記號；數字後面接字母時點字空一個字、旗語打字母記號（J） */
  const withDigits =
    (table: string, mark: Token, letter: (c: string) => Token | null, back?: Token): One =>
    (c) => {
      if (/[0-9]/.test(c)) {
        const t = letter(table[Number(c)] as string);
        if (!t) return null;
        const out = digits ? [{ ...t, plain: c }] : [mark, { ...t, plain: c }];
        digits = true;
        return out;
      }
      const t = letter(c);
      const out = t ? (digits && back && isLetter(c) ? [back, t] : [t]) : null;
      digits = false;
      return out;
    };
  switch (p.cipher) {
    case 'morse':
      return (c) => (MORSE[c] ? [{ plain: c, code: MORSE[c], glyph: MORSE[c] }] : null);
    case 'braille': {
      const one = (c: string): Token | null =>
        BRAILLE[c] ? { plain: c, code: brailleChar(BRAILLE[c]), glyph: BRAILLE[c] } : null;
      return withDigits(
        BRAILLE_DIGIT,
        { plain: '', code: brailleChar(BRAILLE_NUMBER), glyph: BRAILLE_NUMBER },
        one,
        /* 第 5、6 點：後面是字母 */
        { plain: '', code: brailleChar('56'), glyph: '56' },
      );
    }
    case 'semaphore': {
      const one = (c: string): Token | null =>
        SEMAPHORE[c]
          ? { plain: c, code: SEMAPHORE[c].join('+'), glyph: SEMAPHORE[c].join('+') }
          : null;
      const num = SEMAPHORE_NUMBER.join('+');
      return withDigits(SEMAPHORE_DIGIT, { plain: '', code: num, glyph: num }, one, {
        ...(one('J') as Token),
        plain: '',
      });
    }
    case 'pigpen':
    case 'flags':
      return (c) => (isLetter(c) ? [{ plain: c, code: c, glyph: c }] : null);
    case 'number':
      return (c) => {
        const cp = c.codePointAt(0) as number;
        const code = numberCode(c, cp, p.numberMode);
        return code ? [{ plain: c, code }] : null;
      };
    case 'phone':
      return (c) => (PHONE[c] ? [{ plain: c, code: PHONE[c] }] : null);
    case 'zhuyin':
      return (c) => {
        const code = p.zhuyinMode === 'keys' ? ZHUYIN_KEYS[c] : KEY_ZHUYIN[c.toLowerCase()];
        return code ? [{ plain: c, code }] : null;
      };
    case 'telegraph':
      return (c) => {
        const code = book?.code(c);
        return code ? [{ plain: c, code }] : null;
      };
    default:
      return (c) => [{ plain: c, code: c }];
  }
}

function numberCode(c: string, cp: number, mode: NumberMode): string | null {
  if (mode === 'a1z26') return isLetter(c) ? String(at(c) + 1) : null;
  if (mode === 'unicode') return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
  if (cp < 33 || cp > 126) return null;
  if (mode === 'dec') return String(cp);
  if (mode === 'bin') return cp.toString(2).padStart(8, '0');
  if (mode === 'oct') return cp.toString(8).padStart(3, '0');
  return cp.toString(16).toUpperCase().padStart(2, '0');
}

/** 哪些密碼先把明文轉大寫 */
export const usesUpper = (p: Pick<CipherParams, 'cipher' | 'numberMode'>): boolean =>
  [
    'morse',
    'braille',
    'pigpen',
    'semaphore',
    'flags',
    'caesar',
    'atbash',
    'vigenere',
    'autokey',
    'phone',
  ].includes(p.cipher) ||
  (p.cipher === 'number' && p.numberMode === 'a1z26');

/** 能不能改成固定字數一組（點字與旗語有數字記號，拆開會讀錯） */
export const canGroup = (c: CipherId): boolean =>
  !['morse', 'braille', 'semaphore', 'grille', 'zhuyin'].includes(c);

function regroup(words: Word[], p: CipherParams): Word[] {
  if (!p.group || !canGroup(p.cipher)) return words;
  const all = words.flatMap((w) => w.tokens);
  const out: Word[] = [];
  for (let i = 0; i < all.length; i += p.group) out.push({ tokens: all.slice(i, i + p.group) });
  return out;
}

function joinWords(words: readonly Word[], p: CipherParams): string {
  const inWord = isSpaced(p) ? ' ' : '';
  const gap = p.cipher === 'morse' ? ' / ' : isSpaced(p) ? '   ' : ' ';
  return words
    .map((w, i) => {
      const end = i === words.length - 1 ? '' : w.lineBreak ? '\n' : gap;
      return w.tokens.map((t) => t.code).join(inWord) + end;
    })
    .join('');
}

const isTransposition = (c: CipherId): boolean => c === 'rail' || c === 'columns' || c === 'grille';
/** 密文的單位之間要空開（一個字的密文不只一個字） */
export const isSpaced = (p: Pick<CipherParams, 'cipher'>): boolean =>
  ['morse', 'semaphore', 'number', 'phone', 'telegraph'].includes(p.cipher);

const fail = (error: string): Encoded => ({ words: [], text: '', unsupported: [], error });

export function encode(plain: string, p: CipherParams, book: TelegraphBook | null = null): Encoded {
  const text = normalizePlain(plain, usesUpper(p));
  if (!text) return fail('還沒有明文。');
  if (p.cipher === 'telegraph' && !book) return fail('正在讀取電碼本…');
  if ((p.cipher === 'vigenere' || p.cipher === 'autokey') && !keyLetters(p.key))
    return fail('這個密碼需要鑰匙字（英文字母）。');

  if (isTransposition(p.cipher)) {
    const chars = [...text.replace(/\s/g, '')];
    if (p.cipher === 'grille') {
      const max = Math.floor((p.grilleSize * p.grilleSize) / 2);
      if (chars.length > max)
        return fail(
          `${p.grilleSize} × ${p.grilleSize} 的格板最多藏 ${max} 個字，現在有 ${chars.length} 個。`,
        );
      const grille = buildGrille(chars, p);
      const rows = Array.from({ length: grille.size }, (_, r) =>
        grille.cells.slice(r * grille.size, (r + 1) * grille.size).join(''),
      );
      return { words: [], text: rows.join('\n'), unsupported: [], error: null, grille };
    }
    const order =
      p.cipher === 'rail'
        ? railOrder(chars.length, p.rails)
        : columnOrder(chars.length, columnCount(p), keyLetters(p.key));
    const tokens = order.map((i) => ({ plain: String(i + 1), code: chars[i] as string }));
    const words = regroup([{ tokens }], p);
    return { words, text: joinWords(words, p), unsupported: [], error: null };
  }

  const unsupported = new Set<string>();
  const words: Word[] = [];
  const replaced = ['caesar', 'atbash', 'vigenere', 'autokey'].includes(p.cipher)
    ? substitute(text, p, 1)
    : null;
  const out = replaced ? [...replaced] : null;
  const one = encoderOf(p, book);
  let tokens: Token[] = [];
  const flush = (lineBreak: boolean) => {
    if (tokens.length) words.push({ tokens, lineBreak });
    else if (lineBreak && words.length) (words[words.length - 1] as Word).lineBreak = true;
    tokens = [];
  };
  [...text].forEach((c, i) => {
    if (c === ' ' || c === '\n') {
      flush(c === '\n');
      /* 空一格之後數字要重新打記號 */
      one(' ');
      return;
    }
    const t = out ? [{ plain: c, code: out[i] as string }] : one(c);
    if (t) tokens.push(...t);
    else unsupported.add(c);
  });
  flush(false);
  if (!words.length)
    return { ...fail('明文裡沒有這個密碼寫得出來的字。'), unsupported: [...unsupported] };
  const grouped = regroup(words, p);
  return {
    words: grouped,
    text: joinWords(grouped, p),
    unsupported: [...unsupported],
    error: null,
  };
}

/* ---------- 解碼（產生後照密文解一次，確認和明文相同） ---------- */

const invert = (t: Record<string, string>): Map<string, string> =>
  new Map(Object.entries(t).map(([k, v]) => [v, k]));

function tokenDecoder(p: CipherParams, book: TelegraphBook | null): (t: Token) => string | null {
  let digits = false;
  const signed =
    (table: Map<string, string>, mark: string, back: string, digit: string) => (t: Token) => {
      const g = t.glyph as string;
      if (g === mark) {
        digits = true;
        return '';
      }
      if (g === back && digits) {
        digits = false;
        return '';
      }
      const c = table.get(g);
      if (!c) return null;
      if (!digits) return c;
      const n = digit.indexOf(c);
      if (n < 0) digits = false;
      return n < 0 ? c : String(n);
    };
  switch (p.cipher) {
    case 'morse': {
      const m = invert(MORSE);
      return (t) => m.get(t.code) ?? null;
    }
    case 'braille':
      return signed(invert(BRAILLE), BRAILLE_NUMBER, '56', BRAILLE_DIGIT);
    case 'semaphore': {
      const m = new Map(Object.entries(SEMAPHORE).map(([k, v]) => [v.join('+'), k]));
      return signed(
        m,
        SEMAPHORE_NUMBER.join('+'),
        (SEMAPHORE.J as readonly string[]).join('+'),
        SEMAPHORE_DIGIT,
      );
    }
    case 'pigpen':
    case 'flags':
      return (t) => t.glyph ?? null;
    case 'number': {
      const base = { dec: 10, bin: 2, oct: 8, hex: 16, unicode: 16, a1z26: 10 }[p.numberMode];
      return (t) => {
        const n = Number.parseInt(t.code.replace('U+', ''), base);
        return p.numberMode === 'a1z26' ? (LETTERS[n - 1] ?? null) : String.fromCodePoint(n);
      };
    }
    case 'phone': {
      const m = invert(PHONE);
      return (t) => m.get(t.code) ?? null;
    }
    case 'zhuyin': {
      const m = new Map(Object.entries(p.zhuyinMode === 'keys' ? KEY_ZHUYIN : ZHUYIN_KEYS));
      return (t) => m.get(t.code) ?? null;
    }
    case 'telegraph':
      return (t) => book?.char(t.code) ?? null;
    default:
      return (t) => t.code;
  }
}

/** 只看密文與設定解回明文（空白不計） */
export function decode(e: Encoded, p: CipherParams, book: TelegraphBook | null = null): string {
  if (e.grille) return e.grille.holes.map((h) => (e.grille as Grille).cells[h]).join('');
  const chars = e.words.flatMap((w) => w.tokens.map((t) => t.code));
  if (p.cipher === 'rail') return unorder(chars, railOrder(chars.length, p.rails));
  if (p.cipher === 'columns')
    return unorder(chars, columnOrder(chars.length, columnCount(p), keyLetters(p.key)));
  if (['caesar', 'atbash', 'vigenere', 'autokey'].includes(p.cipher))
    return substitute(chars.join(''), p, -1);
  /* 數字記號的效力只到這個詞的最後：每個詞重新開始 */
  return e.words
    .map((w) => {
      const one = tokenDecoder(p, book);
      return w.tokens.map((t) => one(t) ?? '�').join('');
    })
    .join('');
}

/** 明文裡寫得出來的字（檢查用；空白不計） */
export function expectedPlain(
  plain: string,
  p: CipherParams,
  unsupported: readonly string[],
): string {
  const skip = new Set(unsupported);
  return [...normalizePlain(plain, usesUpper(p)).replace(/\s/g, '')]
    .filter((c) => !skip.has(c))
    .join('');
}

export function verify(
  plain: string,
  p: CipherParams,
  e: Encoded,
  book: TelegraphBook | null = null,
): boolean {
  if (e.error) return false;
  const want = expectedPlain(plain, p, e.unsupported);
  const got = decode(e, p, book);
  return p.cipher === 'zhuyin' && p.zhuyinMode === 'zhuyin'
    ? got === want.toLowerCase()
    : got === want;
}
