import { type CipherId, columnCount, type Encoded, keyLetters, normalizePlain } from './ciphers';
import type { CipherDoc } from './model';

export interface CipherInfo {
  name: string;
  /** 選單第二行 */
  desc: string;
  /** 能放什麼字 */
  accepts: string;
}

export const CIPHER_INFO: Record<CipherId, CipherInfo> = {
  morse: { name: '摩斯電碼', desc: '點與劃', accepts: '英文、數字與常用標點。' },
  braille: { name: '點字', desc: '六個點的英文點字', accepts: '英文、數字與常用標點。' },
  pigpen: { name: '豬圈密碼', desc: '井字與 X 形的格子（共濟會密碼）', accepts: '只有英文字母。' },
  semaphore: { name: '旗語', desc: '拿兩面旗的人', accepts: '英文與數字。' },
  flags: { name: '國際信號旗', desc: '船上掛的彩色旗', accepts: '只有英文字母。' },
  caesar: {
    name: '凱撒密碼',
    desc: '字母往後移幾格',
    accepts: '英文字母會換掉，其他字照原樣留著。',
  },
  atbash: {
    name: '埃特巴什密碼',
    desc: 'A 換 Z、B 換 Y，頭尾對調',
    accepts: '英文字母會換掉，其他字照原樣留著。',
  },
  vigenere: {
    name: '維吉尼亞密碼',
    desc: '用鑰匙字決定每個字母移幾格',
    accepts: '英文字母會換掉，其他字照原樣留著。',
  },
  autokey: {
    name: '自動鑰匙密碼',
    desc: '鑰匙字用完後接著用明文當鑰匙',
    accepts: '英文字母會換掉，其他字照原樣留著。',
  },
  number: {
    name: '數字編碼',
    desc: 'A＝1、二進位、十六進位…',
    accepts: '「A＝1」只有英文字母；Unicode 什麼字都可以；其他是英數與半形標點。',
  },
  phone: { name: '電話按鍵', desc: '按三下 2 是 C', accepts: '只有英文字母。' },
  zhuyin: {
    name: '注音鍵盤',
    desc: '忘了切換輸入法打出來的字',
    accepts: '注音符號與聲調（ㄋㄧˇ ㄏㄠˇ），或反過來用英文與數字。',
  },
  telegraph: { name: '中文電碼', desc: '每個中文字 4 個數字', accepts: '電碼本裡的中文字。' },
  rail: { name: '柵欄密碼', desc: '上下折返寫，再一排一排抄', accepts: '什麼字都可以，中文也行。' },
  columns: { name: '換行抄寫', desc: '橫著寫、直著抄', accepts: '什麼字都可以，中文也行。' },
  grille: {
    name: '挖洞的格板',
    desc: '蓋上格板才讀得出來的信',
    accepts: '什麼字都可以，中文最適合。',
  },
};

export const CIPHER_GROUPS: readonly { label: string; ids: readonly CipherId[] }[] = [
  { label: '畫成符號', ids: ['pigpen', 'morse', 'braille', 'semaphore', 'flags'] },
  { label: '中文', ids: ['zhuyin', 'telegraph', 'grille', 'columns', 'rail'] },
  { label: '換掉字母', ids: ['caesar', 'atbash', 'vigenere', 'autokey'] },
  { label: '換成數字', ids: ['number', 'phone'] },
];

export const NUMBER_LABELS = {
  a1z26: 'A＝1、B＝2…',
  dec: 'ASCII 十進位',
  bin: 'ASCII 二進位',
  oct: 'ASCII 八進位',
  hex: 'ASCII 十六進位',
  unicode: 'Unicode 編號',
} as const;

/** 三層提示：由淺到深，KP 依玩家卡住的程度給 */
export function hintsOf(d: CipherDoc, e: Encoded): [string, string, string] {
  const p = d.params;
  const first = normalizePlain(d.plain, false).replace(/\s/g, '').slice(0, 2);
  const last = `前兩個字是「${[...first].join('')}」。`;
  const key = keyLetters(p.key);
  switch (p.cipher) {
    case 'morse':
      return [
        '短的和長的，像是聲音或燈光的節奏。',
        '這是摩斯電碼，斜線或較寬的空白是詞的分隔。',
        last,
      ];
    case 'braille':
      return [
        '用手指摸摸看。',
        '這是英文點字，每 6 個點的位置是一個字；第一格是「數字」記號時，後面是數字。',
        last,
      ];
    case 'pigpen':
      return [
        '每個符號都是一個大圖形切下來的一格。',
        '畫兩個井字和兩個 X，把 A 到 Z 依序填進去；後面那兩個圖形多一個點。',
        last,
      ];
    case 'semaphore':
      return [
        '看手臂的方向，不是看旗子的顏色。',
        '這是旗語，兩面旗的角度合起來是一個英文字母。',
        last,
      ];
    case 'flags':
      return ['想想港口和船。', '這是國際信號旗，每一面旗代表一個英文字母。', last];
    case 'caesar':
      return ['每個字母都離真正的字母一樣遠。', `把每個字母往前移 ${p.shift} 格。`, last];
    case 'atbash':
      return ['第一個就是最後一個。', '把字母表倒過來對照：A 是 Z，B 是 Y。', last];
    case 'vigenere':
      return [
        '同一個字母每次換成的字母不一樣，它需要一個鑰匙字。',
        `鑰匙字是「${key}」，重複寫在密文上面，用字母方陣查。`,
        last,
      ];
    case 'autokey':
      return [
        '它需要一個鑰匙字，但鑰匙字只用一次。',
        `鑰匙字是「${key}」，用完後把解出來的字接在鑰匙後面繼續用。`,
        last,
      ];
    case 'number':
      return p.numberMode === 'a1z26'
        ? ['最大的數字不會超過 26。', '數字是英文字母在字母表裡的順序。', last]
        : [
            '這是電腦看得懂的寫法。',
            `每一組是一個字的編號（${NUMBER_LABELS[p.numberMode]}），查編碼表。`,
            last,
          ];
    case 'phone':
      return [
        '同一個數字最多重複 4 次，而且沒有 1 和 0。',
        '看電話按鍵上的英文字母，重複幾次就是那個鍵的第幾個字母。',
        last,
      ];
    case 'zhuyin':
      return p.zhuyinMode === 'keys'
        ? ['打字的人不是在寫英文。', '他忘了切換輸入法：看鍵盤上每個鍵印的注音。', last]
        : ['這些注音拼不出任何字。', '他忘了切換輸入法：看鍵盤上每個注音對應的英文鍵。', last];
    case 'telegraph':
      return [
        '每一組都剛好 4 個數字，像是以前電報局會用的東西。',
        '找一本中文電碼本，每 4 個數字是一個中文字。',
        last,
      ];
    case 'rail':
      return [
        '字都對，只是順序不對。',
        `畫 ${p.rails} 條橫線，先把字照上下折返的位置排好，再沿著折線讀。`,
        last,
      ];
    case 'columns':
      return key
        ? [
            '字都對，只是順序不對，而且它需要一個鑰匙字。',
            `鑰匙字是「${key}」：照字母順序一行一行直著填，再橫著讀。`,
            last,
          ]
        : ['字都對，只是順序不對。', `畫一張一排 ${columnCount(p)} 格的表，直著填、橫著讀。`, last];
    case 'grille':
      return [
        '這封信讀起來怪怪的，好像混進了多餘的字。',
        `需要一張挖了 ${e.grille?.holes.length ?? 0} 個洞的紙，蓋在信上，左上角的三角形對齊。`,
        last,
      ];
  }
}

export function gmText(d: CipherDoc, e: Encoded): string {
  const p = d.params;
  const info = CIPHER_INFO[p.cipher];
  const lines = [`密碼：${info.name}`];
  if (p.cipher === 'caesar') lines.push(`位移：${p.shift}`);
  if (p.cipher === 'vigenere' || p.cipher === 'autokey') lines.push(`鑰匙字：${keyLetters(p.key)}`);
  if (p.cipher === 'columns')
    lines.push(keyLetters(p.key) ? `鑰匙字：${keyLetters(p.key)}` : `每排字數：${p.columns}`);
  if (p.cipher === 'rail') lines.push(`幾條線：${p.rails}`);
  if (p.cipher === 'number') lines.push(`編法：${NUMBER_LABELS[p.numberMode]}`);
  if (p.cipher === 'telegraph')
    lines.push(`電碼本：${p.telegraphBook === 'tw' ? '台灣' : '中國大陸'}`);
  lines.push('', '明文：', d.plain.trim(), '', '密文：', e.text, '', '提示（由淺到深）：');
  for (const [i, h] of hintsOf(d, e).entries()) lines.push(`${i + 1}. ${h}`);
  return `${lines.join('\n')}\n`;
}
