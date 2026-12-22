import { describe, expect, it } from 'vitest';
import {
  BRAILLE,
  CIPHERS,
  type CipherParams,
  columnOrder,
  encode,
  MORSE,
  NUMBER_MODES,
  PHONE,
  railOrder,
  SEMAPHORE,
  verify,
  ZHUYIN_KEYS,
} from '@/tools/cipher-maker/ciphers';
import { initialDoc, normalizeDoc, SAMPLES } from '@/tools/cipher-maker/model';
import { composePicture } from '@/tools/cipher-maker/picture';
import { gmText, hintsOf } from '@/tools/cipher-maker/strings';
import { loadBook } from '@/tools/cipher-maker/telegraph';

const P = (o: Partial<CipherParams>): CipherParams => ({ ...initialDoc().params, ...o });
const text = (plain: string, o: Partial<CipherParams>) => encode(plain, P(o)).text;

describe('對照表', () => {
  it('每個密文只對到一個字', () => {
    for (const t of [MORSE, BRAILLE, PHONE, ZHUYIN_KEYS])
      expect(new Set(Object.values(t)).size).toBe(Object.keys(t).length);
    expect(new Set(Object.values(SEMAPHORE).map((v) => [...v].sort().join())).size).toBe(26);
    expect(Object.keys(ZHUYIN_KEYS)).toHaveLength(41);
  });
});

describe('已知答案', () => {
  it('摩斯、凱撒、埃特巴什、維吉尼亞、Autokey', () => {
    expect(text('SOS 1', { cipher: 'morse' })).toBe('... --- ... / .----');
    expect(text('Hello, World', { cipher: 'caesar', shift: 3 })).toBe('KHOOR, ZRUOG');
    expect(text('ATBASH', { cipher: 'atbash' })).toBe('ZGYZHS');
    expect(text('ATTACKATDAWN', { cipher: 'vigenere', key: 'LEMON' })).toBe('LXFOPVEFRNHR');
    expect(text('ATTACKATDAWN', { cipher: 'autokey', key: 'QUEENLY' })).toBe('QNXEPVYTWTWP');
  });
  it('數字、電話、注音鍵盤', () => {
    expect(text('ABZ', { cipher: 'number', numberMode: 'a1z26' })).toBe('1 2 26');
    expect(text('Az', { cipher: 'number', numberMode: 'bin' })).toBe('01000001 01111010');
    expect(text('Az', { cipher: 'number', numberMode: 'hex' })).toBe('41 7A');
    expect(text('A', { cipher: 'number', numberMode: 'oct' })).toBe('101');
    expect(text('門', { cipher: 'number', numberMode: 'unicode' })).toBe('U+9580');
    expect(text('CAB', { cipher: 'phone' })).toBe('222 2 22');
    expect(text('ㄋㄧˇ ㄏㄠˇ', { cipher: 'zhuyin' })).toBe('su3 cl3');
    expect(text('su3', { cipher: 'zhuyin', zhuyinMode: 'zhuyin' })).toBe('ㄋㄧˇ');
  });
  it('點字的數字記號', () => {
    expect(text('B2', { cipher: 'braille' })).toBe('⠃⠼⠃');
    /* 數字後面接字母要打字母記號 */
    expect(text('2B', { cipher: 'braille' })).toBe('⠼⠃⠰⠃');
  });
  it('柵欄與換行抄寫', () => {
    expect(text('WE ARE DISCOVERED FLEE AT ONCE', { cipher: 'rail', rails: 3, key: '' })).toBe(
      'WECRLTEERDSOEEFEAOCAIVDEN',
    );
    expect(text('WE ARE DISCOVERED FLEE AT ONCE', { cipher: 'columns', key: 'ZEBRAS' })).toBe(
      'EVLNACDTESEAROFODEECWIREE',
    );
    expect(railOrder(5, 2)).toEqual([0, 2, 4, 1, 3]);
    expect(columnOrder(5, 2)).toEqual([0, 2, 4, 1, 3]);
  });
  it('中文電碼', async () => {
    const tw = await loadBook('tw');
    const cn = await loadBook('cn');
    expect(encode('中文', P({ cipher: 'telegraph' }), tw).text).toBe('0022 2429');
    expect(cn.code('中')).toBe('0022');
    expect(encode('中', P({ cipher: 'telegraph' })).error).toContain('讀取');
  });
});

describe('每一種密碼都解得回來', () => {
  const plain: Partial<Record<(typeof CIPHERS)[number], string>> = {
    zhuyin: 'ㄐㄧㄡˋ ㄨㄛˇ',
    telegraph: '午夜在碼頭見',
    rail: '不要相信那個管家，他說謊',
    columns: '不要相信那個管家，他說謊',
    grille: '別相信管家',
  };
  for (const cipher of CIPHERS)
    it(cipher, async () => {
      const book = cipher === 'telegraph' ? await loadBook('tw') : null;
      for (const group of [0, 5])
        for (const key of ['ARKHAM', '']) {
          const p = P({ cipher, group, key });
          const t = plain[cipher] ?? 'Meet me at 10 TEN, J5J k2\nroom 303B';
          const e = encode(t, p, book);
          if ((cipher === 'vigenere' || cipher === 'autokey') && !key) {
            expect(e.error).toContain('鑰匙字');
            continue;
          }
          expect(e.error).toBeNull();
          expect(verify(t, p, e, book)).toBe(true);
        }
    });
  it('數字的每種編法', () => {
    for (const numberMode of NUMBER_MODES) {
      const p = P({ cipher: 'number', numberMode });
      expect(verify('Room 303, B!', p, encode('Room 303, B!', p))).toBe(true);
    }
  });
  it('寫不出來的字列出來，格板放不下時說明', () => {
    expect(encode('A中B', P({ cipher: 'pigpen' })).unsupported).toEqual(['中']);
    expect(encode('中', P({ cipher: 'pigpen' })).error).toContain('寫得出來');
    expect(encode('一二三四五六七八九', P({ cipher: 'grille', grilleSize: 4 })).error).toContain(
      '最多藏 8',
    );
    expect(encode('  ', P({})).error).toContain('明文');
  });
  it('格板：同一個種子一樣，字依讀的順序放', () => {
    const p = P({ cipher: 'grille', seed: 9 });
    const a = encode('別相信管家', p);
    expect(encode('別相信管家', p)).toEqual(a);
    expect(a.grille?.holes).toEqual([...(a.grille?.holes ?? [])].sort((x, y) => x - y));
    expect(encode('別相信管家', { ...p, seed: 10 }).text).not.toBe(a.text);
  });
});

describe('圖與文字', () => {
  it('範例都做得出三張圖、提示與主持人資料', async () => {
    const book = await loadBook('tw');
    for (const s of SAMPLES) {
      const d = normalizeDoc({
        ...initialDoc(),
        ...s,
        params: { ...initialDoc().params, ...s.params, cipher: s.cipher },
      });
      const e = encode(d.plain, d.params, book);
      expect(e.error).toBeNull();
      expect(verify(d.plain, d.params, e, book)).toBe(true);
      for (const kind of ['puzzle', 'solution', 'key'] as const) {
        const pic = composePicture(d, e, kind, book);
        expect(pic.width).toBe(d.width);
        expect(pic.height).toBeGreaterThan(150);
        expect(JSON.stringify(pic)).not.toMatch(/NaN|null/);
      }
      expect(hintsOf(d, e)).toHaveLength(3);
      expect(gmText(d, e)).toContain(e.text);
    }
  });
  it('讀回壞掉的資料時補上預設', () => {
    const d = normalizeDoc({ size: 9999, params: { cipher: 'nope', rails: -3 }, paper: 'red' });
    expect(d.size).toBe(240);
    expect(d.params.cipher).toBe('pigpen');
    expect(d.params.rails).toBe(2);
    expect(d.paper).toBe(initialDoc().paper);
    expect(normalizeDoc(null)).toEqual(initialDoc());
  });
});
