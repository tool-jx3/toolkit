/** 編譯器的英文訊息 → 看得懂的中文；不認得的附上原文 */
export interface Problem {
  /** 第幾行（1 起算）；0＝不知道 */
  line: number;
  serious: boolean;
  text: string;
}
const RULES: readonly [RegExp, string][] = [
  [
    /target not found: '?(?:->\s*)?([^']+?)'?\.? Did you mean '(?:->\s*)?([^']+)'/i,
    '找不到「$1」這一節。是不是要寫「$2」？',
  ],
  [/target not found: '?(?:->\s*)?([^'\n]+?)'?\.?$/i, '找不到「$1」這一節，名字可能打錯了。'],
  [
    /Apparent loose end/i,
    '走到這裡就沒有路了。加一個選項、用「-> 節的名字」接下去，或寫「-> END」結束。',
  ],
  [
    /ran out of content/i,
    '走到這裡就沒有路了。加一個選項、用「-> 節的名字」接下去，或寫「-> END」結束。',
  ],
  [/Unresolved variable: '?([^\s'.]+)/i, '沒有「$1」這個變數。先在最上面寫「VAR $1 = 0」。'],
  [
    /Variable could not be found to assign to: '?([^\s'.]+)/i,
    '沒有「$1」這個變數。先在最上面寫「VAR $1 = 0」。',
  ],
  [
    /No variable (?:called|named) '?([^\s'.]+)/i,
    '沒有「$1」這個變數。先在最上面寫「VAR $1 = 0」。',
  ],
  [
    /name has already been used|already (?:been )?declared|Duplicate/i,
    '這個名字用過兩次了，換一個。',
  ],
  [/reserved keyword/i, '這個名字是 ink 保留的字，換一個。'],
  [/because it's a built in function/i, '這個名字是 ink 內建的函式，換一個。'],
  [/Expected closing '?\)/i, '少了右邊的括號「)」。'],
  [
    /Expected .*but saw end of (line|file|input)/i,
    '這一行還沒寫完，常常是少了右邊的「}」或「]」。',
  ],
  [
    /Expected (?:some kind of )?(?:logic|expression|content).*but saw/i,
    '大括號或「~」後面的寫法看不懂。',
  ],
  [/Can't use increment\/decrement here/i, '「++」「--」要寫在「~」開頭的那一行。'],
  [/Blank choice/i, '這個選項沒有寫字。'],
  [/Choice is completely empty/i, '這個選項沒有寫字。'],
  [/Empty diverts/i, '箭頭後面沒有寫要去哪一節。'],
  [/String expressions cannot contain diverts/i, '引號裡面不能有箭頭「->」。'],
  [
    /Failed to load: '([^']+)'|INCLUDE|FileHandler/i,
    '這裡不能用 INCLUDE 讀別的檔案，把內容貼進來。',
  ],
  [/should not have return statement outside/i, '「return」只能寫在函式裡。'],
  [
    /Function(?:s)? (?:may not|cannot|can't)|not allowed.*function/i,
    '函式裡不能有選項、箭頭或小節。',
  ],
  [/infinite|too many (?:steps|times)/i, '這裡一直繞圈停不下來：至少要有一個選項或一個出口。'],
];
export function translate(message: string): Problem {
  const m =
    /^(?:RUNTIME )?(ERROR|WARNING|TODO)(?:\s+in)?:?\s*(?:'[^']*'\s*)?(?:line (\d+):\s*)?([\s\S]*)$/i.exec(
      message.trim(),
    );
  const body = (m?.[3] ?? message).trim();
  const line = Number(m?.[2] ?? /line (\d+)/.exec(message)?.[1] ?? 0);
  for (const [re, to] of RULES) {
    const hit = re.exec(body);
    if (hit)
      return {
        line,
        serious: m?.[1]?.toUpperCase() !== 'WARNING',
        text: to.replace(/\$(\d)/g, (_, n) => (hit[Number(n)] ?? '').trim()),
      };
  }
  return {
    line,
    serious: m?.[1]?.toUpperCase() !== 'WARNING',
    text: `這裡的寫法編譯器看不懂（${body.replace(/\s+/g, ' ').slice(0, 160)}）`,
  };
}
