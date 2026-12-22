/**
 * 壞掉的角色 JSON 的修補（2026-12-22）。用試算表公式把格子拼成 CCFOLIA 角色 JSON 時常見的錯誤：
 *
 * - `control`：文字裡直接換行、Tab 等控制字元（格子裡的 Alt＋Enter）→ 換成跳脫字元；
 * - `empty`：格子是空的，留下 `"value":,`、`"max":}` → `value`、`max` 補 0，其他補 null；
 * - `comma`：`}`、`]` 前面多的逗號；
 * - `quotes`：複製試算表的一格時外面多一層引號、裡面的引號變兩個；
 * - `around`：BOM 與前後多的文字。
 *
 * 一律先照原樣讀，讀不了才修；修完還是讀不了就算了（不猜文字裡沒跳脫的引號、少掉的括號）。
 * 可以修哪些錯誤參考 756y/ccfolia_character_json_tool 的功能（未授權，做法自己寫）。
 */

/** 修補的種類（說明文字照這個順序列） */
export const JSON_FIXES = ['quotes', 'around', 'control', 'empty', 'comma'] as const;
export type JsonFix = (typeof JSON_FIXES)[number];

export interface RepairedJson {
  value: unknown;
  /** 修了什麼（沒修過＝空的） */
  fixes: readonly JsonFix[];
}

const FIX_TEXT: Record<JsonFix, string> = {
  quotes: '試算表多加的引號',
  around: '前後多的文字',
  control: '文字裡直接的換行或 Tab',
  empty: '空的值（數值與上限補 0，其他留空）',
  comma: '多的逗號',
};

const inOrder = (fixes: Iterable<JsonFix>): JsonFix[] => {
  const set = new Set(fixes);
  return JSON_FIXES.filter((f) => set.has(f));
};

/** 給使用者看的一句（各工具的通知共用）：修了什麼、請核對 */
export const jsonRepairNote = (fixes: Iterable<JsonFix>): string =>
  `原本的 JSON 有錯，修補後讀入：${inOrder(fixes)
    .map((f) => FIX_TEXT[f])
    .join('、')}。請核對內容。`;

/** JSON 允許的空白 */
const isSpace = (ch: string | undefined): boolean =>
  ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r';

/** at 起第一個不是空白的位置 */
function skipSpace(s: string, at: number): number {
  let i = at;
  while (isSpace(s[i])) i++;
  return i;
}

/**
 * 從 start 的「{」掃到對應的「}」，一路把可以修的地方改好。沒有收尾時回傳 null。
 * 合法的 JSON 掃過去一個字都不會變。
 */
function mendObject(
  s: string,
  start: number,
): { json: string; end: number; fixes: Set<JsonFix> } | null {
  const fixes = new Set<JsonFix>();
  let json = '';
  /** 這之前的都已經寫進 json */
  let done = start;
  const replace = (at: number, length: number, text: string, fix: JsonFix) => {
    json += s.slice(done, at) + text;
    done = at + length;
    fixes.add(fix);
  };
  let depth = 0;
  /** 目前的字串從哪裡開始（-1＝不在字串裡）；最近一個字串的內容（冒號前面的就是鍵） */
  let opened = -1;
  let latest = '';
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (opened >= 0) {
      if (ch === '"') {
        latest = s.slice(opened + 1, i);
        opened = -1;
      } else if (ch === '\\') {
        /* 反斜線後面直接換行：反斜線是文字的一部分 */
        if (s[i + 1] >= ' ') i++;
        else replace(i, 1, '\\\\', 'control');
      } else if (ch < ' ') {
        const crlf = ch === '\r' && s[i + 1] === '\n';
        const text = ch === '\r' ? '\n' : ch;
        replace(i, crlf ? 2 : 1, JSON.stringify(text).slice(1, -1), 'control');
        if (crlf) i++;
      }
      continue;
    }
    if (ch === '"') opened = i;
    else if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) return { json: json + s.slice(done, i + 1), end: i + 1, fixes };
    } else if (ch === ':' || ch === ',') {
      const next = s[skipSpace(s, i + 1)];
      const closes = next === '}' || next === ']';
      if (ch === ',' && closes) replace(i, 1, '', 'comma');
      else if (ch === ':' && (closes || next === ','))
        replace(i + 1, 0, latest === 'value' || latest === 'max' ? '0' : 'null', 'empty');
    }
  }
  return null;
}

/** at 的「{」是不是在試算表的一格裡（引號都變成兩個）：是的話解開到這一格結束的那個引號 */
function unquoteCell(s: string, at: number): { text: string; end: number } | null {
  const q = skipSpace(s, at + 1);
  /* 「{""kind""」：空的鍵「{"":」不算 */
  if (s[q] !== '"' || s[q + 1] !== '"' || s[skipSpace(s, q + 2)] === ':') return null;
  let text = '';
  let from = at;
  for (let i = q; ; i++) {
    i = s.indexOf('"', i);
    if (i < 0) return { text: text + s.slice(from), end: s.length };
    text += s.slice(from, i);
    if (s[i + 1] !== '"') return { text, end: i + 1 };
    from = ++i;
  }
}

interface Piece {
  /** 讀到的值（null＝這一段修不好） */
  read: { value: unknown; fixes: Set<JsonFix> } | null;
  start: number;
  end: number;
  /** 同一格裡物件後面的文字 */
  rest: string;
}

/** 文字裡最外層的每一段 `{…}`，依出現的順序；沒有收尾的那一段之後不再看 */
function* piecesOf(s: string): Generator<Piece> {
  let start = s.indexOf('{');
  while (start >= 0) {
    const cell = unquoteCell(s, start);
    const part = cell ? mendObject(cell.text, 0) : mendObject(s, start);
    const end = cell ? cell.end : (part?.end ?? s.length);
    let read: Piece['read'] = null;
    if (part) {
      if (cell) part.fixes.add('quotes');
      try {
        read = { value: JSON.parse(part.json), fixes: part.fixes };
      } catch {
        /* 修不好 */
      }
    }
    yield { read, start, end, rest: cell && part ? cell.text.slice(part.end) : '' };
    start = s.indexOf('{', end);
  }
}

/**
 * 一段文字裡的每一個 JSON 物件（前後接著貼的好幾個、試算表的一欄）；讀不了的先修補，修不好的略過。
 * 物件之間的文字不算錯誤（沒有 `around`）。
 */
export function jsonObjectsIn(text: string): RepairedJson[] {
  const out: RepairedJson[] = [];
  for (const { read } of piecesOf(text))
    if (read) out.push({ value: read.value, fixes: inOrder(read.fixes) });
  return out;
}

const hasText = (s: string): boolean => skipSpace(s, 0) < s.length;

/** 整段文字當一份 JSON 讀；讀不了時修補再讀一次（裡面剛好一個物件才算）。還是讀不了時 null */
export function parseJsonRepaired(text: string): RepairedJson | null {
  try {
    return { value: JSON.parse(text), fixes: [] };
  } catch {
    /* 往下修補 */
  }
  const [only, ...others] = piecesOf(text);
  if (!only?.read || others.length) return null;
  const { value, fixes } = only.read;
  /* 試算表的一格：開頭的引號算在 quotes，不算多的文字 */
  const lead = text.slice(0, only.start);
  const before = fixes.has('quotes') ? lead.replace(/"[ \t\r\n]*$/, '') : lead;
  if (hasText(before) || hasText(text.slice(only.end)) || hasText(only.rest)) fixes.add('around');
  return { value, fixes: inOrder(fixes) };
}
